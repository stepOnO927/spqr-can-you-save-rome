# Returning through a naval blockade — 2 December 2026

## Reproduction and repair

A Senate squadron at sea in the Tyrrhenian zone could order a return to its own port at `t016` while a crewed Caesarian squadron actively blockaded that port in the same zone. On the next naval advance, the returning squadron docked with full hull, the blockade continued, and no naval battle was recorded. Return docking occurred before open-water encounters.

Return docking now checks the actual blockade. A blocked squadron remains offshore and joins the encounter phase. It docks after that phase only if the blockade has ended and the port is still friendly. Cargo and any embarked returning army stay aboard while entry is blocked; food is refunded and the army disembarks only on a completed return. The player receives one bilingual warning while the return order remains blocked. This does not guarantee a battle result or reveal unseen enemy fleet strength.

The fixed seed-83 reproduction records a Caesarian win, Senate hull 100→74, sailors 500→332, an unresolved Senate return order and a dated battle report. Removing the war after a save reload permits docking and a single cargo refund. The pre-fix reproduction recorded no battle and immediate docking.

## Checks

- 183 naval rules pass, including the new blockade, English/Chinese warning, cargo preservation and reload path, existing troop-convoy returns, supply refunds and fleet withdrawals.
- The full 782-test project suite passes.
- Local Chrome routes at 1440 and 390 pixels import the blockaded campaign, advance one month, and display the naval battle report in English and Simplified Chinese. Both routes have zero page errors and zero missing local resources.
- Separate live, saved fleet itineraries reached Arelate, Burdigala and Hispalis using their assigned sea zones. Those river ports intentionally have no army-scale sea crossing on the grand map; the fleet itinerary does not establish whether all vessel classes should be permitted there. Port capacity and historical suitability remain part of the wider naval/geography review.

The public preview still serves an older branch revision until the Vercel daily deployment quota resets. The exact hosted build remains unverified.
