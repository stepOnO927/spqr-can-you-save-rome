# Senate isolated-corridor recovery — 13 December 2026

The Standard, seed-503, 240-month paid coercive Senate replay ended in January 29 BCE with 8,738 Spanish soldiers, 15 morale and 18% supply at Lutetia. Two other Senate armies were also trapped there. Only three adjoining Senate provinces formed their disconnected land component. Rebel-held Bibracte (t033) and Lugdunum (t032) separated that component from an owned supplied province at t047. Simply retreating one tile left supply at 18%.

## Player-commanded route

From that serialized campaign state, the player ordered the Spanish army through two legal one-province strategic retreats to Avaricum, sent dated scouts to Bibracte, accepted the uncertain pre-battle assessment, and occupied it. The player then sent a second dated scout report and occupied Lugdunum through normal march resolution. Other factions received their ordinary monthly turns. The run saved and reloaded after both occupations. Neither site had a defending field army at arrival in this particular state; this run is an unopposed occupation, **not evidence of an assured battle victory**.

The corridor reopened in July 29 BCE. The Spanish army had 6,029 men, 15 morale and 76% supply; the force left at Lutetia regained a 52% supply route. A paid month of veteran rest and drill cost 8 treasury and 2 national food, kept experience at its maximum of five, and raised Spanish morale to 21 in August. The corresponding browser path used the actual atlas retreat, pre-battle, scout, attack and rest buttons in English and Simplified Chinese, resumed after a save reload and had no page or asset errors. A separate campaign-screen browser check used the recovered save, issued the same paid order and verified the exact 8/2 deductions.

Waiting from the same opening save without player orders left Bibracte and Lugdunum rebel-held. In July the Spanish army still had 6,029 men, 15 morale and 18% supply; by August it had 5,667 men. The directed route did not prevent the first six months of attrition, but reopening the land corridor halted its continuation in this replay. The two paths can diverge later as the AI and reconnaissance consume random decisions.

## Veteran recovery rule

The original five-experience training gate permanently hid the only paid, noncombat morale recovery order from these exhausted veterans. Veterans below 100 morale may now pay the existing 8 treasury and 2 food for one month of rest and drill **only while their actual supply is at least 50% at order time**. It grants two immediate morale and four on completion, while normal shortages, battles and other monthly effects still apply. It grants no extra experience. An undersupplied veteran cannot order it, a queued order cannot be bought twice after a reload, and old saves need no migration.

This is a game recovery mechanism, not a claim that a particular Roman force regained six morale units from a documented ancient drill. Wider morale pacing, rebel defense, alternative corridors and human play across different seeds remain open.

Reproduce the source state by running `tools/senate-adaptive-play.mjs` with `SPQR_SENATE_MONTHS=240`, `SPQR_SENATE_SEED=503`, `SPQR_SENATE_POLICY=coercive`, `SPQR_SENATE_INVEST=1`, `SPQR_SENATE_NAVAL=1` and `SPQR_SENATE_EXPORT=<local-json-path>`. Then pass the exported save to `tools/senate-isolated-corridor-play.mjs` and `tools/senate-isolated-corridor-browser-play.mjs`. Set `SPQR_SENATE_RECOVERY_EXPORT=<second-local-json-path>` on the engine route and pass that save to `tools/veteran-rest-campaign-browser-smoke.mjs` for the campaign screen.
