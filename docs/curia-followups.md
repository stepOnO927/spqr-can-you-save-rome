# The Curia after the vote

These nine cases are fictional city stories. Their support changes and Laurel payments affect the persistent city. They do not change military stats or expose active campaign milestones.

The grain vote selects one implementation dispute. Public stores bring a dispute over evening distribution, a private contract brings rival measures, an audit brings seven missing households, and rejection leaves bakers extending credit. Two subsequent rulings unlock that hearing. Choosing witnesses or a magistrate determines which review arrives after one more ruling. A new archived campaign lasting at least 12 months may substitute for each waiting period. A saved vote predating checkpoints can open the first hearing immediately.

A recorded defeat opens a one-time emergency decree. Requisitioning carts leads to rival claims for a broken axle. Guaranteeing rooms leads to duplicate invoices for a single wounded veteran. The claim follows another ruling or a newly archived campaign of at least 12 months. Both decisions retain the source run ID. City decisions record actual changes after the 0–100 limits, date and claimed payment. Existing decisions without those values remain readable.

## Earned progression

Run node tools/legacy-earned-full-city-audit.mjs without flags and again with --grain. Each sequence uses Standard Senate campaigns, seeds 14 through 23, no player orders, 36 monthly advances per campaign, formal retirement, duplicate settlement checks, and profile export/import between runs. The starting profile includes 150 Laurels and three sites. Neither sequence edits the wallet. Both hear the doorway and grain petitions after the first run. The second also passes the public motion and chooses citizen witnesses and private review.

| Milestone | First two rulings only | With grain hearings |
| --- | --- | --- |
| Camp and museum | Run 1 | Run 1 |
| Intelligence office | Run 8 | Run 7 |
| Palace and all 12 sites | Run 10 | Run 10 |
| Remaining Laurels | 15 | 205 |

The difference consists of 50 for passage and two 70-Laurel rulings. This measures one purchase order and a repeated retirement strategy. It does not establish typical completion time for mixed victories and defeats.

## Verification

Run node --test legacy/grain-docket.test.js for all eight grain paths, both emergency paths, capped support, old votes and campaign checkpoints. Run node tools/legacy-curia-vote-browser.mjs for English desktop and Chinese mobile. Its defeat is a controlled finalized fixture. The progression trials above use simulated campaigns.

## The estate case and the archive limit

Hearing the villa case last could leave no further petitions to count toward its three-ruling delay. Each initial decision now leads to a different hearing after three subsequent rulings or the first newly archived campaign lasting at least 12 months. An audit leads to the relief ledger, confiscation to a noble's challenge, and selling the claim to a contractor to a dispute over charging tenants for an appeal. The last case is fictional. It offers publication, investigation or renewal, with different consequences for support, reputation and corruption.

The Curia shows how long a hearing must wait. Profiles keep a compact list of settled run IDs alongside the capped archive. A new civic term starts only on the first qualifying settlement. Replaying a retired run cannot displace a newer archived record or advance a new hearing. Existing city profiles use IDs still found in their archive, achievement evidence and triumphs. An older run already erased from every record before this change cannot be identified retrospectively. Past villa decisions retain their position in the ruling log. A new qualifying settlement can advance them.

### Verification

- Run `node --test legacy/villa-docket.test.js` for the three branches, legacy rulings, the 11/12-month boundary, and replays after both 50 and 100 entries. Archive capacity stress tests use distinct prepared run IDs.
- Run `node tools/legacy-curia-vote-browser.mjs` for English and Chinese. Import six prior decisions, sell the claim through the Curia, play and retire a 12-month Senate campaign in the engine, import that profile, then void the extra fee. The browser checks the 70-Laurel payment, six points of popular support and reload behavior.
- Run `node tools/legacy-earned-full-city-audit.mjs --grain --estate`. Ten Standard Senate retirements of 36 months each, with duplicate settlement checks and city file round trips, funded all 12 sites with 345 Laurels left. The two estate decisions account for 140 Laurels. This is a fixed retirement strategy.
