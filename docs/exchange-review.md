# Maritime Cultural Exchange and the quarterly review

The policy increases planned cargo by one unit, subject to the four-unit hold limit. A national stability cost of one point becomes due only if a merchant actually departs with more cargo than the same ship could have loaded without the policy. Several qualifying voyages in the same review period cost one point in total per buyer.

The treasury panel now reports this commitment until the next review. Retiring the policy or losing the destination cannot erase the buyer's obligation. The new port owner only pays for its own qualifying departures. Reviews run before shipping, so a March departure counts in June and a December departure counts in March.

## Reproduction and evidence

At commit 01cbbfd7 a January African oil shipment followed by an immediate two-month retirement left Senate stability at 57 in March. The corrected run reached 56, including after a February save and reload, and remained at 56 after the next review. Losing the destination used to cancel the cost too.

- Run `node --test test/exchange-review.test.js` for retirement, transfer, pending budget text, two buyers on one route, and two December records spanning 1 BCE to 1 CE. The latter two use prepared prior records.
- Run `node --test test/development.test.js` for the original departure, full hold and idle merchant checks.
- Set SPQR_EXCHANGE to 1 and run `node tools/hold-browser.mjs` in Chrome with Playwright. A prepared Senate save includes a real shipment and a pending retirement. The browser checks the budget in English at 1440 pixels and Chinese at 390 pixels, advances, saves, reloads and verifies the March result.

Old saves retain the last qualifying shipment on each route. When a different buyer takes over in the same period, new saves also retain the earlier buyer. A prior buyer already overwritten in a legacy save cannot be reconstructed.
