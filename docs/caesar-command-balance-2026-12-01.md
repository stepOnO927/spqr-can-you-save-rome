# Caesar command comparison — 1 December 2026

These are 120-month-cap scripted player-command tests on Standard difficulty. Decisions use the player's map, own resources and dated reconnaissance; they do not inspect hidden enemy armies. The route runner is `tools/caesar-adaptive-play.mjs`. All routes reserved the costly Adriatic fleet, used save reloads at months 12 and 36 when still active, and checked English and Chinese battle reviews. The single-push option now means one opening Italian order; an earlier test script accidentally allowed a second unscouted push in February.

| Seed and command policy | End | Caesar territory | Treasury | Food | Result |
| --- | --- | ---: | ---: | ---: | --- |
| 211, one Italian push, VIII to Italy, no new buildings | January 44 BCE | 0 | −100 | −62 | Defeat |
| 211, one push, hold Italian frontier until VIII arrives, no new buildings | October 45 BCE | 0 | −100 | −100 | Defeat |
| 211, same link-up, workshop-first spending | July 45 BCE | 0 | −100 | −100 | Defeat |
| 211, same link-up, irrigation-first spending | February 45 BCE | 0 | −100 | −100 | Defeat |
| 211, one push, VIII to Spain, inland Italian route, no new buildings | July 45 BCE | 0 | −100 | −100 | Defeat |
| 101, same split-front inland route | April 45 BCE | 0 | −100 | −53 | Defeat |
| 503, same split-front inland route | July 47 BCE | 23 | −100 | −20 | Defeat |
| 2027, same split-front inland route | November 48 BCE | 10 | 26 | 4 | Defeat |

The matched seed-211 Egypt-observer run let AI Caesar command itself. It reached a Caesarian civil settlement in month 23 with 44 territories, 38 treasury and 60 food. Its first year was sharply different: XIII took the Italian frontier and then used the eastern inland route to Rome, while VIII fought separately toward Hispania. Its treasury reached 20 by month 8, and XIII received reinforcements after real battles. The scripted player's reconnaissance and choice to delay repeatedly cost months; concentrating both armies in Italy increased the food bill, while the split-front script's repeated paid scouting and optional projects left too little cash. The player also made attacks on uncertain reports, so the failures cannot be attributed only to caution.

The repeated losses show a balance risk worth testing with human judgment and more command policies. They do not prove that Caesar is unwinnable, that the AI cheats, or that one source of income should be increased. The new pre-battle assessment now shows the player's current treasury, food and projected monthly balances, so a scouting or reinforcement decision can be judged alongside the campaign's ability to sustain it. The estimate can change with combat, territorial control and harvests; enemy strength remains uncertain.
