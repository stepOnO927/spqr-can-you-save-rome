# Armory, emergency recruitment and field collapse

[Caesar, Civil War 1.34.5](https://adfonteslibrary.org/work-caesar-civil-war#par-e4-p4) places arms workshops inside Massilia during its defense. The passage supports wartime manufacture. The permanent building, upkeep, and reduction from 24 to 21 treasury are game choices.

The old defeat rule assumed every new levy cost 24. The current rule asks the same local recruitment function as the player and emergency AI. A completed, owned armory can keep a command in the field when it still has 6 food and 3,000 manpower. Field collapse and territorial rout remain separate. The loser records the immediate replacement shortfall for the bilingual review. Old saves without this evidence omit the shortfall. Ordinary reinforcement of existing armies is unchanged.

## Paid campaign checks

Run `node tools/armory-campaign.mjs`. All three starts use normal resources, defensive orders, paid quarrying, metal extraction and armory research, then local construction and a paid levy. The script reloads every six turns. Caesar also mothballs the fleet and raises taxes for four months. These are controlled development routes with limited military orders.

| Player | Armory site | Construction completed | Last turn | Treasury |
| --- | --- | ---: | ---: | ---: |
| Senate | roma | 15 | 36 | 585 |
| Egypt | egypt | 15 | 36 | 42 |
| Caesar | t002 | 15 | 20 | -57 |

Caesar had 22 treasury on turn 16. The reloaded campaign allowed a second levy at 21, leaving 1. Removing the building in a separate control copy triggered field collapse immediately. By turn 20 the Senate held that district, the replacement price was 24, and Caesar lost. These results demonstrate a narrow survival window, without establishing whether the investment normally pays off.

The unit tests cover both Roman commands and the 20–24 price boundary. The browser route with SPQR_ARMORY=1 checks a one-unit shortfall in English and Chinese, mobile layout and access to the final save. Its prepared record is distinct from the three campaign trials.
