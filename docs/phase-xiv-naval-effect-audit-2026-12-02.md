# Phase XIV naval effect audit — 2 December 2026

The first pass through the naval invention and building cards found four effects whose generic labels hid where they work. English and Simplified Chinese labels now state the operating conditions. The simulation values and save format did not change.

| Card | What its effect actually does | Controlled fleet result |
| --- | --- | --- |
| Fleet Coordination | Reduces the monthly supply loss of an active fleet **at sea** by 3; it does not add 3 to dockside recovery. | From 40 supply, an at-sea fleet ended at 32 without the idea and 35 with it. |
| Naval Supply Depot | Adds 12 to monthly supply recovery for fleets docked at **that port**. | From 40 supply, a docked fleet ended at 65 without the depot and 77 with it. |
| Naval Engineering Education | Adds 4 hull repair when an active fleet is at a shipyard and can pay 3 treasury and 1 timber for repair. | From 60 hull, funded repair reached 68 without the idea and 72 with it. |
| Naval Dockyard | Adds 8 hull repair to the same funded shipyard repair at **that port**. | From 60 hull, funded repair reached 68 without the dockyard and 76 with it. |
| Naval Training Facility | Adds 2 experience per month to an active fleet docked there with at least half its required crew. | The existing save/reload test verifies +2, then +2 again after reloading; an empty or laid-up fleet does not train. |
| Naval Crew Training | Adds 8% to the equipped faction's combat power at the moment a fleet fights. | A new matched two-trireme encounter at seed 3 held crew, morale, hull, supply, tactics and weather fixed. Without the idea the Senate lost 42 hull and 252 sailors and Caesar won; with it the Senate won, losing 26 hull and 156 sailors. |

The focused bilingual/card and live fleet checks passed, followed by the complete naval test file. Other naval effects still need exact scenario checks, especially interaction with hostile fleets, pirates and trade routes.

The Naval Crew Training comparison was added on 4 December to `test/idea-active-war.test.js`; its three focused active-war tests pass. It isolates the equipped combat effect after the separately tested paid research/adoption path. A single close battle demonstrates that the policy can matter, not that it guarantees naval victories or that its ancient source measured an 8% gain.
