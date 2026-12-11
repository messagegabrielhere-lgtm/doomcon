"""Offline tests for the scan.py option screen (no network). Run: python3 trades/tests/test_opt_screen.py"""
import datetime, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import scan

TODAY = datetime.date(2026, 10, 23)
def o(occ, bid, ask, delta, oi=1000, vol=50):
    return {"option": occ, "bid": bid, "ask": ask, "delta": delta, "open_interest": oi, "volume": vol}

CHAIN = {"current_price": 7.25, "options": [
    o("MARA261030P00006500", 0.15, 0.16, -0.30),          # pass
    o("MARA261030P00007000", 0.30, 0.33, -0.44),          # pass (spr 9.5%)
    o("MARA261030P00005000", 0.01, 0.02, -0.05),          # delta too low
    o("MARA261030P00007500", 0.50, 0.52, -0.60),          # ask over cap
    o("MARA261023P00006500", 0.05, 0.06, -0.30),          # 0 DTE excluded
    o("MARA261030C00008000", 0.10, 0.11, 0.28, oi=100),   # OI too low
    o("MARA261030C00007500", 0.20, 0.30, 0.40),           # spread 40% too wide
    o("MARA261106C00008000", 0.24, 0.26, 0.33),           # pass (call, 14 DTE? no: 11/06 = 14 DTE -> excluded)
    o("BADSYMBOL", 0.1, 0.2, 0.3),
]}

def test_filters():
    rows = scan.opt_pick("MARA", CHAIN, TODAY, trend=False)
    occs = [r["occ"] for r in rows]
    assert occs == ["MARA261030P00006500", "MARA261030P00007000"], occs
    r = rows[0]
    assert r["dte"] == 7 and r["side"] == "P" and r["trend_ok"] is True
    assert r["be"] == round(((6.5 - 0.16) / 7.25 - 1) * 100, 1)

def test_trend_alignment():
    rows = scan.opt_pick("MARA", CHAIN, TODAY, trend=True)   # uptrend: puts are counter-trend
    assert all(r["trend_ok"] is False for r in rows)
    assert scan.opt_pick("MARA", CHAIN, TODAY, trend=None)[0]["trend_ok"] is None

def test_occ_parse():
    k = scan.occ_parse("SQQQ261030C00042000")
    assert k["root"] == "SQQQ" and k["strike"] == 42.0 and k["side"] == "C"
    assert scan.occ_parse("junk") is None

def test_empty_and_missing():
    assert scan.opt_pick("X", {"current_price": 0, "options": CHAIN["options"]}, TODAY) == []
    assert scan.opt_pick("X", {"current_price": 5}, TODAY) == []
    no_delta = {"current_price": 7.25, "options": [{"option": "MARA261030P00006500", "bid": .15, "ask": .16, "open_interest": 900}]}
    assert scan.opt_pick("MARA", no_delta, TODAY) == []

if __name__ == "__main__":
    for n, f in list(globals().items()):
        if n.startswith("test_"): f(); print("ok", n)

def test_expected_move_and_double():
    why = {}
    rows = scan.opt_pick("MARA", CHAIN, TODAY, trend=False, why=why)
    r = [x for x in rows if x["occ"] == "MARA261030P00006500"][0]
    assert r["em"] == round((0.25 + 0.51) / 7.25 * 100, 1), r["em"]     # 7.50 straddle is the only C+P pair
    assert r["m2x"] == round(0.16 / 0.30 / 7.25 * 100, 1)
    assert r["fit"] is not None and why.get("ask") == 1 and why.get("oi") == 1 and why.get("spread") == 2   # 5.00P (67%) and 7.50C (40%)

if __name__ == "__main__":
    test_expected_move_and_double(); print("ok test_expected_move_and_double")

def test_market_link():
    import random
    random.seed(1)
    q = [100.0]
    for _ in range(80): q.append(q[-1] * (1 + random.gauss(0, 0.01)))
    rq = scan.rets(q)
    s = [50.0]
    for r in rq: s.append(s[-1] * (1 + 2 * r))          # exact 2x beta, corr 1
    m = scan.market_link(s, q)
    assert abs(m["beta"] - 2) < 1e-6 and abs(m["corr"] - 1) < 1e-6 and abs(m["resid"]) < 1e-6
    assert scan.beta_corr([0.01] * 10, [0.01] * 10) == (None, None)
    assert scan.zscore([1.0] * 20) is None and scan.zscore([1.0] * 19 + [2.0]) > 4

if __name__ == "__main__":
    test_market_link(); print("ok test_market_link")

def test_opt_screen_parallel():
    import time
    chain = dict(CHAIN)
    def fake_get(url, **k):
        time.sleep(0.05)
        if "XERR" in url: raise RuntimeError("x")
        if "X403" in url: raise scan.urllib.error.HTTPError(url, 403, "Forbidden", {}, None)
        if "XDNS" in url: raise scan.urllib.error.URLError(OSError("Tunnel connection failed: 403 Forbidden"))
        return {"data": chain}
    scan.get = fake_get
    scan.hist = lambda s: ([10 + i * 0.01 for i in range(80)], [1] * 80)
    scan.NOW = scan.datetime.datetime(2026, 10, 23, 14, tzinfo=scan.datetime.timezone.utc)
    t0 = time.time()
    o = scan.opt_screen(["MARA", "MARB", "XERR", "MARC", "X403", "X403B", "XDNS"], {"MARA": False}, earn={"MARB"})
    assert o["scanned"] == 3 and o["errs"] == 4 and time.time() - t0 < 1.0
    assert o["err_kinds"] == {"HTTP 403": 2, "RuntimeError": 1, "URLError OSError": 1}, o["err_kinds"]   # why chains fail
    assert o["err_sample"] == "XERR: x", o["err_sample"]                          # first failure in symbol order, with its text
    assert o["rows"] and o["rows"][-1]["sym"] == "MARB"          # earnings names sort last
    assert o["rejects"].get("oi") == 3

if __name__ == "__main__":
    test_opt_screen_parallel(); print("ok test_opt_screen_parallel")

def test_earnings_window():
    import datetime as dt
    days = [dt.date(2026, 10, 23), dt.date(2026, 10, 26), dt.date(2026, 10, 27), dt.date(2026, 10, 28)]
    rows = {"2026-10-23": [{"symbol": "AXP", "marketCap": "250,000,000,000", "time": "time-pre-market"}],
            "2026-10-28": [{"symbol": "SOFI", "marketCap": "20,000,000,000", "time": "time-after-hours"}]}
    scan.get = lambda url, **k: {"data": {"rows": rows.get(url.split("date=")[1], [])}}
    scan.EARN_ALL.clear()
    out = scan.earnings(days, set(), show_days=3)
    assert [e["sym"] for e in out] == ["AXP"]                 # display line: big cap, first 3 days only
    assert scan.EARN_ALL == {"AXP": "10/23", "SOFI": "10/28"}  # skip set: every size, whole window

if __name__ == "__main__":
    test_earnings_window(); print("ok test_earnings_window")

def test_unusual_flow():
    import datetime as dt
    d = {"current_price": 200.0, "options": [
        {"option": "MRNA261023P00185000", "bid": 0.05, "ask": 0.07, "volume": 40000, "open_interest": 900},   # 44x -> flagged
        {"option": "MRNA261023P00190000", "bid": 0.10, "ask": 0.12, "volume": 1500, "open_interest": 1200},  # 1.25x -> no
        {"option": "MRNA261023C00220000", "bid": 0.02, "ask": 0.03, "volume": 500, "open_interest": 10},     # too few -> no
        {"option": "MRNA261218P00185000", "bid": 1.0, "ask": 1.1, "volume": 9000, "open_interest": 100}]}    # too far out -> no
    u = scan.unusual("MRNA", d, dt.date(2026, 10, 22))
    assert len(u) == 1 and u[0]["strike"] == 185 and u[0]["x"] == 44.4 and u[0]["otm"] == -7.5

if __name__ == "__main__":
    test_unusual_flow(); print("ok test_unusual_flow")

def test_opt_health():
    """Fewer than half the chains read: ERRORS says the screen is unknown, so an empty OPTIONS line is not 'no fit'."""
    assert scan.opt_health({"n": 40, "scanned": 0, "errs": 40}) == ("options screen 0/40 chains (40 errors): OPTIONS AGGR-FIT "
                                                                    "and UNUSUAL FLOW unknown, take no AGGR-FIT entry")
    assert "options screen 5/40 chains (2 errors, skipped 33)" in scan.opt_health({"n": 40, "scanned": 5, "errs": 2})   # budget ran out
    assert "0/40 chains (0 errors, skipped 40: time)" in scan.opt_health({"rows": [], "scanned": 0, "errs": 0, "n": 40, "skipped": "time"})
    assert scan.opt_health({"n": 40, "scanned": 20, "errs": 20}) is None             # half read: the screen stands
    assert scan.opt_health({"n": 1, "scanned": 1, "errs": 0}) is None
    assert scan.opt_health({"n": 1, "scanned": 0, "errs": 1}) is not None
    assert scan.opt_health({}) is None
    assert "options screen 0/40 chains (40 errors [HTTP 403 x38, URLError x2]): OPTIONS" in scan.opt_health(
        {"n": 40, "scanned": 0, "errs": 40, "err_kinds": {"URLError": 2, "HTTP 403": 38}})
    line = scan.opt_health({"n": 40, "scanned": 0, "errs": 40, "err_kinds": {"TimeoutError": 3, "HTTP 403": 30, "URLError gaierror": 5, "KeyError": 2}})
    assert "(40 errors [HTTP 403 x30, URLError gaierror x5, TimeoutError x3]):" in line and "KeyError" not in line, line   # top 3
    crash = {"rows": [], "scanned": 0, "errs": 1, "n": 1, "err_kinds": {"crash AttributeError": 1}}   # main()'s fallback
    assert scan.opt_health(crash).startswith("options screen 0/1 chains (1 errors [crash AttributeError x1]):"), scan.opt_health(crash)

if __name__ == "__main__":
    test_opt_health(); print("ok test_opt_health")

def _offline(*a, **k):
    raise RuntimeError("offline")

def test_cboe_refusal_stops_asking():
    """12/04-12/11: CBOE answered every read from the runner with HTTP 403 (~60 refused reads per scan, every ~10 min).
    After 3 refusals and no success, a run stops asking CBOE (the refusal is respected; callers fall back), and the
    ERRORS line still blocks AGGR-FIT entries."""
    import urllib.error
    calls = []
    def fake_get(url, raw=False, tries=1, headers=None, timeout=12):
        calls.append(url)
        if "cdn.cboe.com" in url:
            raise urllib.error.HTTPError(url, 403, "Forbidden", {}, None)
        raise AssertionError("unexpected url " + url)
    old = scan.get, scan.hist, scan.nq_px
    scan.get, scan.hist = fake_get, _offline
    scan.CBOE_STATE.update(refused=0, ok=0)
    try:
        op = scan.opt_screen([f"S{i}" for i in range(40)], {}, workers=1)
        assert len(calls) == 3, len(calls)
        assert op["scanned"] == 0 and op["errs"] == 3, op
        msg = scan.opt_health(op)
        assert "take no AGGR-FIT entry" in msg and "HTTP 403 x3" in msg and "skipped 37" in msg and "CBOE refused" in msg, msg
        nq = []
        scan.nq_px = lambda s: nq.append(s) or 50.0
        assert scan.cboe_px("SQQQ") == 50.0 and len(calls) == 3 and nq == ["SQQQ"]   # falls back without asking CBOE
    finally:
        scan.get, scan.hist, scan.nq_px = old
        scan.CBOE_STATE.update(refused=0, ok=0)

def test_cboe_keeps_asking_after_a_success():
    """A 403 on some chains while others answer is not a refusal of the runner: keep reading."""
    calls = []
    def fake_get(url, raw=False, tries=1, headers=None, timeout=12):
        calls.append(url); return {"data": {"current_price": 7.0, "options": []}}
    old = scan.get
    scan.get = fake_get
    scan.CBOE_STATE.update(refused=5, ok=1)
    try:
        assert scan.cboe_get("MARA")["current_price"] == 7.0 and len(calls) == 1
    finally:
        scan.get = old
        scan.CBOE_STATE.update(refused=0, ok=0)

if __name__ == "__main__":
    test_cboe_refusal_stops_asking(); print("ok test_cboe_refusal_stops_asking")
    test_cboe_keeps_asking_after_a_success(); print("ok test_cboe_keeps_asking_after_a_success")
