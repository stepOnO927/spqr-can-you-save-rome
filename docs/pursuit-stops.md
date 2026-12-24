# Pursuit at sea

The fleet panel shows the route duration at current speed, the remaining sighting window and the expected position after each movement still covered by that report. A slow mixed fleet may run out of time halfway. Players can launch the pursuit anyway. A later report can redirect it. With no update, the fleet keeps its position after the order expires.

The simulation checks fleet encounters after monthly movement. Two trireme groups may cover two sea zones per month. A slower convoy can stop in the very first one. The AI tests the reported upper strength at each end-of-month position against 1.5 times the friendly warships on that pursuit in the same waters. Ships passing through between encounter checks do not count as reinforcements. A group unable to pass an intermediate check cannot support a later engagement. The same check runs after a report changes and on the first movement after loading.

The planning window remains two months. Older reports may still appear in the four-month route history. This rule concerns interception based on reports. It leaves player orders, convoy screens and the combat roll intact.

Quiet patrols can form a pair or a group of three when a single command would decline contact. A patrol in transit, a station reporting pirate pressure at or above 12, or a watch needed to stage troop transport stays out of the pool. Hull, supply, mission and treasury constraints still apply.

## Reproduction

- Run node --test test/patrol-response.test.js for one- and two-month approaches, diversion, stale intelligence, a hostile stop, converging or separate groups, reversed fleet order and player discretion.
- Run node tools/naval-route-intel-browser.mjs for an imported Senate test situation with a one-month-old report. A four-month westward route leaves time for only one move. Issue the order, reach the Ionian Sea, reload and advance. The pursuit ends in the Ionian Sea with three legs unsailed.
- Run node tools/natural-naval-contact-cohort.mjs --months=120 for 15 Parthian observer games. Each run reloads through the save upgrader every 24 months. Counts of active orders are fleet-months. They do not measure new orders or tactical victories.

## Observer result

Both runs used the intermediate-stop check. The second added the quiet-watch rule. All 15 records matched across the two runs. Five naval battles occurred in four starts (29, 2027, 8191 and 7321). Caesar had four fleet-months of interception, the Senate zero. Neither recorded a disrupted military crossing. The Senate won nine civil wars and Caesar six. The controlled tests establish coordinated patrol behavior, but the cohort supplies no evidence that the change increased ordinary contact frequency.
