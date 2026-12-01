#!/usr/bin/env python3
"""Offline test: DIP LONG line (RULES sec 4.12) and its shadow candidate (no network)."""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import scan, shadow

MD = """| signal | stop/target/days | trades | win | avg | total | days held |
|---|---|---|---|---|---|---|
| BASE every RISK-OFF day | 6%/12%/10d | 50 | 44% | +1.60% | +79% | 172 |
| BASE every RISK-OFF day | 8%/12%/10d | 42 | 52% | +1.70% | +66% | 179 |
"""
DOWN = {"above20": False, "above50": False}

def test_evidence_parse():
    assert scan.dip_evidence(MD) == {"n": 50, "avg": 1.60}
    assert scan.dip_evidence("") is None
    assert scan.dip_evidence(MD.replace("+1.60%", "-0.40%")) == {"n": 50, "avg": -0.40}

def test_on_only_below_50d_with_positive_evidence():
    ev = scan.dip_evidence(MD)
    d = scan.dip_state(DOWN, ev)
    assert d["on"] is True and "ON" in scan.dip_line(d)
    assert scan.dip_state({"above20": False, "above50": True}, ev)["on"] is False      # MIXED: normal rules apply
    assert scan.dip_state(DOWN, {"n": 50, "avg": -0.4})["on"] is False                 # evidence turned negative
    assert scan.dip_state(DOWN, {"n": 12, "avg": 3.0})["on"] is False                  # too few trades
    off = scan.dip_state(DOWN, None)
    assert off["on"] is False and "OFF" in scan.dip_line(off)
    assert scan.dip_state({}, ev)["on"] is False                                       # regime fetch failed

def test_shadow_candidate():
    sc = {"stocks": {"regime": {"label": "RISK-OFF"}, "watch": {"TQQQ": {"px": 50.0}}}, "crypto": {}, "dip": {"on": True}}
    c = [x for x in shadow.candidates(sc) if x[3] == "dip_long"]
    assert c and c[0][:5] == ("stock", "TQQQ", 1, "dip_long", 50.0)
    sc["dip"]["on"] = False
    assert not [x for x in shadow.candidates(sc) if x[3] == "dip_long"]

if __name__ == "__main__":
    for n, f in list(globals().items()):
        if n.startswith("test_"): f(); print("ok", n)
