# Parthian Arrow Supply Trains: paid policy balance

The prior card granted **+6% defense** only on a supplied, owned Parthian-culture plain, but charged 27¤ research, 15¤ adoption and **3¤ each month**. The general Prepared Border Defense card granted +9% defense anywhere, cost 22¤ research plus 10¤ adoption and charged 1¤ monthly, with a −2% attack tradeoff. A paid Parthian 36-month route with the old arrow policy was in deficit. The specialist card's narrower defensive use was hard to justify even where its historical logistics theme fit.

I changed its game values to **+10% conditional defense and 1¤ monthly upkeep**. The higher 42¤ initial price, one extra research month, and local terrain, culture, ownership and supply limits remain. Prepared Border Defense still covers more locations but reduces attack power. The card's English and Chinese context and effect badges show the actual rules. The Plutarch citation describes replacement arrows borne by camels at Carrhae; neither percentage nor upkeep is an ancient measurement.

## Ordinary-resource war contrast

`node tools/parthian-arrow-war-balance.mjs` starts Standard Parthian games from each seed, pays the normal research and adoption prices when applicable, declares war on Armenia in month seven through the ordinary diplomacy rule, advances up to 120 months, and upgrades saves every 24 months. No army orders are issued. The same-seed `none`, `arrow` and `frontier` routes isolate a passive policy choice, while their later combat paths can diverge.

| Seed | No policy: loss month / cash | Old arrow: loss month / cash | Revised arrow: loss month / cash | Border defense: loss month / cash |
| --- | --- | --- | --- | --- |
| 101 | Survived 120 months / 268¤ | 55 / −54¤ | 55 / 43¤ | 55 / 55¤ |
| 503 | 21 / 80¤ | 21 / −10¤ | 21 / 22¤ | 21 / 31¤ |
| 2027 | 53 / 127¤ | 52 / −57¤ | 53 / 37¤ | 53 / 46¤ |

The revised arrow effect appeared in 7, 1 and 4 actual defensive battles, respectively. It prevented the old policy's severe extra treasury drain but did not save a passive command in these three wars. The no-policy seed-101 survivor and the identical loss dates for the two paid doctrines show why this is a *fiscal and option-value correction*, not a claim of improved win rates. A human player could recruit, scout, maneuver, tax or seek peace; these routes do none of that.

In the existing 36-month paid development audit, the military-first Parthian route now ends with 25¤ and +1¤/month instead of an automatic deficit; workshop-first ends with 62¤ and +2¤/month. The seed-101 120-month development replay still puts a route that adopts several additional policies at −19¤ and −1¤/month, while workshop-first with this one idea keeps 230¤ and +2¤/month. The real-interface Parthian route paid both research and adoption costs, completed a workshop, reloaded a manual save, switched English and Chinese, and ended at month 36 with 58¤, the +10%/1¤ effect active, and no page or asset errors.

The focused combat and development rules verify the same battle draw, 10% defensive-power change, losses, terrain/culture/supply restrictions, monthly upkeep, save reload and bilingual effect labels. The full project suite passed **903/903**. This is one card's balance pass; other ideas, player-led Parthian war strategy, cross-court adoption and whole-tree balance remain open.
