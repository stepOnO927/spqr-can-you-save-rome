# Numidian mounted reconnaissance

[Caesar, Civil Wars 2.25](https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/2B%2A.html) places cavalry sent by Juba in the fighting around Utica. The mounted screen is an optional game interpretation. Neither the scouting assignment nor these numerical odds are claimed as historical measurements.

The general idea has a stronger detection bonus (+12 percentage points versus +8). The Numidian policy instead lowers a present enemy's chance to notice a probe on a plain from 55% to 35%. Both retain the food payment, casualty roll, limited readiness and uncertain estimates. The preview uses the player's own policy and known terrain. It is identical with and without an unseen garrison. Ordinary scouting is unaffected by the new concealment rule.

## Paired probes

Run node --test test/mounted-probe.test.js. The test declares a Numidia–Mauretania war and compares 200 identical seeds per configuration. The comparison controls terrain and resets the probing unit between attempts. Baseline and mounted probes raised 109 and 69 alerts on plains, respectively. Both raised 109 in hills. Both retained casualties and inconclusive reports. A separate paid route checks research, adoption, removal, a save round trip and both languages.

## Cost over three years

Run node tools/numidia-recon-long.mjs. Each Standard Numidian campaign starts with 60 treasury, buys the chosen policy as soon as possible, reloads after 18 months and advances 36 months. No extra income actions or forced wars. Seeds 14 and 2027 yielded the same results.

| Policy | Months active at month end | Months below zero | Closing treasury |
| --- | ---: | ---: | ---: |
| None | 0 | 0 | 96 |
| Field Scout Coordination | 32 | 6 | −6 |
| Numidian Mounted Scouts | 31 | 8 | −8 |

These are passive fiscal controls. They show the pressure of ongoing upkeep on a small starting tax base. They cannot establish the value of avoiding a counterattack in a player-led war. Costs and the ordinary scout bonus are unchanged.
