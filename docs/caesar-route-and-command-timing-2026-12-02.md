# Caesar route and command timing probe — 2 December 2026

These are automated Standard-difficulty campaigns, not human win rates. The Caesar player harness issues legal orders from the public political map, own army and treasury data, and dated reconnaissance reports. The optional `SPQR_ADAPTIVE_ROUTE_SAFETY=1` policy permits a same-distance approach through a port and penalizes a recently visited or lost territory. It does not inspect hidden enemy units. The previous shortest-path policy is still the default.

The route option addressed a concrete opening trap in seed 7321. Legio XIII had taken Ariminum, but the shortest route then sent it toward Arretium, where it lost and retreated. Under the optional policy, the legions instead tried the Ancona–Perusia approach; XIII later helped take Roma. This is a better local decision in that sample, but the campaign still ended after about 44 months with 13 territories, −100 treasury, 63 food and 245 field soldiers. The game did not grant extra resources or alter battle results.

| Future seed | Early offensive option | End | Territories | Treasury | Food | Field soldiers |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 7321 | on | defeat, −46/9 | 13 | −100 | 63 | 245 |
| 91 | on | defeat, −48/5 | 15 | −26 | 19 | 2,647 |
| 8191 | on | defeat, −48/9 | 13 | −56 | 28 | 0 |
| 91 | off | defeat, −45/3 | 0 | −100 | −55 | 0 |
| 8191 | off | defeat, −47/11 | 7 | −100 | −39 | 633 |

The two cautious routes survived longer but exhausted the rear; one briefly held Roma. These results expose strategic policy sensitivity, not a robust advantage for a particular route or attack tempo. Combat and AI choices consume random numbers, so these rows are not paired causal estimates even with the same opening seed.

I also compared the timing of an ordinary `aiTurn` decision. If `aiTurn(s, 'caesar')` is called on a Caesar-player state immediately **before** each `tick`, seed 7321 ends in a Senate victory around month 41. Caesar starts two marches in January 49 BCE and reaches Ariminum in February. In the normal AI-versus-AI sequence, `tick` first advances the month and economy, then calls Caesar's AI; the same opening marches are ordered at the end of February and take effect in March. In a state constructed with Caesar as the initial player but assigned an inactive Egypt player for each normal AI tick, the month-6/12/24/48/120 snapshots matched a game constructed with Egypt as the initial player exactly. Both had 44 Caesarian territories, Roma, and a balanced treasury budget by month 24. This identifies order timing and the subsequently divergent campaign path as sufficient to explain this comparison. It does not establish that the player's military/economic rules are generally identical to the AI's, or that a human could reproduce the AI outcome.

Next: measure several paired campaigns at the same action phase, then use actual-interface play to choose and defend supply corridors and evaluate paid replacements. Keep the original political map and intelligence limits in the decision loop. Do not change starting reserves or difficulty from these few scripted defeats.
