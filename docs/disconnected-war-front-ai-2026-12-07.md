# Disconnected war-front AI, 7 December 2026

## Reproduced defect

In a 360-month Standard grand-campaign observer run with seed 503, the Senate retained a war with Egypt but had no field army in its Anatolian land component. Four Senate armies, about 12,175 men at month 60, remained in western components. The old routine recruitment check used the national field total, which concealed the unguarded eastern front. At month 360 the same western army positions and Egyptian war remained.

## Rule change

The AI now scans each contiguous component of its own land holdings. Once every four months, if a component borders a country it is actually at war with and contains no friendly field army of at least 1,200 men, it may pay for a levy at that front. The decision requires at least 65 treasury, 3 projected monthly budget after existing costs, and a six-month food reserve. The border decision uses ownership and the AI's own armies; it never consults hidden enemy strength. The normal paid recruitment, reinforcement and strategic movement rules still apply.

## Matched campaign check

Seed 503 was replayed from the same deliberately exposed Senate–Egypt frontier, with Egyptian ownership of `t087` and `t090` and Senate ownership of Anatolia. Both branches started with 500 treasury, 400 food and 60,000 manpower and ran 36 ordinary simulated months.

| Measure | Previous rule | New rule |
| --- | ---: | ---: |
| First Senate army in Anatolian component | None through month 36 | 3,000 at month 4 |
| Battles in that component by month 36 | 0 | 4 |
| Senate treasury at month 24 | 107 | 62 |
| Senate control of five inspected Anatolian sites at month 36 | 0 | 0 |

The rule creates an actionable, costly defense. It does not guarantee success; in this seed Egypt eventually took the whole inspected component. A focused test also checks that an already covered front and a court with only 30 treasury do not raise a duplicate or unfunded levy.

Three separate 360-month observer seeds (101, 503 and 2027) completed with save upgrades every 24 months. Senate month-360 treasury was 5,319, 5,553 and 4,375 respectively, versus 5,440, 4,016 and 3,686 under the previous rule. The changed decisions alter later random branches and diplomacy, so these totals cannot be read as a direct economic benefit. The large postwar Senate surplus persists; this front rule does not close long-campaign economic balance.

All 891 rules and the complete grand browser smoke passed. The browser flow exercised both campaign and atlas screens but did not manually replay this rare eastern-front state; that evidence comes from the controlled engine campaign above.

## Remaining work

Continue with player-directed long campaigns, postwar spending and financial balance, and review whether fleets can realistically move troops between separated theaters. Expand across more war setups and verify on the public preview after upload. This check does not establish historical campaign balance or final map/art acceptance.
