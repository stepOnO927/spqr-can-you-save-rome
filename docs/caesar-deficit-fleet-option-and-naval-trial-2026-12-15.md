# Caesar deficit and naval strategy review — 15 December 2026

## Rejected AI order change

A reversible experiment let an AI war squadron leave a quiet pirate patrol for a nearby enemy-port blockade when the ordinary budget reserve was met. In seed 29, that shifted the Senate's first blockade from month 15 to month 2 and produced the first naval battle in month 6. By month 36 the trial had two naval battles and 88 Senate versus 13 Caesarian territories; the current rules had no naval battle and 57 versus 44 territories. The existing test that intentionally keeps a quiet wartime patrol failed under the trial (198/199 focused naval tests passed). The policy was reverted before this commit. The paired month records remain in ignored `outputs/naval-quiet-patrol-{baseline,trial}-29.jsonl`.

One seed cannot establish a general win rate, and shared campaign random draws make later land differences difficult to attribute. The result is enough to reject this unbalanced early-pressure mechanism. AI naval engagement and player counterplay remain open.

## Long Caesar command route

`tools/caesar-active-browser-play.mjs` drove the real atlas command interface using player-visible front information, with seed 8191, a 60-month limit and the `SPQR_CAESAR_VISIBLE_FRONT=1` policy. It recorded 35 UI decisions, including 7 scouts and 11 attacks, and reached a terminal defeat at month 46. The 46-month history contained 22 battle records. The browser reported no page errors or missing same-origin assets; it saved a bilingual mobile view and the final defeat review in ignored `outputs/caesar-active-browser-seed8191-60m-dec15/`.

The route took Rome by January 48 BCE, then lost stability as cash and food turned negative. At month 7 it had 32¤, a projected −16¤/month, and a docked idle war fleet costing 10¤/month. The scripted policy did not lay up that fleet. This is a long-run decision and information problem, not proof that reserve alone would have prevented defeat.

## Shipped budget advice

When projected cashflow is negative and debt is present or no more than six months away, the monthly budget now checks only the player's own idle, docked, non-reserved war fleets. For the fleet with the largest real upkeep saving, it shows the current and reserve upkeep and the corresponding change in projected cashflow. It names the actual disadvantages: no transport, 40% reserve battle readiness, two-month mobilization and the loss of the discount if the harbor falls. It points to Detailed Atlas → Naval → Fleets. The advice disappears when no eligible fleet or urgent deficit remains, or the campaign is formally ended. No naval, economic or AI rule changed.

The controlled Caesar fixture showed −13¤/month before reserve and −5¤/month after the actual fleet order, exactly the eight-coin saving shown beforehand. English 1440-pixel and Chinese 390-pixel browser routes visited both the main campaign budget and detailed atlas budget, then issued the reserve order; both had no page or local asset errors. The focused budget rules, save upgrade and all 930 project rules pass. Screenshots are in ignored `outputs/idle-fleet-budget/`.

This improves the player's ability to diagnose a crisis. A human-directed long war, overall economic balance, naval AI strategy and counterplay still require more testing.
