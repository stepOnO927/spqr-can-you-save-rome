# Phase XIV: opposed national-idea campaigns

8 December 2026. This is a balance probe, not full Phase XIV acceptance.

## Method

`tools/phase-xiv-opposed-policy-campaigns.mjs` starts Standard Senate games from the same three seeds (101, 503, 2027). It runs each for 240 continuous months through the normal `tick` simulation. One path researches and equips Legion Training, Centralized Administration, Hardline Diplomacy, Estate Organization and Ancestral Rites; Public Works is paid for as a prerequisite but not equipped. The opposed path researches and equips Frontier Defense, Senatorial Consultation, Diplomatic Accommodation, Public Works and Rhetorical Education. Research and adoption pay the actual quoted treasury costs. Civil settlement proposals are declined in both paths. The script upgrades a cloned save every 24 months and checks that the policy snapshot survives unchanged. Neither path issues player army or diplomacy orders; AI decisions, combat and geography remain live.

The coercive path spends 209¤ on research and adoption; the civic path spends 164¤. This unequal cost is part of the present balance, not an attempt to equalize the doctrines. All five intended ideas were active in both paths at month 240 for every seed.

## Defect and change

Centralized Administration previously added 2¤ to monthly national income, subtracted one loyalty from every owned territory each quarter, **and subtracted one national stability every month**. The civic alternative adds one stability monthly and one local loyalty quarterly, with a real one-month policy-change delay. The central stability charge accumulated even when the treasury was solvent and provinces remained orderly.

Removing only Centralized Administration's monthly stability drain leaves its local loyalty cost, higher research/adoption cost and incompatibility with Senatorial Consultation and Provincial Autonomy. Reserve Mobilization still carries a monthly stability drain; its peace-time AI avoidance and retirement are covered separately. The central policy card already derives its visible effects from the rule data, so the removal also corrects its English and Chinese displayed numbers.

| Seed | Coercive stability, month 36: before → after | Coercive stability, month 120: before → after | Coercive stability, month 240 after | Civic stability, month 240 |
| --- | ---: | ---: | ---: | ---: |
| 101 | 28 → 56 | 0 → 56 | 56 | 100 |
| 503 | 29 → 57 | 0 → 53 | 53 | 100 |
| 2027 | 28 → 56 | 0 → 56 | 56 | 100 |

The paired replay changed no measured treasury, territory, army or battle outcomes for these seeds. At month 240 the coercive paths had 25, 25 and 31 Senate territories, versus 49, 53 and 53 for the civic paths; treasury was 899/766/1194¤ versus 6537/6353/6322¤. These differences include downstream AI warfare and unequal idea costs. They are **not** estimates of one doctrine's isolated economic or combat effect. The civic route still dominates these three largely autonomous Senate futures, so neither overall route balance nor war-time counterplay is resolved by this fix.

Verification: 897 rule tests pass. The targeted Chrome route loads an equipped Senate campaign, checks the English and Chinese policy text, saves and reloads through the visible setup panel, and sees no page exceptions. The grand campaign and Legacy Library browser smokes pass. The wider Phase XIV browser script was stopped after its opening card audit and first seven routes because it repeats dozens of unrelated scenarios; that partial run is not counted as a full pass.

## Remaining acceptance

Run player-directed active-war campaigns for both opposed paths, especially with compatible construction and reinforcement choices. Measure whether coercive income, command tempo and military ideas produce a useful advantage, and whether the remaining local loyalty strain is recoverable. Repeat with Caesar and foreign courts; check longer save histories and browser UI in both languages. Do not claim the Phase XIV tree is fully balanced from these three Senate seeds.
