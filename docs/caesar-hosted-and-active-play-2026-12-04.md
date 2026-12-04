# Caesar active-war play and reinforcement status — 4 December 2026

This review used Standard difficulty. The first route was ordered by hand on the public independent preview using only the political map, own army/resource panels, and dated reports. The browser session ended after August 49 BCE when the tab was not retained across a tool interruption, so it is **eight months of observed play**, not a completed campaign. Two local follow-ups ran the existing changing-orders simulation for 18 months and the actual command UI for 24 months. Neither scripted path estimates a human win rate.

## Hosted manual route

| Month | Decision and information visible at the time | Observed result |
| --- | --- | --- |
| January–February 49 BCE | XIII (7,200) attacked Ariminum before scouting; VIII sent paid scouts to Emporiae. | XIII won Ariminum with 864 casualties. Western scout report did not confirm enemy strength. |
| February–March | XIII took the Arretium route, knowingly dependent on the Ariminum corridor. VIII requested 3,000 replacements for 24 treasury, 6 food, and 3,000 manpower. | XIII took Arretium. VIII reached 8,400 men. The army panel wrongly called its pending reinforcement a reconnaissance action. |
| March–April | XIII chose Spoletium as a second central approach. VIII attacked Emporiae at 8,400 despite weak intelligence. | XIII occupied Spoletium. VIII won a **march encounter** with 1,200 casualties; the report correctly said no territory was occupied. |
| April–May | XIII scouted Rome. | The report estimated 0–500 defenders at low reliability. Senate troops retook Ariminum, cutting XIII's operational supply from 88% to 18%. |
| May–August | XIII attacked Rome with the low-confidence report and survived a two-month siege while cut off. VIII reinforced again, recaptured Carcassonne, then attacked Emporiae. Caesar appointed finance and grain officials late in the crisis. | Rome and Emporiae were controlled by Caesar in August. XIII had fallen to 4,981; the western army held 9,600. Treasury was 15 and food 24, with a projected −11 treasury and −7 food per month. The coastal fleet was still at sea at 10 treasury/month; a return order was issued. |

The march-encounter result was initially easy to misread as territorial conquest when scanning only the victory headline. Its detailed battle panel explicitly said that the opposing marches fought without occupation. The larger play risk was keeping a single Ariminum supply corridor while both legions were committed elsewhere. This route succeeded at taking Rome but was not yet economically sustainable. The low-confidence Rome scout did not reveal exact defenders or guarantee the siege result.

## Longer follow-ups

The changing-orders engine replay at the fixed opening seed, with early attacks, visible-route safety, fiscal action and fleet shelter, ended in a Senate victory in June 48 BCE. Caesar had 13 territories, −25 treasury, 28 food and 2,342 field soldiers. The trace in `outputs/caesar-dec04-adaptive.json` is diagnostic data, not a browser-play claim.

The actual-interface 24-month route ordered moves, taxation, contributions, a fleet return and a later lay-up through the campaign controls. It reached January 47 BCE with 19 Caesarian territories, 4,012 men in the surviving western legion, −56 treasury, −38 food and zero stability, but no terminal campaign result yet. The Senate held Rome. The Adriatic fleet had 10 treasury/month upkeep while offshore; it was ordered back in month 11 and laid up in month 16, lowering upkeep to 2. The run had zero page errors and zero missing same-origin assets. Its four six-month snapshots and action record are in `outputs/caesar-active-browser-fleet-recovery-dec04-long/` and the console capture `outputs/caesar-active-dec04-console.json` (local diagnostic output, not committed).

These paths show a sharp long-war penalty when the supply corridor closes and when the initial fleet stays active without a naval purpose. They do not isolate a numerical balance defect: the human route entered an avoidable one-corridor siege, and the scripted routes do not defend the Italian rear as a coordinated army. A useful next comparison keeps one legion near Ariminum, orders the fleet home early, and measures whether Rome can be held without exhausting the western front. More seeds and a long Senate run are required before changing Standard resources or combat odds.

## Bugs and verification

The pending mission display used the same “Reconnaissance underway” text for scouts, probes and paid reinforcements, and the army status said “Ready”. The atlas now identifies each pending action in both languages. Probe contact already yields an immediate limited report, so its cooldown is labeled recovery, not a future report. Direct scout and probe buttons now refresh the army panel immediately; the pending scout button is disabled and the immediate probe report remains readable during recovery. `tools/reinforcement-status-browser-smoke.mjs` checked all three orders in both languages, saved and reloaded a paid reinforcement without paying twice, then advanced a month and observed 5,200 → 8,200 troops. The 815 project tests passed.

The older Phase XI browser script had stale expectations: after a battle it tried to select a no-longer-legal route, and it still expected the old combined 12% supply number. It now loads its intended controlled state before that assessment and checks the current separate 18% local supply and 65% national-food combat factor. The complete Phase XI desktop browser route passes in English and Chinese.
