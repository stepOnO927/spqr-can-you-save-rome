# Naval battle reports after a fleet leaves service — 13 December 2026

Phase XVIII asks that a player can understand a genuine naval outcome and keep the report across a saved campaign. I found that the naval report page decided whether a battle belonged to the player by searching the **current** fleet roster. A squadron merged into another fleet disappears from that roster, although its battle record still contains a dated, immutable snapshot. The same problem occurs after an extinct faction's fleets are retired. The page hid the report entirely; if another report field happened to make it visible, friendly losses and prebattle details could be shown as zero or blank.

The page now identifies battle participants by the owner stored in each battle snapshot. Older reports without a snapshot still use a surviving active fleet as a fallback. It never uses a current enemy fleet to infer ownership where a snapshot says otherwise. No combat calculation or save format changed.

Verification:

- A real naval battle followed by removal of a lost squadron and a save upgrade retained its report, friendly casualties, sunk ship class and prebattle condition in English and Chinese. A nonparticipant faction could not see the report.
- A second genuine battle followed by a legal in-game fleet merger retained the veteran squadron's name and battle report after the donor fleet was removed.
- The browser report route loaded the retired-fleet snapshot in English and Chinese without page errors.
- All 902 project rules, including 193 naval rules, passed after both focused cases were added. The naval browser smoke passed.

This repair covers report ownership and retention. It does not establish that all naval encounters are common in ordinary AI campaigns or that long naval wars are balanced; the wider Phase XVIII and historical-art audits remain open.
