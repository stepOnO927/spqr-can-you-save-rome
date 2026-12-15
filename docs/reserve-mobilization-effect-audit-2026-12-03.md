# Reserve Mobilization: paid campaign effect audit

> Historical record: the −1 stability/month effect measured here was replaced on 15 December 2026 after a three-seed long-war balance audit. See [the current rule and paid replay](reserve-mobilization-long-balance-2026-12-15.md).

On 3 December 2026, `tools/reserve-mobilization-browser-play.mjs` played the Senate grand campaign through the actual English desktop and Simplified Chinese 390-pixel interfaces. It started a new Senate campaign, paid for Legion Field Training as a prerequisite, advanced three research months, paid for Reserve Mobilization, advanced three more research months, then paid to equip it and advanced two adoption months. The saved campaign at month 9 knew both ideas and had Reserve Mobilization in the military slot.

The card in both languages said `+120 manpower / month`, `+2 treasury upkeep / month`, and `−1 stability / month`. The test copied the actual saved state and removed the equipped idea from one copy only. At the same date, the national budget differed by exactly +120 manpower, −2 projected treasury and −1 projected stability. After one identical simulated month, the two states differed by exactly +120 manpower, −2 treasury and −1 stability. The browser reported no page errors or missing assets. Both language and viewport routes passed.

This checks paid research, prerequisite, adoption, saving, bilingual text and one real monthly settlement. It does not prove that the policy makes a long war winnable or that its historical source supplies the numerical values. The amounts are game design values; the citation's passage check is recorded in `docs/source-audit-caesar-governance-2026-12-02.md`. No balance rule or card wording changed in this audit.
