# Naval intelligence on the order screen

Route warnings now use the same dated contact groups as the naval AI. The previous warning selected the newest single report even when several hostile formations had been seen together. The player now sees all route groups, newest first. Each group combines distinct reports from one zone and month. Its confidence is the lowest reported confidence in the group. Reports from other months remain separate. No hidden fleet position or ship count contributes to the estimate.

An unknown or invalid band makes that group total unknown. For older reports without a warship breakdown the AI can still use total hulls as a conservative upper bound. The player sees unknown warship strength. Screening warnings cover the troop convoy's remaining path as well as the rendezvous. A raider already on the route uses its present zone, matching the actual order.

Orders issued now move after the calendar advances. New pursuit requires a sighting from this month or last month. A two-month-old sighting remains visible and is valid during the current movement phase, but expires before a new order can move. Long pursuits warn when a fresh observation will be necessary. Existing orders can redirect on new information.

- `node --test test/naval-route-intel.test.js` checks aggregation, incomplete reports, changing hidden fleets, the BCE/CE boundary and a save with two divergent follow-up sightings.
- `node tools/naval-route-intel-browser.mjs` loads an atlas save with dated contacts in a Standard Senate game, tests pursuit selection and checks the intelligence tab on desktop and mobile. Set `SPQR_PREVIEW_URL` to test a deployment.
- `node tools/naval-battle-browser-smoke.mjs` checks the existing bilingual naval orders and reports.
