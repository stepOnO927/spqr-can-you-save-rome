# Late-peace tax relief: paired current-build trial — 5 December 2026

The current national budget grants standard taxation its full local tax base and low taxation 65% of that base; low taxation also adds two points to each region's monthly tax-pressure component. The ordinary AI does not switch tax rates. To test whether tax relief could absorb long-peace treasury surpluses, `tools/late-peace-tax-relief-trial.mjs` replayed three current-build 240-month Parthian-observer campaigns twice at the same future seeds, with a save upgrade every 24 months. The variant changed only the Senate's public tax setting: in peace, treasury at least 600 coins and a projected low-tax balance of at least +5 coins/month triggered low tax; a new war, treasury below 250 or projected low-tax balance below −10 reverted it. This is an experiment, not a shipped AI rule or a player win-rate sample.

| Seed | Month | Baseline land / treasury / net / civic satisfaction | Relief land / treasury / net / civic satisfaction | Relief switches |
| ---: | ---: | --- | --- | ---: |
| 29 | 120 | 101 / 1,342¤ / +46¤ / 52 | 101 / 847¤ / +26¤ / 82 | 1 |
| 29 | 240 | 101 / 3,477¤ / +40¤ / 51 | 101 / 3,715¤ / +49¤ / 96 | 2 |
| 503 | 240 | 50 / 1,163¤ / +26¤ / 76 | Identical to baseline | 0 |
| 2027 | 240 | 84 / 3,007¤ / +25¤ / 64 | Identical to baseline | 0 |

At seed 29 the Senate lowered tax at turn 99, when it held 872 coins and projected +29 coins/month at the lower rate. By turn 120 its treasury was 495 coins below baseline and average civic satisfaction 30 points higher. It restored normal tax at turn 144 on entering war. By turn 240 both variants still held 101 territories and 30 Workshops, but the relief route had two Milestones, much higher civic satisfaction and 238 more treasury. The later fiscal difference is a compound campaign outcome; this pair does not isolate tax revenue from loyalty, population, construction and war decisions. Seeds 503 and 2027 never satisfied the peace-and-surplus trigger, so the variants followed identical outcomes.

The proposed switch is not a reliable surplus cure across these three futures. It creates a worthwhile civic benefit in a peaceful window, but can indirectly strengthen later revenue and has no effect during continued war. No production tax, AI or budget rule was changed. A longer-term fiscal pass should measure useful postwar spending and real player choices, while preserving funds needed for renewed war. The older 22,033-coin observer snapshot is not a current-build baseline; the current paired figures above supersede it for these three seeds.
