# Estate Organization: long-war balance and historical scope

8 December 2026. This follows the [short paid-effect audit](estate-organization-effect-audit-2026-12-03.md), which correctly measured the former rule but explicitly left long-war balance open.

## Reproduction

`tools/senate-adaptive-play.mjs` now accepts `SPQR_SENATE_POLICY=none|coercive|civic`. Each run starts a Standard Senate campaign, pays real quoted prices, issues dated scouting, reinforcement, march, attack and emergency-resource orders, declines inbound civil settlements, and checks battle reports, achievement privacy and save upgrades. The coercive plan pays for Legion Training, Centralized Administration, Hardline Diplomacy, Public Works as a prerequisite, Estate Organization and Ancestral Rites; it equips five ideas. The civic plan pays for and equips five opposed ideas. The player strategy and random seed are otherwise the same within each pair. This is a scripted player command policy, not human improvisation or a clean estimate of each idea's separate effect.

Before this change, Estate Organization granted **+2 national food per month** and removed **one loyalty every quarter in every owned territory**. Centralized Administration also removed one quarterly local loyalty. Their combined global −2 meant a small national food gain strained even urban regions without estates. All three 120-month dual-front coercive routes finished at war with rebels, while the civic routes did not. Seed 503 had 65 of 73 remaining Senate regions below 40 loyalty. This was a sustained, paid campaign problem that the prior three-month effect check could not reveal.

## Rule change

Estate Organization now grants +2 national food per month and costs 1 treasury per month in administration. It no longer lowers every province's loyalty. The separate Estate Labor Control idea still carries its explicit quarterly satisfaction and loyalty strain in productive rural territory. Centralized Administration's own quarterly local loyalty strain remains in place, as do research, adoption and prerequisite costs.

[Cato, *On Agriculture* 1–2](https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Cato/De_Agricultura/A%2A.html) advises a farm owner to inspect the farm, question the overseer and review labor, produce and accounts. It does not describe a republic-wide loyalty penalty. Both the state food yield and the new administrative fee remain labeled as game interpretations on the English and Chinese card.

| Standard dual-front seed, month 120 | Old coercive territories / treasury | New coercive territories / treasury | Civic territories / treasury | New coercive low-loyalty regions |
| --- | ---: | ---: | ---: | ---: |
| 101 | 61 / 194¤ | 83 / 1,262¤ | 83 / 2,964¤ | 21 |
| 503 | 73 / 29¤ | 76 / 36¤ | 92 / 2,849¤ | 68 |
| 2027 | 63 / 438¤ | 85 / 1,464¤ | 83 / 2,711¤ | 21 |

Both versions paid 209¤ for all six coercive research projects and five adoptions, and all five intended ideas remained equipped. The new rule removed the rebel war by month 120 for seeds 101 and 2027, but **seed 503 still had a rebel war and 68 low-loyalty regions**. The two other seeds retained many vulnerable regions. A separate 240-month AI-observer replay still ended with only 24–31 Senate regions on the coercive path. The change does not solve all long-term loyalty or fiscal balance.

An Iberia-focused, bold, settlement-seeking 120-month command path also exercised Hardline Diplomacy's negotiation context. For seed 503 the coercive path settled 15 months earlier than civic and held 79 versus 78 regions at month 120, while civic treasury and loyalty remained higher. Seeds 101 and 2027 produced different settlement timing or no formal coercive result, so this is evidence of strategy sensitivity, not a universal advantage.

## Verification and limits

The paid English desktop and Chinese 390-pixel browser routes each researched Public Works and Estate Organization, adopted the idea, saved the campaign and compared three actual monthly turns against a cloned unequipped control. They observed +2/+4/+6 cumulative food, −1/−2/−3 treasury and no local loyalty difference, with no page or asset errors. A focused rule test covers the budget, bilingual labels and save upgrade; all 898 project rules and the complete grand browser route pass. The grand browser check also exposed a test race: a second uploaded file was read asynchronously while the test immediately counted the previous campaign's route markers. The check now waits for the route markers to detach, then confirms they are gone; no production map reset change was needed.

Remaining: audit Centralized Administration's all-region loyalty cost and Senatorial Consultation's all-region gain over longer active campaigns, test more faction and policy combinations, and check whether civic investment, taxation and repeal let a struggling coercive state recover without an automatic collapse. The scripted command routes do not establish human win rates or that the full 50-idea tree is balanced.
