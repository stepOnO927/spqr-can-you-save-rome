# Egyptian paid civic route and rites disclosure — 13 December 2026

Three Standard Egyptian player routes used seeds 101, 503 and 2027 for 240 continuous months each. The player paid for Craft Workshops research, built two workshops, researched and adopted Egyptian Multiscript Decrees and Egyptian Temple Revenue Guarantees, then changed to Civic Patronage. Eight actual payments were made in each route; the same-seed comparator used no player orders. Both states went through save upgrade every 24 months. All three paid routes retained their two buildings, two equipped ideas, religious policy and campaign identity without malformed resources. These were engine-directed player decisions, not 240 manual browser clicks; the route issued no military orders.

| Seed | Paid route treasury at month 240 | No-order treasury | Paid route legitimacy | Paid route monthly projected net |
| --- | ---: | ---: | ---: | ---: |
| 101 | 6¤ | 1,036¤ | 100 | 0¤ |
| 503 | 43¤ | 1,066¤ | 100 | 0¤ |
| 2027 | 14¤ | 1,038¤ | 100 | 0¤ |

The no-order route retained 60 legitimacy and a 4¤ projected monthly surplus. At month 120 in seed 101, the paid route's three Egyptian territories averaged 100 civic satisfaction and 80 priesthood influence versus 77 and 40 in the no-order route. This demonstrates a large fiscal tradeoff with real civic benefits. It does not isolate how much of the benefit came from each idea, workshop or patronage policy; it does not assess wartime usefulness or human pacing.

The actual Provincial Rites panel had disclosed only “18¤ / 3m” beside each policy. `setReligiousPolicy` also removes 2 stability immediately, and Civic Patronage costs 1¤ per month while treasury is positive. The panel now states the transition cost and delay, the monthly charge and legitimacy cap, quarterly civic-satisfaction effects, monthly priesthood changes, and the conditional border-alliance credit for each choice in English and Simplified Chinese. This uses only public rules and the player's own count of outside-tradition territories.

Verification: `node tools/egypt-paid-civic-long-play.mjs` with `SPQR_EGYPT_CIVIC_MONTHS` set to `240` (three seeds), 155 development rules, `node tools/religion-policy-terms-browser-smoke.mjs`, and `node tools/grand-browser-smoke.mjs`. The focused browser route started Egypt from the actual entry screen, confirmed an 18¤ and 2-stability payment plus a three-month transition, checked both language panels at desktop/390-pixel phone width, reloaded the saved transition, and reported no page exceptions or missing assets. The phone view was visually inspected. The rest of the historical, map and longer active-war acceptance work remains open.
