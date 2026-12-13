# Government ideas: local scope and ten-year balance

13 December 2026. This is a targeted correction to the Phase XIV government branch, not an assertion that the full technology tree is balanced.

## Defect

Centralized Administration previously collected +2 treasury per month but subtracted 1 loyalty **every quarter in every owned territory**. In three same-seed Standard Senate observer games, original retained territory averaged 30 loyalty by month 120 (versus 69–70 with no government idea); 36–52 owned territories fell below 40 loyalty. Because tax receipts scale with loyalty, the central route ended about 800 treasury poorer despite its direct income. Senatorial Consultation instead granted stability monthly and loyalty every quarter everywhere, reaching 100 stability and 100 average original-territory loyalty in the same comparison.

The sources support much narrower historical statements. Caesar describes Varro's levies, shipbuilding and collection in Further Spain (*Civil Wars* 2.17–18), and a particular Senate debate in Rome (*Civil Wars* 1.32–33). Neither account establishes a fixed response from every province in every quarter. The new effects remain explicit game interpretations.

## Rules now in force

| Idea | Benefit | Cost or limit |
| --- | --- | --- |
| Centralized Administration | +2 treasury each month | −1 loyalty at each year end only in owned territories outside that court's home culture |
| Senatorial Consultation | +1 national stability at a quarterly review while stability is below 80; +1 year-end loyalty in Roman-culture territory with satisfaction at least 55 and loyalty below 80 | National idea adoption takes one additional month; a foreign court still needs a supportive Roman civic community to adopt it |

The central strain can still make a recently conquered, already disaffected province worse. The AI now checks vulnerable outside-culture territory before buying or retaining the policy in peace. Policy IDs and active-save slots are unchanged, so upgraded saves receive the revised rules automatically.

## Evidence

`tools/government-idea-isolation-audit.mjs` starts the same Senate state for each of three seeds (101, 503, 2027), then equips either no government idea, Centralized Administration or Senatorial Consultation without paying research costs. It advances 120 normal months with opposing AI and war active, declines civil settlements and checks save upgrade every 24 months. This isolates continuing policy effects while retaining normal simulated disturbances. At month 120:

| Seed | No idea: initial loyalty / treasury | Central: initial loyalty / treasury / sites below 40 | Consultation: initial loyalty / treasury / stability |
| --- | ---: | ---: | ---: |
| 101 | 70 / 2651 | 64 / 2754 / 0 | 74 / 2762 / 80 |
| 503 | 69 / 2590 | 65 / 2697 / 0 | 75 / 2729 / 68 |
| 2027 | 69 / 2470 | 65 / 2588 / 0 | 75 / 2616 / 80 |

The paid, player-directed `tools/senate-adaptive-play.mjs` route researches and adopts five ideas, scouts and attacks in a Standard dual-front campaign, then upgrades saves three times across 120 months. The coercive path won in seeds 101, 503 and 2027 with 0 territories below 40 loyalty at month 120; the old seed-503 path had 68 below 40 and a rebel war. This does not prove that every aggressive strategy is safe or that the civic path is always preferable. In a seed-503 civic run, the Senate also won but eight territories were below 40, reflecting other decisions and captured regions.

Focused rules cover year-end locality, quarterly threshold, peacetime AI decisions, bilingual policy text and upgraded saves. All 899 rules pass. The English and Chinese Chrome save/load route, source-card browser route and complete grand campaign browser route pass. A unified module version refresh ensures existing browser caches load the new rules throughout the campaign, atlas and Legacy views. The public preview deployed the exact independent-branch commit. Its real-browser smoke passed after a slow first tile load: detailed Italian terrain, Roman-period Po layer, language switching, imported naval saves and report views all worked with zero page errors or missing same-origin assets. The online check now allows 60 seconds for initial map completion and prints pending requests, failed requests and unloaded sources if it times out. Broader tree combinations, foreign-court active play, twenty-year player war and historical illustration review remain to be audited separately.
