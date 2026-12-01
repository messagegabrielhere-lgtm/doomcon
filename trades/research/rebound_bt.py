#!/usr/bin/env python3
"""RISK-OFF rebound backtest: would a bullish TQQQ entry inside RISK-OFF (SPY under its 50-day) have paid,
or does the bearish-only rule cost us nothing? Owner 11/30: "fix your code to not miss trades" after QQQ
rallied +8% (608 -> 658, 11/20-11/30) while the regime stayed RISK-OFF and every pass sat in cash.

Entry at the signal day's close (the 15:40 CLOSE pass), TQQQ shares, GTC OCO stop/target, time stop.
One position per signal family at a time. Costs per side. Free Nasdaq daily history; stdlib; runs in Actions.
Writes trades/research/rebound.md. Every variant is printed, best or not, so nothing is cherry-picked."""
import datetime, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import scan

COST = 0.001                  # per side
DAYS = 1100                   # ~3 years of calendar days
EXITS = [(0.06, 0.12, 10), (0.08, 0.12, 10), (0.06, 0.08, 5)]   # (stop, target, max days)

def bars(sym):
    frm = (scan.NOW - datetime.timedelta(days=DAYS)).strftime("%Y-%m-%d"); to = scan.NOW.strftime("%Y-%m-%d")
    rows = scan.nq(f"historical?fromdate={frm}&todate={to}&limit=900", sym)["tradesTable"]["rows"]
    out = {}
    for r in rows:
        d = datetime.datetime.strptime(r["date"], "%m/%d/%Y").date()
        out[d] = tuple(scan.num(r[k]) for k in ("open", "high", "low", "close"))
    return out

def rsi_at(cl, i, n=14):
    return scan.rsi(cl[:i + 1], n) if i >= n else None

def signals(dates, spy, qqq):
    """{name: set(index)} of signal days. RISK-OFF here = SPY close under its 50-day SMA of the prior 50 closes
    (scan.tech compares today's price with the SMA of the 50 closes before it); VIX history is not free, so the
    live label (which also flips on VIX > 25) can only be stricter than this."""
    sc = [spy[d][3] for d in dates]; qc = [qqq[d][3] for d in dates]; qh = [qqq[d][1] for d in dates]
    out = {k: set() for k in ("BASE every RISK-OFF day", "TREND QQQ day >= +1.5%", "REBOUND rsi<35 in 5d + day >= +1% + close > 5d SMA",
                              "RECLAIM QQQ close > prior high after rsi<35 in 5d", "BEAR (current rule) QQQ day <= -1.0% -> SQQQ")}
    k = list(out)
    for i in range(55, len(dates)):
        s50 = sum(sc[i - 50:i]) / 50
        if sc[i] >= s50: continue
        day = qc[i] / qc[i - 1] - 1
        low_rsi = any((rsi_at(qc, j) or 99) < 35 for j in range(i - 5, i + 1))
        sma5 = sum(qc[i - 4:i + 1]) / 5
        out[k[0]].add(i)
        if day >= 0.015: out[k[1]].add(i)
        if low_rsi and day >= 0.01 and qc[i] > sma5: out[k[2]].add(i)
        if low_rsi and qc[i] > qh[i - 1]: out[k[3]].add(i)
        if day <= -0.01: out[k[4]].add(i)
    return out

def run(sig, dates, px, stop, tgt, hold):
    trades, busy = [], -1
    for i in sorted(sig):
        if i <= busy or i + 1 >= len(dates): continue
        entry = px[dates[i]][3] * (1 + COST); exit_px, j = None, i
        for j in range(i + 1, min(i + 1 + hold, len(dates))):
            o, h, l, c = px[dates[j]]
            if o <= entry * (1 - stop): exit_px = o; break            # gapped through the stop
            if o >= entry * (1 + tgt): exit_px = o; break             # gapped through the target
            if l <= entry * (1 - stop): exit_px = entry * (1 - stop); break   # stop first when both touch (conservative)
            if h >= entry * (1 + tgt): exit_px = entry * (1 + tgt); break
        if exit_px is None: exit_px = px[dates[j]][3]
        trades.append((dates[i], exit_px * (1 - COST) / entry - 1, j - i))
        busy = j
    return trades

def fmt(t):
    if not t: return "0 | | | | "
    r = [x[1] for x in t]; tot = 1.0
    for x in r: tot *= 1 + x
    return f"{len(r)} | {sum(x > 0 for x in r) / len(r):.0%} | {sum(r) / len(r):+.2%} | {tot - 1:+.0%} | {sum(x[2] for x in t)}"

def main():
    spy, qqq, tq, sq = bars("SPY"), bars("QQQ"), bars("TQQQ"), bars("SQQQ")
    dates = sorted(set(spy) & set(qqq) & set(tq) & set(sq))
    sig = signals(dates, spy, qqq)
    L = [f"# RISK-OFF rebound backtest ({datetime.date.today()}): {dates[0]} -> {dates[-1]}, {len(dates)} sessions",
         "", f"Entry at the signal day's close; TQQQ for bullish rows, SQQQ for the BEAR row; {COST*100:.2f}%/side; stop checked before target.",
         "", "| signal | stop/target/days | trades | win | avg | total | days held |", "|---|---|---|---|---|---|---|"]
    for name, s in sig.items():
        px = sq if name.startswith("BEAR") else tq
        for st, tg, hd in EXITS:
            L.append(f"| {name} | {st:.0%}/{tg:.0%}/{hd}d | {fmt(run(s, dates, px, st, tg, hd))} |")
    L += ["", "Last signal days (newest 6):"]
    for name, s in sig.items():
        L.append(f"- {name}: " + ", ".join(str(dates[i]) for i in sorted(s)[-6:]))
    L += ["", "Read: a row is evidence only with >= 20 trades, a positive average after costs, and a clear margin over",
          "BASE (buying TQQQ on any RISK-OFF day); otherwise the signal adds nothing to plain beta. Daily bars only."]
    out = pathlib.Path(__file__).with_name("rebound.md"); out.write_text("\n".join(L) + "\n"); print("\n".join(L))

if __name__ == "__main__":
    main()
