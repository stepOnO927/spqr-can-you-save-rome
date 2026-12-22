# Troop escort

Issue a sea march first. In Fleets, choose a separate warship squadron, Escort troop convoy, and the friendly embarked army. The target list includes returning survivors. Escort trade continues to cover merchant routes.

The order remembers both the convoy and the embarked army. It plots a sea route to the convoy's next expected zone at each naval phase. A light squadron stops at the rendezvous. A distant squadron cannot protect the crossing until it catches up. Crewing, hull and supplies matter. A screen needs at least 20 stores during combat. The order panel warns when the next monthly draw could take it below that threshold.

At contact, fit escorts and transports fight in one coordinated encounter. Existing hull, maneuver, damage, withdrawal and transport disruption rules still apply. The battle report names the friendly squadron's protected convoy. Disembarkation and cancellation release the screen. A released squadron offshore still needs orders. The AI can assign an available warship within reach based on a hostile report on the route aged at most two months. Its own blockaded port and fiscal needs take precedence.

## Evidence

- node --test test/troop-escort.test.js checks the paid opening, an intercepted save after reload, exclusions, release on landing and cancellation, distant escorts, AI report age and a two-zone crossing via Sicily.
- node tools/troop-escort-browser.mjs uses the English desktop and Chinese mobile fleet panels to select a troop convoy, issue orders, save, load, advance and inspect the coordinated report.
- node tools/adriatic-escort-trials.mjs uses 48 paired naval-phase seeds on a single opening. The Senate lays up the Adriatic fleet, builds a light ship, pays to mobilize, recruits a levy and orders it to Epirus. The test takes Caesar's squadron out of reserve to force an interception. Both halves paid for the extra light ship. The only player order varied is sending that ship to escort.

| Extra light ship | Contacts | Convoy hull points lost | Escort hull points lost | Army casualties | Won | Forced returns |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Remains in port | 48 | 1824 | 0 | 15168 | 0 | 48 |
| Escorts | 48 | 1433 | 235 | 11782 | 5 | 43 |

These are sums across isolated contacts. The convoy already had two triremes. The trials measure an additional squadron against one particular opponent. They do not establish Mediterranean-wide win rates or successful landings.
