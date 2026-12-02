# Senate naval command trial — 2 December 2026

Two Standard Senate campaigns ran for 72 months each with actual monthly `tick`, deterministic seeds 91 and 8191, naval orders chosen from public state and a save reload every six months. The command policy sent reconnaissance, pursued dated sightings, tried blockades, returned low-supply or damaged fleets, bought timber when reserves ran short, and built a replacement port and shipyard in Epirus after losing the original yard at Brundisium. It did not issue land orders and is **not** a human win-rate sample.

| Seed | Naval actions that succeeded | Naval incidents recorded | Late fleet and economy |
| --- | --- | --- | --- |
| 91 | 5 recon, 4 pursuit, 7 return, 1 blockade, 1 patrol, 2 light-ship builds, 3 timber purchases, 1 port and 1 shipyard | 5 naval battles, 2 pirate clashes, 1 pirate raid, 3 storms | New Epirus yard completed after Brundisium was lost. Hull recovered from 48 at month 48 to 96 at month 72; treasury 988¤. |
| 8191 | 6 recon, 2 pursuit, 7 return, 2 blockades, 2 light-ship builds, 2 timber purchases, 1 port and 1 shipyard | 6 naval battles, 2 pirate clashes, 2 storms | Epirus yard construction started at month 72, so its repair effect is not yet observed. Hull 65; treasury 1,015¤. |

All observed fleet ship counts remained nonnegative integers, hull and supply remained finite, naval report IDs stayed unique, and six-month save reloads completed. The first route-policy trial repeatedly sent a damaged squadron to the nearest friendly harbor without a shipyard, then could not repair there. A revised policy explicitly sought a yard; after Brundisium fell, it bought scarce timber and commissioned port works in Epirus. This is a command-policy correction, not a simulation bug. A player who ignores dockside repair capacity can strand a damaged fleet for years.

The trial covers naval order continuity, repair, piracy and reports in two long campaigns. It does not establish balanced naval difficulty, historical fleet composition, player-facing pacing, or late political events. The public hosted build still needs the current independent branch deployed and tested after the daily deployment limit resets.
