# Caesar command: three-seed food and cash strategy comparison — 3 December 2026

The current `tools/caesar-long-play.mjs` simulated Standard Caesar campaigns with player-visible map control, dated reconnaissance, paid orders, war tax, emergency resources, a reserve fleet and save upgrades. XIII secured Roma when it could; VIII pursued the western front. The route attempted a civil settlement only after public territorial conditions allowed a proposal. The player policy never read concealed enemy armies. Each run had a 120-month ceiling but reached defeat earlier. These are scripted decisions in the real simulation, not human win-rate measurements or browser UI play.

| Future seed | Investment policy | Result | Final treasury / food / land / field soldiers |
| ---: | --- | --- | --- |
| 29 | No irrigation | Defeat, Dec 46 BCE | −100¤ / −100 / 0 / 0 |
| 29 | Irrigation | Defeat, Dec 46 BCE | −100¤ / −100 / 0 / 0 |
| 29 | Attempted irrigation then Workshops | Defeat, Dec 46 BCE | −100¤ / −100 / 0 / 0 |
| 503 | No irrigation | Defeat, Jul 47 BCE | +66¤ / −12 / 19 / 2,486 |
| 503 | Irrigation | Defeat, Jan 46 BCE | −100¤ / +129 / 34 / 0 |
| 503 | Attempted irrigation then Workshops | Defeat, Dec 47 BCE | −100¤ / +71 / 32 / 0 |
| 7321 | No irrigation | Defeat, Sep 48 BCE | +15¤ / −42 / 16 / 3,112 |
| 7321 | Irrigation | Defeat, Jun 47 BCE | −61¤ / −50 / 7 / 0 |
| 7321 | Attempted irrigation then Workshops | Defeat, Jun 47 BCE | −61¤ / −50 / 7 / 0 |

The attempted combined policy did **not** establish a Workshop economy. In seed 503 it paid to research Craft Workshops in February 48 BCE, but never finished a Workshop: its treasury then stayed below the policy's 45¤ construction threshold. `caesar-long-play.mjs` now reports peak and final Workshop counts so future summaries cannot silently treat this attempt as a built income plan.

Two further current-opening routes, without a specified future seed, separated a northern counterattack from holding XIII in Roma. The counterattack lost Roma by March 48 BCE and ended in June 47 BCE with six territories and 226 soldiers. Holding XIII in Roma repelled an attack in February 48 BCE and still held the city in July, but continued deficits led to its recapture in January 47 BCE; that route ended in May 47 BCE with nine territories and 528 soldiers. The city defense bought time without curing the fiscal and food trend.

The seed-503 comparison is especially useful: without irrigation the treasury stayed positive but the field army broke; with irrigation national food recovered, while treasury reached −100¤ and the field army still broke. The game already shows debt's monthly morale penalty. These data do not prove that one resource rule is wrong, because project spending changes AI reactions and random draws, and the script's western-front targeting is still weak. No balance constants were changed. The next trial should use actual interface decisions to preserve a funded field reserve and tax-producing rear, then check more seeds before adjusting difficulty or income.
