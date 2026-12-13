# Twenty-year active Senate campaigns: rites and provincial revolt

13 December 2026. This extends the Phase XIV government-idea balance check. `tools/senate-adaptive-play.mjs` now accepts a 240-month Standard campaign with six save upgrades. The player-directed route uses the same dated reconnaissance and legal orders as the game, pays for research and adoption, and continues after civil-war victory. It can scout and fight rebels as well as Caesar. This is scripted play, not a substitute for a long human browser campaign.

## Finding

The Centralized Administration and Estate Organization changes prevented the previous ten-year blanket-loyalty collapse. A different twenty-year failure remained in the coercive five-idea route: Ancestral Rites Patronage gives −1 satisfaction each quarter to territories with influential rites different from the court's own tradition. In a low-satisfaction territory, the ordinary economy then subtracts loyalty monthly; at loyalty below 25, national stability below 60 and weak local defense, the ordinary rebellion rule can trigger. The active Senate player kept the initial religion policy and eventually faced a rebel war in all three seeds. Simply attacking reachable rebels did not prevent the wider loss of territory.

The policy card already showed the quarterly satisfaction cost but did not explain the loyalty and rebellion thresholds. Its English and Chinese effects now state that chain and point to existing countermeasures. The religion panel separately counts territories whose dominant tradition differs from the court's.

## Matched player choice

The optional `SPQR_SENATE_RITES=1` route observes its **own** outside-tradition territories. If any falls below 55 satisfaction while Ancestral Rites is equipped, it pays the normal 18 treasury and 2 stability to switch to Recognize Local Rites, with the normal three-month transition. The unchanged run keeps customary religion. The five paid national ideas, seed, army logic, opposing AI and six save upgrades are otherwise identical. The script does not inspect hidden AI information. Seed 503 switched in September 43 BCE.

| Seed | Customary rites: territory / rebel war at month 240 | Timely local rites: territory / rebel war | Civic five-idea path: territory / rebel war |
| --- | ---: | ---: | ---: |
| 101 | 61 / yes | 83 / no | 83 / no |
| 503 | 74 / yes | 93 / no | 92 / no |
| 2027 | 63 / yes | 85 / no | 83 / no |

All nine paths retained Senatorial civil-war victory and completed 240 months without finalizing the campaign. The local-rites paths ended with zero owned territories below 40 loyalty, treasury of 6018, 4245 and 6772 respectively, and six successful save upgrades. They are not a guaranteed optimal strategy: another tax regime, conquest sequence, religion choice, AI course or difficulty can change outcomes. The paired result does show that the long-run risk is playable and counterable through a visible, paid decision. Player-facing wording now makes the possible consequence explicit before the decision.

The historical link on Ancestral Rites is Cicero's *De Legibus* 2.8.19–22, a proposed rule on inherited and foreign rites. Neither a fixed quarterly rate nor a republic-wide implementation is claimed as historical fact. Foreign-rites response and revolt thresholds are game rules.
