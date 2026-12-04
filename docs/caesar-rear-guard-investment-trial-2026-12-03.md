# Caesar's Narbo rear guard and investment trade-off

These Standard-difficulty automated player routes use actual monthly combat and economy rules. Orders use the public political map, own forces and resources, and dated intelligence; the after-battle audit can inspect full combat factors. This is a scripted policy study, not a human win-rate estimate. Every route reloaded a save during play and kept achievements hidden until the campaign ended.

At seed 91, the matched base policy scouts before attacks, manages taxes, retreats weak armies when a visible safe route exists, uses safer route selection, shelters the coastal fleet, and attempts a Roma garrison. Only the listed policy change differs:

| Policy difference | Narbo | Final result | End resources |
| --- | --- | --- | --- |
| No dedicated guard | Fell April 49 BCE | Senate military victory, July 45 BCE; no Caesar territory | −100 treasury, −100 food, no field army |
| VIII holds owned Narbo | Held until May 45 BCE | Senate military victory, November 45 BCE; 9 Caesar territories | −96 treasury, −77 food, 1,384 field troops |
| Guard plus paid replacement at 12,000 field troops | Held through end | Senate military victory, February 47 BCE; 22 territories | 48 treasury, −2 food, 1,547 field troops |
| Guard plus food-first research and irrigation | Held through end | Senate military victory, July 45 BCE; 18 territories | −100 treasury, 127 food, 1,873 field troops |
| Guard plus cash-first Workshops and later irrigation | Held through end | Senate military victory, December 46 BCE; 18 territories | −56 treasury, −8 food, 1,931 field troops |

The plain guard kept Narbo from falling at the opening and left the July 48 BCE Caesar court with 30 territories, Roma, 109 treasury, 22 food and 11,845 field troops. It still lost Roma in December 48 BCE. By July 47 BCE its food had fallen below zero; by January 45 BCE treasury was negative and stability was 2. The guard bought time in this seed but did not solve the campaign economy or retain the Italian victory.

The paid replacement route had 13,221 field troops in July 49 BCE, compared with 10,221 for the guarded base route, but only 28 food instead of 42 and 47 treasury instead of 77. It ended earlier. Food-first research built three actual irrigation works and raised food to 127 at its July 45 BCE defeat; treasury had reached −100 and stability zero. Cash-first research built three actual Workshops and two irrigations, but did not avert debt, food loss or field collapse. These are observed compound campaign trajectories, not isolated building return estimates.

At seed 7321, the same guarded and unguarded base policies both lost every territory: the guard ended June 46 BCE and the control July 46 BCE. Narbo defense therefore did not consistently improve the result across the two tested seeds. No balance number was changed. A next comparison needs a genuinely responsive two-front command policy that uses the new territory tax/harvest inspection to protect productive corridors, plus more seeds and actual interface play before making difficulty or economy changes.

The `SPQR_ADAPTIVE_REAR_GUARD=1` option in `tools/caesar-adaptive-play.mjs` holds VIII at owned Narbo. The other toggles in this study are `SPQR_ADAPTIVE_FISCAL=1`, `SPQR_ADAPTIVE_RETREAT=1`, `SPQR_ADAPTIVE_GARRISON=1`, `SPQR_ADAPTIVE_ROUTE_SAFETY=1`, and `SPQR_ADAPTIVE_FLEET_SHELTER=1`. The recruitment route additionally uses `SPQR_ADAPTIVE_RECRUIT_THRESHOLD=12000`; the building routes use `SPQR_ADAPTIVE_INVEST=1`, with `SPQR_ADAPTIVE_PRIORITY=cash` only for the Workshop-first case.
