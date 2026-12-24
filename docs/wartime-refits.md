# Wartime fleet refits

A remote declaration of war could activate an idle reserve with no reachable task. Before paying six treasury and two food for two months of preparation, the AI now checks transport staging, provisioning, escort, reported commercial activity, pirates and nearby hostile ports. It considers the strength of the active squadron and uses reported naval risks. Nearby hostile sightings and a blockade of its port retain priority. On completion it chooses again, so a peace agreement can prevent the sortie.

Below 75 treasury or at projected net income of three or less, an optional refit needs at least 41 treasury after upkeep and a nonnegative active forecast. This leaves 35 after the fee. Optional refits wait for other preparations to finish. A refit also waits if the forecast would immediately trigger retirement under the heavy-deficit rule. Forecasts can change during preparation.

## Results

[Paired observations](wartime-refits.csv) compare 45abaf8a with this change. Reproduce using node tools/natural-naval-contact-cohort.mjs --months=120 --seed=503 and substitute each seed. Use 240 for the last row. Active columns count combat fleet-months. Cash is the terminal treasury and includes land and trade decisions.

All 15 primary runs retained the same duration, observer result and Roman settlement (eight Senate, six Caesar, one open). They had six battles across four starts. Two observers lost early. Senate active fleet-months fell by 65, 34 and 53 in 49049, 83 and 9191. In 7321 the Senate ended with 189 less treasury and two more territories. The separate 240-month run of 29 retained the December 37 BCE Senate settlement, with two naval battles instead of three. These observations cannot isolate downstream differences in income or combat.

All six early Caesarian victories still had no active Caesarian combat fleet. For example, the opening reserve in 503 saves eight per month. The first two month-end forecasts would fall from -5 and -2 to -13 and -10 if activated. Preserving funds for land operations can therefore outweigh coastal reconnaissance. These runs do not demonstrate increased Caesarian participation.

Run node --test test/peacetime-fleet.test.js test/relay-staging.test.js test/coastal-extraction.test.js for cost, crew, truce, relay and rescue cases. Run node tools/naval-route-intel-browser.mjs --no-images for desktop English and mobile-sized Chinese route checks and controlled campaign imports with a reload during refit. The controlled reserve cases use a reduced army and squadron to isolate the mission decision.
