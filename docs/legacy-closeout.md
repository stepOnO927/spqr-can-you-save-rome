# Result screens and earned city

## Loading an earlier decision

Run `node tools/legacy-branch-receipt.mjs`. The classic campaign displayed a slot selector at the end of play but never handled the Load button. The test now uses the visible controls in both campaigns. It checks empty-slot feedback and reopens the campaign before settlement. A different ending in the same month preserved the first chronicle and the original 180 Laurel payment. The in-progress campaign kept its achievements private.

## Building the city

Run `node tools/legacy-earned-full-city-browser-play.mjs` locally with Chrome and Playwright. Ten Standard Senate simulations (seeds 14 through 23) advanced 36 months each. The script retired each campaign and retried settlement to check that a second claim paid nothing. The resulting profile had three buildings and 4,350 Laurels including the starting grant.

The browser imported that profile, completed two petitions and purchased the remaining buildings. It had 15 Laurels after purchases. City activities and one controller-driven race brought this run to 338. The browser checked all five standings separately from invitation messages, switched to Chinese at 390 pixels wide and verified the exported profile after import. No page errors or missing assets were recorded.

These are automated scenarios. Ten short campaigns do not establish long-war balance.
