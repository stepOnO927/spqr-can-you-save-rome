# Maritime Cultural Exchange: cargo, cost and route audit

Date: 5 December 2026. Branch: `phase-xiv-independent`.

## Observed imbalance

Two Standard Senate campaigns used the same opening seed and no player orders. Both equipped Maritime Administration and Commercial Treaties. One also equipped Maritime Cultural Exchange. At the opening, the extra policy raised planned loading from three to four on four of twelve unpaused inbound routes. After 15 months, both courts held 65 territories. The policy court held 351¤ versus 348¤, but stability had fallen to 42 versus 57. Its old −1 stability **each month** was disproportionate to the observed gain; no claim is made that a particular trade route was guaranteed to deliver.

## Change

The card and budget now use one national stability per quarter **only if** the equipped policy still raises planned loading on at least one unpaused route into an owned port. The penalty stops if all such routes are capped at four per vessel or paused. All four +1 cargo idea cards now show the number of currently useful routes in English and Chinese. A paused route sharing a destination with an active route is no longer counted as active in this preview. Planned capacity remains distinct from delivered cargo and the printed caveat names stock, demand, merchant vessels, war and sea risk. Existing saves retain their idea ID and slots; no new persisted field is needed.

The same 15-month pair after the change ended at 351¤ and 52 stability versus 348¤ and 57 stability, with the same 65 territories and the same planned capacities. This is a bounded cost reduction, not a proof that the policy is competitive across all campaigns.

## Verification

The focused rule test equips three stacked cargo policies, checks a March quarter after save reload, then saturates the vessel capacity and pauses the route. It checks that later quarters charge no exchange stability and that both language cards show the route count. The complete Node suite passed **820/820**. The full grand-campaign browser flow passed. A separate real Chrome route uploaded a save with the policy equipped, opened the card at **1440 px and 390 px**, switched between English and Chinese, and found no page errors, missing assets or horizontal overflow. The Chinese phone capture is in the ignored `outputs/maritime-exchange-browser/390-zh.png`. Future work: evaluate actual delivered cargo value in long war and AI adoption choices, especially when ships are absent or held in reserve.
