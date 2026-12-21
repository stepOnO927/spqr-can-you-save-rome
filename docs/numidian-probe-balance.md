# Numidian mounted reconnaissance

[Caesar, Civil Wars 2.25](https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/2B%2A.html) places cavalry sent by Juba in the fighting around Utica. The mounted screen is an optional game interpretation. Neither the scouting assignment nor these numerical odds are claimed as historical measurements.

The general idea has a stronger detection bonus (+12 percentage points versus +8). The Numidian policy instead lowers a present enemy's chance to notice a probe on a plain from 55% to 35%. Both retain the food payment, casualty roll, limited readiness and uncertain estimates. The preview uses the player's own policy and known terrain. It is identical with and without an unseen garrison. Ordinary scouting is unaffected by the new concealment rule.

## Paired probes

Run node --test test/mounted-probe.test.js. The test declares a Numidia–Mauretania war and compares 200 identical seeds per configuration. The comparison controls terrain and resets the probing unit between attempts. Baseline and mounted probes raised 109 and 69 alerts on plains, respectively. Both raised 109 in hills. Both retained casualties and inconclusive reports. A separate paid route checks research, adoption, removal, a save round trip and both languages.

## Cost over three years

Run node tools/numidia-recon-long.mjs. Each Standard Numidian campaign starts with 60 treasury, buys the chosen policy as soon as possible, reloads after 18 months and advances 36 months. No extra income actions or forced wars. Seeds 14 and 2027 yielded the same results.

| Policy | Months active at month end | Months below zero | Closing treasury |
| --- | ---: | ---: | ---: |
| None | 0 | 0 | 96 |
| Field Scout Coordination | 32 | 6 | −6 |
| Numidian Mounted Scouts | 31 | 8 | −8 |

These are passive fiscal controls. They show the pressure of ongoing upkeep on a small starting tax base. They cannot establish the value of avoiding a counterattack in a player-led war. Costs and the ordinary scout bonus are unchanged.

## War and the garrison response

Run node tools/numidia-recon-war.mjs with no options, then with --hold, then with --natural. Each command runs both campaign seeds and all three policies. Numidia pays for research and adoption before declaring war on Mauretania in July 49 BCE. After a single probe and a save round trip, the defender has one turn to act. Numidia attacks or holds and makes no further interventions. The comparison ends after 36 months or at terminal defeat. A second save round trip occurs in month 18.

The first two runs set the recon stream to 2 before the probe. The exposure roll is about 0.46, deliberately between the thresholds. The final run leaves the stream untouched. The table shows outcomes for seeds 14 and 2027 respectively. Treasury at early defeat is not a full three-year closing balance.

| Orders | Policy | Enemy alerted | Home retained | End treasury |
| --- | --- | --- | --- | --- |
| Attack | None | yes / yes | no / no | 26 / 26 |
| Attack | Field coordination | yes / yes | no / no | −74 / −74 |
| Attack | Mounted | no / no | no / no | −66 / −66 |
| Hold | None | yes / yes | yes / yes | 85 / 85 |
| Hold | Field coordination | yes / yes | yes / yes | −15 / −15 |
| Hold | Mounted | no / no | yes / yes | −15 / −15 |
| Natural attack | None | yes / yes | no / no | 26 / 26 |
| Natural attack | Field coordination | yes / yes | no / no | −74 / −74 |
| Natural attack | Mounted | no / yes | no / no | −66 / −78 |

In this opening the alerted enemy held, while the unalerted enemy marched toward Numidia. In the three unalerted attack runs Numidia lost all territory before the horizon. In the alerted attacks it still held the enemy objective at the horizon. The fixed-roll sample isolates a decision branch. Two campaign seeds do not estimate a general win rate. Neither paid policy recovered its cost in these single-probe runs. A player choosing a different strategy or conducting repeated operations could see different returns.

### Defender controls

The AI now holds all distinct alerted sites still controlled, checking resources before each reinforcement. The defending player receives one dated contact per site per month, with no opposing unit identifier, source region, headcount or future order. A third party alone cannot spot an incursion for the territorial owner. The notifications, monthly briefing and chronicle use the same event. Run node tools/probe-alert-browser.mjs for a low-treasury AI probe in March 48 BCE in a controlled Senate save.
