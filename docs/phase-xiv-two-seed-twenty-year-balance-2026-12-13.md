# Phase XIV: two more twenty-year Senate contrasts · 13 December 2026

I ran four Standard Senate campaigns for 240 actual monthly simulation turns. For each seed, the same scripted player commander used ordinary resources, paid for economic construction when its visible budget allowed, operated a fleet, made military decisions from public ownership and dated reconnaissance, and saved/upgraded six times. Only the research and national-idea policy differed within a seed. The script is a reproducible stress route, not a human-play balance verdict.

| Seed | Paid idea route | Regions at January 29 BCE | Treasury | Food | Stability | Field soldiers | Mean local loyalty | Battles | Scouts / attacks |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 211 | Civic | 94 | 4,638 | 475 | 80 | 22,596 | 75 | 16 | 97 / 55 |
| 211 | Coercive | 74 | 6,121 | 375 | 57 | 17,669 | 96 | 17 | 142 / 91 |
| 7321 | Civic | 92 | 4,109 | 475 | 80 | 24,001 | 74 | 14 | 118 / 51 |
| 7321 | Coercive | 71 | 5,460 | 375 | 57 | 18,456 | 98 | 22 | 212 / 86 |

All four recorded a Senate civil-war victory. The seed-7321 coercive route was still at war with rebels at its final checkpoint; the seed-211 civic route had no active war. The civic routes held 20–21 more regions, but the coercive routes had 1,351–1,483 more treasury and higher mean local loyalty. Decisions and AI responses diverged after idea purchases, so the table does not isolate the numerical effect of any single idea. In particular, an extra scout or attack here is a consequence of a different campaign state, not a direct idea bonus.

The stress route paid for only two or three construction projects. Its large late treasuries are therefore evidence of unused investment capacity under this *scripted* spending policy, not proof that the game needs an arbitrary recurring tax. The coexistence of richer coercive courts with smaller holdings also prevents declaring either branch universally stronger from these four runs. The high food cap in the civic rows and the remaining postwar investment choices need longer human play.

Reproduce from the independent branch with `SPQR_SENATE_MONTHS=240`, `SPQR_SENATE_INVEST=1`, `SPQR_SENATE_NAVAL=1`, `SPQR_SENATE_SEED=211` or `7321`, and `SPQR_SENATE_POLICY=civic` or `coercive`, then run `node tools/senate-adaptive-play.mjs`. The script prints its paid orders, snapshots, resources and save reload count. No combat or economic rule was changed on the basis of this comparison.
