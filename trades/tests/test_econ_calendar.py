#!/usr/bin/env python3
"""Offline test: the Nasdaq economic calendar, EVENT RISK and the fail-closed calendar check (no network).
The fake Nasdaq mirrors the live scan of 2026-12-04T01:15Z (Thu 20:15 ET): ?date=D returned ET day D-1's rows, and the
'gmt' field held US Eastern wall-clock time (ADP, Wed 08:15 ET, came back from date=12/03 as "08:15"; Thu's claims/ISM
came back from date=12/04 with actuals). The 12/02-12/03 rows replay that scan; the 12/04 NFP, 12/09 FOMC and 12/10 CPI
rows are synthetic, every weekday also gets one minor US row, and an actual only shows once its print time has passed."""
import datetime, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import scan

D, UTC, DAY = datetime.date, datetime.timezone.utc, datetime.timedelta(days=1)
def utc(mo, d, h, mi=0): return datetime.datetime(2026, mo, d, h, mi, tzinfo=UTC)
def row(t, name, cons="", act="", ctry="United States"):
    return {"gmt": t, "country": ctry, "eventName": name, "consensus": cons, "actual": act, "previous": ""}

ISM = ["ISM Non-Manufacturing PMI", "ISM Non-Manufacturing Prices", "ISM Non-Manufacturing Employment",
       "ISM Non-Manufacturing New Orders", "ISM Non-Manufacturing Business Activity"]
BY_ET_DAY = {   # the ET day each release really happens on, with the actual it prints
    D(2026, 12, 2): [row("08:15", "ADP Nonfarm Employment Change", "80K", "76K"), row("24H", "Household Confidence", ctry="Japan")],
    D(2026, 12, 3): [row("08:30", "Initial Jobless Claims", "192K", "181K")] + [row("10:00", n, "54.6", "55.8") for n in ISM],
    D(2026, 12, 4): [row("08:30", "Nonfarm Payrolls", "55K", "61K"), row("08:30", "Unemployment Rate", "4.4%", "4.4%")],
    D(2026, 12, 9): [row("14:00", "Fed Interest Rate Decision", "3.50%", "3.50%")],
    D(2026, 12, 10): [row("08:30", "CPI (MoM)", "0.3%", "0.3%")],
}
CLOCK = [None]          # wall clock of the fake world (the scan's check time)

def fake_get(lag=1, down=(), empty=(), foreign=(), times=None, flaky=None):
    """Nasdaq stand-in: ?date=D returns ET day D-lag (live: lag 1). down = query dates that fail; empty = ET days with no rows;
    foreign = ET days with only non-US rows (a light day such as a half day); times = rewrite every US time (format change);
    flaky = {ET day: k}: the plain URL is stuck on a cached empty answer and the first k fresh URLs (an extra _= parameter)
    are empty too (live 12/04 07:20Z: one cached "No record found" per URL for minutes, about half of fresh reads empty)."""
    flaky, fresh = dict(flaky or {}), {}
    def get(url, raw=False, tries=1, headers=None, timeout=12):
        if "economicevents?" not in url: raise OSError("offline")         # every other source fails; macro() tolerates it
        qs = scan.urllib.parse.parse_qs(url.split("?", 1)[1])
        q = D.fromisoformat(qs["date"][0])
        if q in down: raise OSError("down")
        day, out = q - lag * DAY, []
        if day in flaky:
            if "_" not in qs: return {"data": {"rows": None}}                 # the same URL keeps the same cached body
            fresh[day] = fresh.get(day, 0) + 1
            if fresh[day] <= flaky[day]: return {"data": {"rows": None}}
        if day in empty: return {"data": {"rows": None}}
        if day in foreign: return {"data": {"rows": [row("09:00", "Retail Sales", ctry="Japan")]}}
        if times: return {"data": {"rows": [dict(r, gmt=times(r["gmt"])) for r in BY_ET_DAY.get(day, [])]}}
        for r in BY_ET_DAY.get(day, []) + ([row("08:55", "Redbook")] if day.weekday() < 5 else []):
            r = dict(r)
            if r["actual"]:
                h, mi = map(int, r["gmt"].split(":"))
                if datetime.datetime(day.year, day.month, day.day, h, mi, tzinfo=scan.NY) > CLOCK[0]: r["actual"] = ""
            out.append(r)
        return {"data": {"rows": out}}
    return get

def run_at(now, clock=None, **kw):
    """macro() with the scan started at `now` and the calendar checked at `clock` (default: the same instant)."""
    CLOCK[0] = clock or now
    scan.CAL_RETRY_PAUSE = 0
    scan.get, scan.NOW, scan.utcnow, scan.ERRS[:] = fake_get(**kw), now, (lambda: CLOCK[0]), []
    return scan.macro()

def no_none(line): return "none" not in line.lower()

def test_gmt_field_is_eastern_wall_clock():
    t = scan.et_from_gmt(D(2026, 12, 2), "08:15")
    assert t.strftime("%a %m/%d %H:%M") == "Wed 12/02 08:15" and t.utcoffset() == datetime.timedelta(hours=-5), t   # EST, not 03:15
    t = scan.et_from_gmt(D(2026, 10, 15), "08:30")
    assert t.strftime("%a %m/%d %H:%M") == "Thu 10/15 08:30" and t.utcoffset() == datetime.timedelta(hours=-4), t   # EDT
    for v in ("24H", "Tentative", ""): assert scan.et_from_gmt(D(2026, 12, 2), v) is None, v

def test_live_replay_thursday_evening():
    now = utc(12, 4, 1, 15)                                                         # Thu 20:15 ET, the live symptom
    m = run_at(now)
    got = [(e["when"], e["name"]) for e in m["events"]]
    assert ("Thu 12/03 08:30 ET", "Initial Jobless Claims") in got, got
    assert ("Thu 12/03 10:00 ET", "ISM Non-Manufacturing PMI") in got, got
    assert ("Fri 12/04 08:30 ET", "Nonfarm Payrolls") in got, got                  # tomorrow's [T1] print is visible
    assert not any("ADP" in n for _, n in got), got                                 # Wednesday's row is not "today"
    assert m["event_risk"] == [] and m["cal_bad"] == [], (m["event_risk"], m["cal_bad"])
    assert sorted(m["cal_raw"]) == ["2026-12-04", "2026-12-05"], m["cal_raw"]       # evidence keyed by the query date
    assert ["08:30", "Initial Jobless Claims", True] in m["cal_raw"]["2026-12-04"], m["cal_raw"]
    assert ["08:30", "Nonfarm Payrolls", False] in m["cal_raw"]["2026-12-05"], m["cal_raw"]
    er, cl = scan.cal_lines(m)
    assert er == "EVENT RISK (tier-1 US release within 2h): none", er
    assert "Fri 12/04 08:30 ET Nonfarm Payrolls [T1] cons 55K" in cl and "Initial Jobless" not in cl and "ISM" not in cl, cl

def test_calendar_before_10_keeps_nfp():
    m = run_at(utc(12, 3, 12, 0))                                                   # Thu 07:00 ET: claims + 5 ISM rows still ahead
    er, cl = scan.cal_lines(m)
    names = [e["name"] for e in scan.cal_rows(m["events"])]
    assert "Nonfarm Payrolls" in names and names[0] == "Initial Jobless Claims" and len(names) == 8, names
    assert "Fri 12/04 08:30 ET Nonfarm Payrolls [T1]" in cl and m["cal_bad"] == [], (cl, m["cal_bad"])

def test_calendar_rows_cap():
    t1 = {"tier1": True, "actual": "", "name": "Nonfarm Payrolls", "et": "2026-12-04T08:30:00-05:00"}
    minor = [{"tier1": False, "actual": "", "name": f"minor {i}", "et": f"2026-12-03T0{i}:00:00-05:00"} for i in range(9)]
    done = {"tier1": False, "actual": "1", "name": "released", "et": "2026-12-03T00:30:00-05:00"}
    got = [e["name"] for e in scan.cal_rows(sorted([t1, done] + minor, key=lambda e: e["et"]))]
    assert got == [f"minor {i}" for i in range(7)] + ["Nonfarm Payrolls"], got    # 8 max, [T1] kept, time order

def test_event_risk_cpi_morning():
    m = run_at(utc(12, 10, 12, 0))                                                  # Thu 07:00 ET, CPI 08:30 ET
    assert m["event_risk"] == ["CPI (MoM) in 90m"] and m["cal_bad"] == [], (m["event_risk"], m["cal_bad"])
    assert "event risk" in scan.gate({}, m, live=False)

def test_event_risk_fomc_at_1214_pass():
    m = run_at(utc(12, 9, 17, 14))                                                  # Wed 12:14 ET, decision 14:00 ET
    assert m["event_risk"] == ["Fed Interest Rate Decision in 106m"], m["event_risk"]
    assert scan.cal_lines(m)[0] == "EVENT RISK (tier-1 US release within 2h): Fed Interest Rate Decision in 106m"

def test_event_risk_nfp_friday():
    m = run_at(utc(12, 4, 12, 0))                                                   # Fri 07:00 ET, NFP 08:30 ET
    assert "Nonfarm Payrolls in 90m" in m["event_risk"] and m["cal_bad"] == [], (m["event_risk"], m["cal_bad"])

def test_no_phantom_risk_next_morning():
    m = run_at(utc(12, 11, 7, 0))                                                   # Fri 02:00 ET, CPI printed Thu
    assert m["event_risk"] == [] and m["cal_bad"] == [], (m["event_risk"], m["cal_bad"])
    m = run_at(utc(12, 10, 12, 30))                                                 # Thu 07:30 ET, FOMC was Wed 14:00
    assert not any("Fed" in s for s in m["event_risk"]), m["event_risk"]

def test_check_clean_right_after_print():
    """Scan started 08:19 ET (crypto/stocks/kalshi run first), CPI printed 08:30, calendar checked 08:31: a fresh actual
    is not 'dated ahead' (judged against the check-time clock, not the scan's start time)."""
    m = run_at(utc(12, 10, 13, 19), clock=utc(12, 10, 13, 31))
    assert [e["actual"] for e in m["events"] if e["name"] == "CPI (MoM)"] == ["0.3%"], m["events"]
    assert m["cal_bad"] == [] and not any("econcal check" in e for e in scan.ERRS), (m["cal_bad"], scan.ERRS)
    assert scan.cal_lines(m)[0] == "EVENT RISK (tier-1 US release within 2h): CPI (MoM) in 11m"

def tripped(m, reason):
    er, cl = scan.cal_lines(m)
    assert any(reason in b for b in m["cal_bad"]), m["cal_bad"]
    assert er.startswith("EVENT RISK (tier-1 US release within 2h): UNKNOWN (calendar check failed: ") and no_none(er), er
    assert cl.startswith("CALENDAR US high-impact (today+next session, ET): UNVERIFIED: "), cl
    assert any(e.startswith("econcal check failed (") and e.endswith("): CALENDAR and EVENT RISK unknown") for e in scan.ERRS), scan.ERRS
    g = scan.gate({}, m, live=False)
    assert "event risk" not in g and "calendar" not in g, g                         # blocks entries, never wakes a pass

def test_check_a_fetch_error():
    tripped(run_at(utc(12, 4, 1, 15), down={D(2026, 12, 5)}), "fetch error Fri 12/04")   # Friday's query failed: not a clean "none"

def test_check_b_empty_weekday():
    tripped(run_at(utc(12, 4, 1, 15), empty={D(2026, 12, 4)}), "0 rows Fri 12/04")   # e.g. a business-day lag dropping Friday
    m = run_at(utc(12, 25, 1, 0), empty={D(2026, 12, 25)})                          # Thu 12/24 20:00 ET; Christmas is closed
    assert m["cal_bad"] == [], m["cal_bad"]

def test_check_b_rereads_an_empty_day_with_fresh_urls():
    m = run_at(utc(12, 4, 7, 5), flaky={D(2026, 12, 7): 0})                       # Fri 02:05 ET: Monday's cached read is empty
    assert m["cal_bad"] == [] and m["cal_retried"] == [["2026-12-08", 1, True]], (m["cal_bad"], m["cal_retried"])
    m = run_at(utc(12, 4, 7, 5), flaky={D(2026, 12, 7): 2})                       # two fresh reads empty too, the third has rows
    assert m["cal_bad"] == [] and m["cal_retried"] == [["2026-12-08", 3, True]], (m["cal_bad"], m["cal_retried"])
    m = run_at(utc(12, 4, 7, 5), flaky={D(2026, 12, 4): 0})                       # today (Fri, queried as Sat 12/05) is re-read too
    assert m["cal_bad"] == [] and m["cal_retried"] == [["2026-12-05", 1, True]], (m["cal_bad"], m["cal_retried"])
    assert ("Fri 12/04 08:30 ET", "Nonfarm Payrolls") in [(e["when"], e["name"]) for e in m["events"]], m["events"]

def test_check_b_still_fails_closed_after_rereads():
    m = run_at(utc(12, 4, 7, 5), flaky={D(2026, 12, 7): 9})                       # every re-read empty: unknown, never "none"
    assert m["cal_bad"] == ["0 rows Mon 12/07"] and m["cal_retried"] == [["2026-12-08", 4, False]], (m["cal_bad"], m["cal_retried"])
    m = run_at(utc(12, 4, 7, 5), empty={D(2026, 12, 7)})                           # a day dropped for good stays empty on fresh URLs
    assert m["cal_bad"] == ["0 rows Mon 12/07"] and m["cal_retried"] == [["2026-12-08", 4, False]], (m["cal_bad"], m["cal_retried"])
    m = run_at(utc(12, 25, 1, 0), empty={D(2026, 12, 25)})                          # a closed day is not re-read
    assert m["cal_retried"] == [], m["cal_retried"]

def test_check_b_light_day_is_not_empty():
    m = run_at(utc(12, 4, 1, 15), foreign={D(2026, 12, 4)})                         # Fri: only non-US rows (e.g. a half day)
    assert m["cal_bad"] == [], m["cal_bad"]

def test_check_unparsed_times():
    tripped(run_at(utc(12, 4, 1, 15), times=lambda t: t.replace(":", "h")), "no parseable US times")   # feed changes its time format

def test_missing_check_is_unknown():
    er, cl = scan.cal_lines({})                                                     # macro() failed before the check ran
    assert "UNKNOWN" in er and no_none(er) and no_none(cl), (er, cl)
    er, cl = scan.cal_lines({"cal_bad": ["fetch error Fri 12/04"], "events": []})
    assert cl.endswith("UNVERIFIED: no rows read") and no_none(cl), cl

def test_calendar_rows_prefer_unprinted_t1():
    """A CPI day lists many [T1] sub-rows; once printed they must not push tomorrow's unprinted [T1] (NFP) off the line."""
    done = [{"tier1": True, "actual": "0.3%", "name": f"CPI part {i}", "et": f"2026-12-03T08:{30 + i}:00-05:00"} for i in range(9)]
    nfp = {"tier1": True, "actual": "", "name": "Nonfarm Payrolls", "et": "2026-12-04T08:30:00-05:00"}
    got = [e["name"] for e in scan.cal_rows(done + [nfp])]
    assert len(got) == 8 and got[-1] == "Nonfarm Payrolls", got                    # kept, and still in time order
    m = {"cal_bad": [], "events": [dict(e, when=e["et"][5:16], cons="") for e in done + [nfp]]}
    assert scan.cal_lines(m)[1].endswith("(+2 more)"), scan.cal_lines(m)[1]

def test_check_c_lag_too_big():
    tripped(run_at(utc(12, 4, 1, 15), lag=2), "released row dated ahead")          # Thu's prints labelled Friday

def test_check_d_lag_too_small():
    tripped(run_at(utc(12, 4, 1, 15), lag=0), "[T1] still unprinted 6h after")     # Friday's NFP labelled Thursday 08:30

if __name__ == "__main__":
    fails = 0
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            try: fn(); print("ok  ", name)
            except Exception as e: fails += 1; print("FAIL", name, "->", type(e).__name__, str(e)[:200])
    sys.exit(1 if fails else 0)
