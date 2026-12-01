# RISK-OFF rebound backtest (2026-12-01): 2023-11-27 -> 2026-11-25, 753 sessions

Entry at the signal day's close; TQQQ for bullish rows, SQQQ for the BEAR row; 0.10%/side; stop checked before target.

| signal | stop/target/days | trades | win | avg | total | days held |
|---|---|---|---|---|---|---|
| BASE every RISK-OFF day | 6%/12%/10d | 50 | 44% | +1.60% | +79% | 172 |
| BASE every RISK-OFF day | 8%/12%/10d | 42 | 52% | +1.70% | +66% | 179 |
| BASE every RISK-OFF day | 6%/8%/5d | 60 | 50% | +0.92% | +46% | 143 |
| TREND QQQ day >= +1.5% | 6%/12%/10d | 17 | 47% | +1.96% | +30% | 77 |
| TREND QQQ day >= +1.5% | 8%/12%/10d | 16 | 50% | +1.23% | +13% | 77 |
| TREND QQQ day >= +1.5% | 6%/8%/5d | 18 | 50% | +1.01% | +14% | 59 |
| REBOUND rsi<35 in 5d + day >= +1% + close > 5d SMA | 6%/12%/10d | 10 | 40% | +1.38% | +10% | 44 |
| REBOUND rsi<35 in 5d + day >= +1% + close > 5d SMA | 8%/12%/10d | 10 | 40% | +0.33% | -2% | 44 |
| REBOUND rsi<35 in 5d + day >= +1% + close > 5d SMA | 6%/8%/5d | 10 | 40% | +0.24% | -1% | 32 |
| RECLAIM QQQ close > prior high after rsi<35 in 5d | 6%/12%/10d | 10 | 40% | +1.23% | +8% | 42 |
| RECLAIM QQQ close > prior high after rsi<35 in 5d | 8%/12%/10d | 10 | 40% | +0.18% | -3% | 42 |
| RECLAIM QQQ close > prior high after rsi<35 in 5d | 6%/8%/5d | 10 | 40% | +0.24% | -1% | 30 |
| BEAR (current rule) QQQ day <= -1.0% -> SQQQ | 6%/12%/10d | 36 | 33% | +0.21% | -7% | 107 |
| BEAR (current rule) QQQ day <= -1.0% -> SQQQ | 8%/12%/10d | 34 | 35% | -0.34% | -25% | 128 |
| BEAR (current rule) QQQ day <= -1.0% -> SQQQ | 6%/8%/5d | 41 | 37% | -0.95% | -38% | 93 |

Last signal days (newest 6):
- BASE every RISK-OFF day: 2026-11-18, 2026-11-19, 2026-11-20, 2026-11-23, 2026-11-24, 2026-11-25
- TREND QQQ day >= +1.5%: 2026-03-04, 2026-03-31, 2026-07-30, 2026-11-09, 2026-11-11, 2026-11-23
- REBOUND rsi<35 in 5d + day >= +1% + close > 5d SMA: 2026-03-31, 2026-04-01, 2026-07-30, 2026-11-09, 2026-11-11, 2026-11-23
- RECLAIM QQQ close > prior high after rsi<35 in 5d: 2026-04-06, 2026-07-30, 2026-11-04, 2026-11-09, 2026-11-11, 2026-11-23
- BEAR (current rule) QQQ day <= -1.0% -> SQQQ: 2026-11-05, 2026-11-13, 2026-11-16, 2026-11-19, 2026-11-20, 2026-11-24

Read: a row is evidence only with >= 20 trades, a positive average after costs, and a clear margin over
BASE (buying TQQQ on any RISK-OFF day); otherwise the signal adds nothing to plain beta. Daily bars only.
