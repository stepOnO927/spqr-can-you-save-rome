# Legion Field Training in active Caesar wars — 4 December 2026

The earlier catalog sweep proved that the idea can be researched, adopted, saved and displayed. This comparison asks whether paying for it helps a player-like command in a sustained war. The same Standard Caesar route used public territorial control, owned forces and dated reports, an Italian and western front, two-month emergency tax when allowed, real combat and save reloads. Only `SPQR_ADAPTIVE_POLICY_IDEA=legion-training` changed within each seed pair. The route did not build optional workshops or irrigation, leaving research possible at the opening.

| Future RNG seed | No policy | Paid Legion Field Training |
| --- | --- | --- |
| 101 | Defeat in October 46 BCE; 19 battles; final treasury −100¤, food −62, no field army | Researched in January and ordered adoption in April 49 BCE; active by July. Defeat in December 48 BCE; 12 battles; 24 territories but zero stability, −82¤, −41 food and 1,031 field troops |
| 503 | Defeat in March 45 BCE; 18 battles; zero territories and field army | Same paid research/adoption timing; defeat in March 46 BCE; eight battles, zero territories and field army |

For seed 101 at July 49 BCE, the trained route had 13,999 field troops and 50¤ versus 13,994 troops and 54¤ in the control. By January 48 BCE it had −20¤ and 47 stability versus 34¤ and 53 stability. The stronger doctrine cannot compensate for the subsequent food, treasury and territorial crisis in this strategy. The card's +6% attack and +6 starting levy morale have separate matched combat and recruitment checks; this route measures the whole policy and its opportunity cost, not an isolated combat coefficient. Later AI decisions can diverge after the campaign states diverge.

An initial workshop-first pair reached December 48 BCE with identical outcomes because the idea was never researched. It therefore measured nothing about Legion Field Training. `tools/caesar-adaptive-play.mjs` now records `policyActiveMonths`; `SPQR_ADAPTIVE_REQUIRE_POLICY=1` fails such a route with an explicit message. A no-investment required-policy route passed, and the unaffordable workshop-first route failed as intended.

These are two deterministic automated-player strategies. They do not establish a human win rate, prove that training is always a poor choice, or justify changing the current research fee, upkeep, combat modifier or initial treasury. A solvent, player-directed front with replacement levies may value training differently. More seeds, distinct tactics and actual browser play remain open.
