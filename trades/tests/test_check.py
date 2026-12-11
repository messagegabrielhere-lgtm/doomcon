"""Offline tests for check.py verdict logic. Run: python3 trades/tests/test_check.py"""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import check

def test_verdict():
    p = {"stop": 35.84, "target": 42.71, "trail_pct": 0, "trail_from": 0, "high": 39.0}
    assert check.verdict(dict(p), 39.6) == "HOLD"
    assert check.verdict(dict(p), 35.80) == "STOP"
    assert check.verdict(dict(p), 42.80) == "TARGET"
    t = {"stop": 0.06, "target": 9, "trail_pct": 50, "trail_from": 0.32, "high": 0.40}
    assert check.verdict(dict(t), 0.19) == "TRAIL" and check.verdict(dict(t), 0.25) == "HOLD"

def test_watch():
    now = "2026-10-23T15:00Z"
    c = {"trigger": 41.0, "side": "above", "expires": "2026-10-23"}
    assert check.watch_verdict(c, 40.9, now) == "WAIT"
    assert check.watch_verdict(c, 41.1, now) == "ALERT" and c["fired"] == now
    assert check.watch_verdict(c, 40.0, now) == "ALERT"          # latched until ack
    c["ack"] = True; assert check.watch_verdict(c, 42, now) == "ACK"
    assert check.watch_verdict({"trigger": 1, "expires": "2026-10-22"}, 2, now) == "EXPIRED"
    assert check.watch_verdict({"trigger": 725.2, "side": "below"}, 700, now) == "ALERT"

def test_mgmt_watch_not_latched():
    # Position-management watches (score "mgmt") track the live level: a past intraday hit must not keep ALERT on.
    now = "2026-12-11T03:15Z"
    c = {"trigger": 654.41, "side": "above", "score": "mgmt", "fired": "2026-12-09T15:07Z", "expires": "2026-12-18"}
    assert check.watch_verdict(c, 627.0, now) == "WAIT"
    assert check.watch_verdict(c, 655.0, now) == "ALERT" and c["fired"] == "2026-12-09T15:07Z"
    b = {"trigger": 50.35, "side": "above", "score": "mgmt"}
    assert check.watch_verdict(b, 50.62, now) == "ALERT" and b["fired"] == now
    assert check.watch_verdict(b, 49.9, now) == "WAIT"

def test_stock_price_reads_yahoo_first():
    """CBOE refuses the runner (HTTP 403), which cost ~3 refused reads a minute before every Yahoo fallback.
    Stocks now read Yahoo first (also fresher than CBOE's 15-min delay) and ask CBOE only if Yahoo fails."""
    calls = []
    def yahoo_ok(url):
        calls.append(url)
        if "finance.yahoo.com" in url: return {"chart": {"result": [{"meta": {"regularMarketPrice": 49.2}}]}}
        raise AssertionError("CBOE asked although Yahoo answered: " + url)
    def yahoo_down(url):
        calls.append(url)
        if "finance.yahoo.com" in url: raise OSError("yahoo down")
        return {"data": {"current_price": 49.25}}
    old = check.get
    try:
        check.get = yahoo_ok
        assert check.price({"type": "stock", "symbol": "SQQQ"}) == 49.2 and len(calls) == 1
        check.get = yahoo_down
        assert check.price({"type": "stock", "symbol": "SQQQ"}) == 49.25
    finally:
        check.get = old

if __name__ == "__main__":
    for n, f in list(globals().items()):
        if n.startswith("test_"): f(); print("ok", n)

def test_option_debounce(tmp=None):
    import json, tempfile, pathlib as pl
    d = pl.Path(tempfile.mkdtemp())
    check.WATCH, check.STATUS = d / "watch.json", d / "status.txt"
    row = {"id": "X", "type": "option", "symbol": "MARA", "occ": "O", "cost": 0.16, "stop": 0.06, "target": 0.32}
    check.WATCH.write_text(json.dumps({"positions": [row], "watches": []}))
    check.price = lambda p: 0.05                      # below stop
    check.main(); assert check.STATUS.read_text().startswith("OK"), "first reading must not BREACH"
    check.main(); assert check.STATUS.read_text().startswith("BREACH"), "second reading must BREACH"
    check.price = lambda p: 0.15
    check.main(); assert "breach_n" not in json.loads(check.WATCH.read_text())["positions"][0]

if __name__ == "__main__":
    test_option_debounce(); print("ok test_option_debounce")

def test_unpriced_position_alerts():
    """A held position the watcher cannot price (CBOE refuses option quotes since 12/04) must not read OK: after 2
    failed readings in a row its row and the head turn ALERT, so MONITOR/fastwake get the session to re-quote it live.
    One failed reading stays OK (a blip); a good reading clears the count."""
    import json, tempfile, pathlib as pl
    d = pl.Path(tempfile.mkdtemp())
    old = check.WATCH, check.STATUS, check.price
    check.WATCH, check.STATUS = d / "watch.json", d / "status.txt"
    row = {"id": "OPT1", "type": "option", "symbol": "SOFI", "occ": "O", "cost": 0.30, "stop": 0.15, "target": 0.60,
           "trail_from": 0.42, "trail_pct": 30}
    check.WATCH.write_text(json.dumps({"positions": [row], "watches": []}))
    def refused(p): raise OSError("HTTP Error 403: Forbidden")
    try:
        check.price = refused
        check.main(); s = check.STATUS.read_text()
        assert s.startswith("OK") and "-> ERR" in s, s
        check.main(); s = check.STATUS.read_text()
        assert s.startswith("ALERT") and "OPT1" in s and "-> ALERT(unpriced" in s, s
        check.main(); assert json.loads(check.WATCH.read_text())["positions"][0]["err_n"] == 2   # capped: no churn
        check.price = lambda p: 0.31
        check.main(); s = check.STATUS.read_text()
        assert s.startswith("OK") and "err_n" not in json.loads(check.WATCH.read_text())["positions"][0], s
    finally:
        check.WATCH, check.STATUS, check.price = old

if __name__ == "__main__":
    test_unpriced_position_alerts(); print("ok test_unpriced_position_alerts")
