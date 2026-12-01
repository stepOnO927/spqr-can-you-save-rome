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

## Exposed fleet reserve and faster offensive comparison

A month-by-month replay of seed 211 found another concrete cost. The starting Caesarian fleet was laid up at Cisalpine Gaul for 2 treasury per month. After the Senate took that harbor, the naval rules correctly forced the fleet to sea and restored its 10-treasury monthly upkeep. The land campaign's projected monthly treasury balance fell from about −6 to −14 at that point. The fleet panel previously explained the initial discount but not the cost of losing the harbor. It now shows the actual discounted and full upkeep, the loss-of-harbor consequence, and a warning when the harbor borders a wartime enemy. The existing save-compatible loss-of-harbor behavior remains unchanged. English and Chinese rule and 390-pixel browser checks cover the warning.

For a paired player-command test, a faster policy let strong, supplied, high-morale formations attack during the first year without paying for fresh scouts at every new target. A second policy sailed the fleet to Narbo and laid it up there after arrival; a third recruited a paid Roman garrison after taking Rome. These are optional test-runner policies, not changes to campaign rules. All used only public control and the player's own forces and resources.

| Seed and policy | End | Caesar holdings | Treasury | Food | Result |
| --- | --- | ---: | ---: | ---: | --- |
| 211, faster offensive, exposed reserve | March 47 BCE | 16 | −100 | −60 | Defeat |
| 211, faster offensive, Narbo reserve | December 48 BCE | 20 | −40 | −52 | Defeat |
| 503, faster offensive, Narbo reserve | May 46 BCE | 19 | −21 | −82 | Defeat |
| 503, same plus Rome garrison | March 47 BCE | 26 | −10 | −74 | Defeat |
| 2027, faster offensive, Narbo reserve | May 47 BCE | 8 | −24 | 3 | Defeat |
| 2027, same plus Rome garrison | March 47 BCE | 10 | −94 | −46 | Defeat |

At seed 211 the sheltered fleet cost more during its four-month transfer but kept the projected cash deficit around −8 rather than −16 by January 48 BCE; territorial and field-army counts were nearly identical then. At seeds 503 and 2027, holding Rome with a new 3,000-man levy changed the war, but its ongoing grain and treasury bill also accelerated resource shortages. These comparisons do not justify a blanket resource increase or prove that faster or more cautious play is best. The next player-directed acceptance route should test planned relief of Rome, food-producing holdings, and realistic fleet redeployment without imposing the runner's fixed two-front orders.

## Seed 211: early eastern corridor and short-run supply warning

Two more Standard player-command runs used the same opening orders: XIII attacked the Italian frontier immediately, then took the eastern inland approach; VIII attempted the western approach through Emporiae; the Adriatic fleet sailed to Narbo for reserve. Both used the player's dated reports, temporary emergency tax, bounded recruitment and retreat, and save reloads. One spent on workshop research and two rear workshops; the other conserved that money. The investment run lost in November 47 BCE with eight holdings, −2 treasury, −65 food and no surviving field troops. The conservation run lost in December 48 BCE with 21 holdings, −38 treasury, −51 food and 2,681 field troops. In both, VIII attacked Emporiae twice and lost both engagements. The investment run later lost a battle at Rome; the conservation run lost the Spoletium approach. These are two poor scripted strategies, not evidence that either faction has a guaranteed result. The runner's repeated attacks and decision to reject an offered settlement should not be mistaken for a human player's choice.

The runs highlighted a decision-information gap rather than a combat-rule error. The pre-battle screen already listed current treasury, food and monthly net changes, but a player had to calculate whether scouting, waiting or reinforcing could be paid for before food or cash ran out. It now gives an approximate month count when either resource is within six months of crossing zero, or says when shortage/debt penalties are already active. It uses the player's current national budget only and cautions that war and seasons can change the estimate. It never reads opposing resources or strength. A real browser check with a disputed reconnaissance pair exposed a second interface bug: changing language closed the open pre-battle assessment. The same target and confirmation are now reopened in the selected language, with the decision still uncommitted. The English/Chinese mobile battle, save/reload and after-action path passes.
