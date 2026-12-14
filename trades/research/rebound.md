# RISK-OFF rebound backtest (2026-12-14): 2023-12-11 -> 2026-12-11, 754 sessions

Entry at the signal day's close; TQQQ for bullish rows, SQQQ for the BEAR row; 0.10%/side; stop checked before target.

| signal | stop/target/days | trades | win | avg | total | days held |
|---|---|---|---|---|---|---|
| BASE every RISK-OFF day | 6%/12%/10d | 51 | 43% | +1.45% | +68% | 181 |
| BASE every RISK-OFF day | 8%/12%/10d | 45 | 51% | +1.61% | +66% | 188 |
| BASE every RISK-OFF day | 6%/8%/5d | 63 | 49% | +0.81% | +39% | 150 |
| TREND QQQ day >= +1.5% | 6%/12%/10d | 18 | 44% | +1.51% | +22% | 86 |
| TREND QQQ day >= +1.5% | 8%/12%/10d | 17 | 47% | +0.69% | +4% | 86 |
| TREND QQQ day >= +1.5% | 6%/8%/5d | 19 | 53% | +1.38% | +23% | 61 |
| REBOUND rsi<35 in 5d + day >= +1% + close > 5d SMA | 6%/12%/10d | 11 | 36% | +0.70% | +3% | 53 |
| REBOUND rsi<35 in 5d + day >= +1% + close > 5d SMA | 8%/12%/10d | 11 | 36% | -0.43% | -10% | 53 |
| REBOUND rsi<35 in 5d + day >= +1% + close > 5d SMA | 6%/8%/5d | 11 | 45% | +0.94% | +7% | 34 |
| RECLAIM QQQ close > prior high after rsi<35 in 5d | 6%/12%/10d | 11 | 36% | +0.56% | +2% | 51 |
| RECLAIM QQQ close > prior high after rsi<35 in 5d | 8%/12%/10d | 11 | 36% | -0.57% | -11% | 51 |
| RECLAIM QQQ close > prior high after rsi<35 in 5d | 6%/8%/5d | 11 | 45% | +0.94% | +7% | 32 |
| BEAR (current rule) QQQ day <= -1.0% -> SQQQ | 6%/12%/10d | 37 | 35% | +0.37% | -2% | 112 |
| BEAR (current rule) QQQ day <= -1.0% -> SQQQ | 8%/12%/10d | 35 | 37% | -0.16% | -20% | 133 |
| BEAR (current rule) QQQ day <= -1.0% -> SQQQ | 6%/8%/5d | 42 | 38% | -0.74% | -33% | 97 |

Last signal days (newest 6):
- BASE every RISK-OFF day: 2026-12-04, 2026-12-07, 2026-12-08, 2026-12-09, 2026-12-10, 2026-12-11
- TREND QQQ day >= +1.5%: 2026-07-30, 2026-11-09, 2026-11-11, 2026-11-23, 2026-11-27, 2026-12-01
- REBOUND rsi<35 in 5d + day >= +1% + close > 5d SMA: 2026-07-30, 2026-11-09, 2026-11-11, 2026-11-23, 2026-11-27, 2026-11-30
- RECLAIM QQQ close > prior high after rsi<35 in 5d: 2026-11-04, 2026-11-09, 2026-11-11, 2026-11-23, 2026-11-27, 2026-11-30
- BEAR (current rule) QQQ day <= -1.0% -> SQQQ: 2026-11-19, 2026-11-20, 2026-11-24, 2026-12-04, 2026-12-07, 2026-12-10

Read: a row is evidence only with >= 20 trades, a positive average after costs, and a clear margin over
BASE (buying TQQQ on any RISK-OFF day); otherwise the signal adds nothing to plain beta. Daily bars only.
