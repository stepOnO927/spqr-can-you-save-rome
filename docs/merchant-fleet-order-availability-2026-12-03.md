# Merchant fleet command availability

The untouched Senate opening includes two pure merchant flotillas. The fleet panel previously selected **Patrol** for every fleet, although the naval rule rejects patrol, escort, blockade and raid when no operational warships are aboard. A player clicking the default order on a merchant fleet received a failure rather than a useful action.

The fleet panel now omits those four warship-only orders from pure merchant fleets and starts their selector at **Stage merchants for trade**. A fleet with warships still starts at Patrol. The actual order rule remains authoritative for crew, hull, supply, war, route and port checks; the UI only filters permanent vessel-composition impossibilities. Reconnaissance, supply, interception, return and other commands permitted by the rule remain visible to merchant fleets.

The actual-interface merchant route selected the commercial order, sailed toward the Aegean contract, reloaded the saved campaign, reached a real merchant voyage, and checked English and Simplified Chinese fleet labels. It reported no page errors or missing assets. The full rule suite passed separately. This is an interface correction, not evidence that merchant trade or multi-theater naval balance is complete.

Test: `node tools/merchant-stage-browser-smoke.mjs`.
