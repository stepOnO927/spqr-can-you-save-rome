# Caesarian observer cohort and extinct-fleet repair — 3 December 2026

The current independent-branch build was replayed from `newGrandGame('egypt')` on Standard difficulty. Egypt issued no orders. Caesar and the Senate used their actual AI rules for 120 months at future random seeds 91, 8191, 7321 and 9191. These are four observer histories, not estimates of a human player's win rate. The earlier seed-7321 comparison in `caesar-ai-player-comparison-2026-12-02.md` describes an older ruleset and must not be used as a current baseline.

| Seed | Caesar at month 24: land / treasury / food | Civil-war result | Caesar at month 120: land / field troops |
| --- | --- | --- | --- |
| 91 | 42 / −1 / 14 | Caesarian settlement, December 48 BCE | 42 / 11,896 |
| 8191 | 37 / −16 / −3 | Senatorial military victory, November 45 BCE | 0 / 0 |
| 7321 | 40 / −7 / 23 | Unresolved at month 120 | 27 / 1,446 |
| 9191 | 35 / −26 / −8 | Senatorial military victory, May 45 BCE | 0 / 0 |

At month 24 the sampled Caesarian tax income ranged from about 9.9 to 14.6¤, while army upkeep ranged from 13.5 to 15.9¤. Two failing runs briefly paid 10¤ naval upkeep because their Cisalpine harbor was lost and its laid-up fleet had to sail elsewhere; it returned to reserve by month 30. This is a consequence of territorial loss and an additional short-term cost, not evidence that naval upkeep alone caused the collapse. Lost tax and grain territory, debt penalties, troop losses and local rebellion compounded differently in each run. The four histories do not justify changing the starting treasury, food or difficulty.

The seed-8191 replay exposed a separate deterministic defect. After the recorded military result, Caesar reached zero land and zero land troops in November 45 BCE. Its warship squadron and a merchant hull remained offshore with no friendly port. The AI could no longer issue a land recovery order, but the hulls remained in the active simulation and the war with rebels remained open. A military loser now retires active fleets, merchant voyages, shipbuilding jobs and obsolete wars only once it has **both** zero land and zero surviving land troops. Historical battle/naval reports, the civil-war result and other campaign evidence stay in the save. A loser with remaining territory keeps its fleet; a negotiated settlement alone does not trigger this cleanup.

The controlled rule covers a current turn, an old-save upgrade, and the remaining-territory case. The natural seed-8191 replay now has zero Caesarian fleets, voyages and wars from month 58 onward, and reloading month 120 does not recreate them. The broader active-war balance question remains open: test responsive human-directed command, more seeds and multiple front policies before altering economic rules.
