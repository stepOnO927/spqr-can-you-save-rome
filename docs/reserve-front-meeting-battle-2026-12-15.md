# Reserve Mobilization at an active front, and a meeting-battle repair

A paid Standard Senate campaign was created through the English campaign UI. The player researched Legion Field Training, then Reserve Mobilization, equipped the latter in the single military idea slot, advanced to month 9 and saved. From that same save, the audit compared Reserve Mobilization, Legion Field Training and an empty military slot. In each case the player legally raised three armies in Spoletium and ordered all three toward enemy-held Perusia. Four random seeds were replayed for each slot choice.

The first actual-combat replay exposed a rule bug. Caesar's column marched from Perusia toward Spoletium in the same month. The meeting-battle resolver included only the first Senate army and the first Caesar army. The other two Senate armies then made a separate attack. All land armies marching together between those same two regions with one month left now join the same meeting battle. Each participant's intercepted order is cleared and receives a dated battlefield-contact report in the correct opposing region. A focused regression checks a three-army Senate column meeting a two-army Caesar column, losses, no fort bonus, territorial ownership and all five reports. The AI can issue a new order later in the turn after the intercepted battle.

In the repaired encounter, all three new Senate armies faced a roughly 9,000-man Caesar column in one battle. This was a genuine simulation result, not a fixed win or defeat. The chosen four seed rolls all favored Caesar; Reserve Mobilization's newly raised armies started at 68 morale, Legion Field Training's at 64, and the empty slot's at 58. Their respective defensive power was 8,841 / 8,671 / 8,418 and their Senate casualties were 3,275 / 3,290 / 3,315. The policy bought a small reduction in losses here but did not overcome Caesar's stronger force. This single saved situation and four rolls do not establish general balance across fronts, factions or campaign lengths.

Reproduce the player-created save and comparison:

```powershell
$env:SPQR_RESERVE_LANG='en'
$env:SPQR_RESERVE_SAVE_PATH='outputs/reserve-mobilization-paid-save.json'
node tools/reserve-mobilization-browser-play.mjs
node tools/reserve-mobilization-field-audit.mjs
```

The saved fixture is deliberately kept out of Git; the browser route creates it locally from legal UI orders. The field audit reads that state and uses the game's real `recruit`, `previewMarch`, `moveArmy` and `tick` rules. The whole suite passed 934/934 tests after the repair. The grand campaign browser smoke passed after the repair. Broader player-commanded war and policy-slot balance remain open.
