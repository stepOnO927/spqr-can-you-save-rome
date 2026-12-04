# Provincial Autonomy paid effect audit — 3 December 2026

## Historical boundary

Caesar's *Civil Wars* 2.19 describes Corduba and Carmona acting against Varro on their own initiative. It does not establish a formal provincial-autonomy program, a monthly cost or a fixed loyalty effect. The card already separates that evidence from the game's policy and numeric abstraction. Primary text: <https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/2A%2A.html>.

## Played route

The actual Standard Senate interface was played in English at 1440 pixels and Simplified Chinese at 390 pixels. Each run paid to research Senatorial Consultation, then Provincial Autonomy; equipped the latter, passed the adoption turns and saved in month 8. Both interfaces showed the quarterly loyalty and monthly treasury effects, with no browser errors or missing assets.

After save upgrade, each saved campaign was copied. One copy kept Provincial Autonomy equipped; the other had that one slot cleared. At the same starting state, the active effect was +2 loyalty per owned territory per quarter and −2 national treasury per month. The initial budget difference was −2¤ per month. At month 9, matching owned territories gained exactly two more loyalty points and treasury was 2¤ lower. At months 10 and 11, loyalty remained two points higher, while the treasury differences were −2¤ and −3¤. Their projected net budgets changed as loyalty affected taxable income. This is why an accumulating fixed −2¤ difference between two evolving campaigns would be an invalid expectation.

The idea's English and Chinese card now says the 2¤ is a direct policy expense and that higher loyalty can change tax income, so the net treasury result varies. The automated route checks this text and the saved monthly effects. `node tools/provincial-autonomy-effect-browser-play.mjs` passed both languages; `node --test test/development.test.js` passed 145/145.

## Still open

This verifies one policy in one Senate opening. It does not establish the value of Provincial Autonomy in a long war, the balance of its conflict with Centralized Administration, or the accuracy of every remaining idea card and historical source. Those remain in `OPEN_WORK.md`.
