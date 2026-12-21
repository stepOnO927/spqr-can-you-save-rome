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

## Repeated contact and counterattacks

The following baseline was recorded on e44577bf. For current opposing marches see the road contact results below.

Run `node tools/repeated-contact.mjs` and repeat with `--timing`. Each comparison uses four seeds (14, 2027, 8301, 22381), each played with and without paid mounted scouts. These are eight paired openings per policy. The timing run repeats the single probe as its control. The player declares war after six months and makes no further economic interventions. All campaigns run to month 36. No contact rolls are forced.

The first experiment schedules six monthly attempts or one initial probe and five months of waiting. Each army then attempts the same attack. A retry with either type of reconnaissance must fail without changing the serialized campaign. The third successful monthly order is reloaded when available. Costs below are totals for eight campaigns per row. Losses exclude battles and supply.

| Policy | Orders accepted | Strength ranges | Food | Treasury | Probe losses | Defender alerts from probes | Held target at end | Held home at end |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| One probe | 8 | 8 | 24 | 0 | 242 | 5 | 8 | 0 |
| Monthly probes | 48 | 23 | 144 | 0 | 697 | 8 | 6 | 0 |
| Monthly scouts | 40 | 20 | 80 | 160 | 0 | — | 8 | 0 |

The four mounted scout campaigns completed four scout missions each. The other four campaigns completed six each. Estimates can describe an empty route. The sample measures whether a range arrived and remained uncertain, without scoring its accuracy.

The timing control tests whether waiting alone explains the lost home region. Immediate attackers took the target by month 8 and lost home by month 10 in all eight runs. Five still held the target at the end. The single-probe force took its target at month 14 and lost home at month 18 or 20. A force ordered to hold at declaration kept home in six runs and lost it in month 36 in two. It never took the target. The player did not dispatch a second force, react to incoming troops or change plans after a report. The evidence warrants testing the timing of counterattacks and home defense before changing scout prices. It does not establish a general win rate.

### Order and interface checks

Training, scouting, probe recovery and reinforcement assembly exclude new field orders including strategic retreat. Waiting from a pending reconnaissance panel advances the normal simulation. A probe retains its friendly losses until recovery ends, including through save and reload. Older saves without a loss value display the recovery time alone. The panel does not disclose whether the enemy detected the probe.

Run `node tools/reinforcement-status-browser-smoke.mjs` for the Senate and `node tools/mounted-probe-browser.mjs` for Numidia. Both use the actual map renderer.

## Road contact and home defense

Previously a 2-month outward march and a 3-month counter-march ordered one month later passed through each other. Now the engine checks whether the sum of both columns' progress on the same road reaches one by the end of this month. An older save without elapsed time uses the remaining duration for that leg. A new leg starts at zero. Sea travel retains its separate rules. Only columns marching in opposite directions between their own territories at war qualify.

The meeting marker follows the same ordered waypoints as the march preview. With the faster army already halfway there, contact occurs 80% along its route, or 20% from the other end. Neither side gets fort protection or automatic occupation. During the Italian river test one legion meets the levies on the road while the second approaches on a separate road. If the levies stay home both legions arrive together.

### Paired campaigns after the correction

Run `node tools/repeated-contact.mjs --defense` and `node tools/repeated-contact.mjs --counter`. Four seeds each with and without mounted research, to month 36 or an earlier terminal result. The reserve plan pays normal recruitment and upkeep. The counterattack waits for a defensive win against Mauretania and two ready forces at home, dispatching the better combination of manpower and morale once if it has at least 2,000 soldiers, 55 morale and national food above six. No private enemy orders influence these decisions. Incoming movement in the output is diagnostic only.

| Plan | Runs | Home retained | Held enemy objective |
| --- | ---: | ---: | ---: |
| Immediate attack | 8 | 2 | 0 |
| Hold | 8 | 6 | 0 |
| One probe, then wait and attack | 8 | 0 | 8 |
| Recruit successfully, then attack | 4 | 3 | 0 |
| Recruitment failed, then attack | 4 | 1 | 0 |
| Recruit successfully, defend and counterattack | 4 | 4 | 2 |
| Recruitment failed, stay home | 4 | 3 | 0 |

All eight immediate attacks met resistance on the road at month 8. Six campaigns ended before month 36. The two successful counterattacks holding both objectives used seeds 8301 and 22381. All four mounted research openings failed to recruit at declaration, so comparing the recruited and unrecruited groups mixes research cost with force availability. These small samples support a viable alternative to leaving home undefended. They do not establish faction-wide balance.

Browser regression in tools/mounted-probe-browser.mjs checks the actual pre-battle order, two monthly advances, a clickable road marker and the battle report in English and Chinese.
