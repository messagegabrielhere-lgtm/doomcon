# RISK-OFF rebound backtest (2026-12-07): 2023-12-04 -> 2026-12-04, 754 sessions

Entry at the signal day's close; TQQQ for bullish rows, SQQQ for the BEAR row; 0.10%/side; stop checked before target.

| signal | stop/target/days | trades | win | avg | total | days held |
|---|---|---|---|---|---|---|
| BASE every RISK-OFF day | 6%/12%/10d | 51 | 45% | +1.59% | +81% | 177 |
| BASE every RISK-OFF day | 8%/12%/10d | 44 | 52% | +1.71% | +71% | 184 |
| BASE every RISK-OFF day | 6%/8%/5d | 62 | 50% | +0.92% | +48% | 147 |
| TREND QQQ day >= +1.5% | 6%/12%/10d | 18 | 50% | +1.90% | +31% | 82 |
| TREND QQQ day >= +1.5% | 8%/12%/10d | 17 | 53% | +1.22% | +14% | 82 |
| TREND QQQ day >= +1.5% | 6%/8%/5d | 19 | 53% | +1.38% | +23% | 61 |
| REBOUND rsi<35 in 5d + day >= +1% + close > 5d SMA | 6%/12%/10d | 11 | 45% | +1.33% | +11% | 49 |
| REBOUND rsi<35 in 5d + day >= +1% + close > 5d SMA | 8%/12%/10d | 11 | 45% | +0.39% | -1% | 49 |
| REBOUND rsi<35 in 5d + day >= +1% + close > 5d SMA | 6%/8%/5d | 11 | 45% | +0.94% | +7% | 34 |
| RECLAIM QQQ close > prior high after rsi<35 in 5d | 6%/12%/10d | 11 | 45% | +1.20% | +9% | 47 |
| RECLAIM QQQ close > prior high after rsi<35 in 5d | 8%/12%/10d | 11 | 45% | +0.25% | -2% | 47 |
| RECLAIM QQQ close > prior high after rsi<35 in 5d | 6%/8%/5d | 11 | 45% | +0.94% | +7% | 32 |
| BEAR (current rule) QQQ day <= -1.0% -> SQQQ | 6%/12%/10d | 36 | 33% | +0.21% | -7% | 107 |
| BEAR (current rule) QQQ day <= -1.0% -> SQQQ | 8%/12%/10d | 34 | 35% | -0.34% | -25% | 128 |
| BEAR (current rule) QQQ day <= -1.0% -> SQQQ | 6%/8%/5d | 41 | 37% | -0.95% | -38% | 93 |

Last signal days (newest 6):
- BASE every RISK-OFF day: 2026-11-27, 2026-11-30, 2026-12-01, 2026-12-02, 2026-12-03, 2026-12-04
- TREND QQQ day >= +1.5%: 2026-07-30, 2026-11-09, 2026-11-11, 2026-11-23, 2026-11-27, 2026-12-01
- REBOUND rsi<35 in 5d + day >= +1% + close > 5d SMA: 2026-07-30, 2026-11-09, 2026-11-11, 2026-11-23, 2026-11-27, 2026-11-30
- RECLAIM QQQ close > prior high after rsi<35 in 5d: 2026-11-04, 2026-11-09, 2026-11-11, 2026-11-23, 2026-11-27, 2026-11-30
- BEAR (current rule) QQQ day <= -1.0% -> SQQQ: 2026-11-13, 2026-11-16, 2026-11-19, 2026-11-20, 2026-11-24, 2026-12-04

Read: a row is evidence only with >= 20 trades, a positive average after costs, and a clear margin over
BASE (buying TQQQ on any RISK-OFF day); otherwise the signal adds nothing to plain beta. Daily bars only.
