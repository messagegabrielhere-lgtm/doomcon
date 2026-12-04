#!/usr/bin/env python3
"""Offline tests for shadow.py (no network)."""
import datetime, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import shadow

UTC = datetime.timezone.utc
T0 = datetime.datetime(2026, 11, 20, 15, 0, tzinfo=UTC)   # Fri 10:00 ET, regular session open
SCAN = {"stocks": {"regime": {"label": "RISK-OFF"},
                   "longs": [{"sym": "DIS", "px": 100.0, "d": 4.6, "rsi": 69, "volx": 1.9, "above20": True, "above50": True}],
                   "puts": [{"sym": "SOXL", "px": 40.0, "d": -4.1, "rsi": 32, "volx": 1.0}]},
        "crypto": {"btc": {"above_sma20_1h": False, "vs_mark": -2.0},
                   "longs": [{"sym": "SNX", "px": 2.0, "d": 6.0, "pass": True}], "downs": [{"sym": "SKY", "px": 1.0, "d": -9.0}]}}

def at(h): return T0 + datetime.timedelta(hours=h)

def test_open_dedupe_mark_close():
    led = shadow.step({}, SCAN, {}, T0)
    assert {e["setup"] for e in led["open"]} == {"stock_long", "stock_put", "coin_long_pass", "coin_down"}
    assert len(shadow.step(led, SCAN, {}, at(0.5))["open"]) == 4           # same rows are not re-opened
    px = {"stock": {"DIS": 110.0, "SOXL": 36.0}, "crypto": {"SNX": 1.8, "SKY": 1.0}}
    led = shadow.step(led, {}, px, at(4))
    r = {e["sym"]: e for e in led["open"]}
    assert r["DIS"]["r4"] == 10.0 and r["SOXL"]["r4"] == 10.0 and r["SNX"]["r4"] == -10.0   # put side profits on a drop
    led = shadow.step(led, {}, px, at(24))
    assert not led["open"] and len(led["closed"]) == 4 and all(e["r24"] is not None for e in led["closed"])
    assert r["DIS"]["hi"] == 10.0 and r["SNX"]["lo"] == -10.0

def test_stale_dropped_and_report():
    led = shadow.step({}, SCAN, {}, T0)
    assert not shadow.step(led, {}, {}, at(73))["open"]                  # never priced for 72h
    led = shadow.step(shadow.step(led, {}, {"stock": {"DIS": 101.0}}, at(4)), {}, {"stock": {"DIS": 102.0}}, at(25))
    out = "\n".join(shadow.report(led))
    assert "STOCK_LONG: n=1 win24h 100% avg24h +1.9%" in out and "(n<30)" in out and "regime:" not in out

def test_edge_flags():
    mk = lambda r: {"r24": r, "r4": r, "hi": r, "lo": r}
    assert shadow.flag(shadow.agg([mk(1.0)] * 30)) == " EDGE+"
    assert shadow.flag(shadow.agg([mk(-1.0)] * 30)) == " EDGE-"
    assert shadow.flag(shadow.agg([mk(1.0)] * 29)) == " (n<30)"

def test_cost_and_digest():
    led = shadow.step({}, SCAN, {}, T0)
    assert {e["kind"]: e["cost"] for e in led["open"]} == {"stock": 0.1, "crypto": 2.0}
    assert shadow.digest(led)[0].startswith("SHADOW: no closed entries yet (open=4")
    px = {"stock": {"DIS": 101.0, "SOXL": 40.0}, "crypto": {"SNX": 2.02, "SKY": 1.0}}
    led = shadow.step(led, {}, px, at(24))
    a = shadow.agg([e for e in led["closed"] if e["setup"] == "coin_long_pass"])
    assert round(a["avg"], 2) == -1.0 and a["win"] == 0                  # +1% gross is a loss after 2% crypto cost
    mk = lambda r: {"setup": "stock_long", "r24": r, "r4": r, "hi": r, "lo": r, "cost": 0.1, "feat": {"rsi": "70+"}}
    d = shadow.digest({"closed": [mk(2.0)] * 30})
    assert d[0].startswith("SHADOW (paper 24h") and "stock_long n=30 win 100% avg +1.9% EDGE+" in d[0]
    assert d[1] == "  stock_long rsi=70+: n=30 win 100% avg +1.9% EDGE+"

def test_stock_rows_market_hours_only():
    sat = datetime.datetime(2026, 11, 21, 15, 0, tzinfo=UTC)
    assert {e["setup"] for e in shadow.step({}, SCAN, {}, sat)["open"]} == {"coin_long_pass", "coin_down"}
    pre = datetime.datetime(2026, 11, 20, 14, 0, tzinfo=UTC)                  # Fri 09:00 ET, before the open
    assert {e["setup"] for e in shadow.step({}, SCAN, {}, pre)["open"]} == {"coin_long_pass", "coin_down"}
    assert {e["setup"] for e in shadow.step({}, SCAN, {}, T0)["open"]} == {"stock_long", "stock_put", "coin_long_pass", "coin_down"}

def test_stock_px0_uses_mark_source():
    r = {e["sym"]: e for e in shadow.step({}, SCAN, {"stock": {"DIS": 105.0}, "crypto": {"SNX": 9.0}}, T0)["open"]}
    assert r["DIS"]["px0"] == 105.0 and r["SOXL"]["px0"] == 40.0 and r["SNX"]["px0"] == 2.0   # stock marks' own source; coins unchanged

def test_evidence():
    """One cleaned sample per setup (stale 0.0 stock marks and |net| > 50% rows dropped), bounds on ET-day means."""
    row = lambda setup, day, net, kind="stock", cost=0.1: {"setup": setup, "kind": kind, "t": f"2026-11-{day:02d}T15:00Z",
                                                          "r24": net + cost, "cost": cost, "feat": {}, "hi": 0.0, "lo": 0.0}
    led = {"closed": [row("stock_put", d, x) for d, x in ((16, 9.0), (16, 11.0), (17, -18.0), (18, -4.0), (19, 10.0), (20, -18.0))]
                     + [dict(row("stock_put", 19, 0.0), r24=0.0), dict(row("stock_put", 20, 0.0), r24=-853.0), row("stock_put", 18, 60.0)]
                     + [row("coin_down", d, 1.0, "crypto", 2.0) for d in (16, 17, 18)]
                     + [row("coin_long_pass", d, -3.0 - (d % 2), "crypto", 2.0) for d in range(16, 22)]
                     + [dict(row("dip_long", 19, 0.0), r24=0.0)]
                     + [row("stock_long", d, x) for d, x in ((16, 2.0), (17, 3.0), (18, 2.0), (19, 3.0), (20, 2.0))]}
    assert shadow.evidence(led) == (
        "EVIDENCE (shadow 24h, one cleaned sample per setup: stale 0.0 stock marks and |net|>50% price errors dropped; "
        "dayavg and 90% bounds on ET-day means; data only, the owner changes rules): "
        "coin_down n=3 days=3 win 100% dayavg +1.0% med +1.0% UNPROVEN; "
        "coin_long_pass n=6 days=6 win 0% dayavg -3.5% med -3.5% lb90 -3.8% ub90 -3.2% BELOW0; "
        "dip_long n=0 days=0 UNPROVEN; "
        "stock_long n=5 days=5 win 100% dayavg +2.4% med +2.0% lb90 +2.0% ub90 +2.8% ABOVE0; "
        "stock_put n=6 days=5 win 50% dayavg -4.0% med +2.5% lb90 -13.6% ub90 +5.6% UNPROVEN"), shadow.evidence(led)
    # stock_put: day means 10,-18,-4,10,-18 (sd 14); exact t(0.90, df=4) = 1.533 gives -13.6/+5.6 (normal 1.2816: -12.0/+4.0)
    d = shadow.digest(led)
    assert d[0].startswith("SHADOW (paper 24h, net of est. cost; evidence only): ") and d[-1] == shadow.evidence(led)

if __name__ == "__main__":
    for n, f in list(globals().items()):
        if n.startswith("test_"): f(); print("ok", n)
