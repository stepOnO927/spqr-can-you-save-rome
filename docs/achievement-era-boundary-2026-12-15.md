# Achievement era-boundary repair — 15 December 2026

The campaign calendar advances from December 1 BCE directly to January 1 CE. Achievement evaluation previously subtracted the signed year numbers and counted that transition as 13 months. A one-month campaign could therefore earn the twelve-month survival milestone. The final Chronicle and earned-achievement dates also hardcoded BCE, even for CE records. The Chinese scout-return observation used a different CE label than the rest of the game.

Achievement duration, the ending Chronicle, revealed-achievement dates, and scout-return text now use the existing canonical campaign calendar. The fix does not change combat, the achievement conditions, or the save format. It keeps earned evidence and reward claims in the campaign and Legacy profile as before.

A follow-up Archive audit found that the Chinese completed-campaign record still said `公元后1年` for 1 CE, even though the Museum and ending were correct. Its campaign, battle, and Chronicle dates now share the canonical formatter. Invalid year zero and partial records render a neutral fallback instead of a fabricated date.

A later full-suite regression found that the Archive change also altered its established English date order. The English archive keeps `48 BCE · month 3` and `1 CE · month 1`; Chinese continues to use the corrected `公元1年1月`. The existing archive chronology checks now pass alongside the CE check.

The corrected English and Chinese Archive route also passed against the public preview after its deployment; the Legacy Museum still retained earned achievements after reload without duplicating Laurel Coins.

Verification:

- A focused rule test crosses the exact 1 BCE / 1 CE month boundary. It checks the one-month duration, no premature twelve-month award, private unfinished milestones, dated scout evidence, both ending languages, a save upgrade, and one-time Laurel Coin claims.
- The browser era-date route renders the actual ending in both languages and verifies the same boundary and privacy behavior alongside map, inscription, and naval date labels.
- The actual-interface objective and Museum browser route checks that unfinished milestones remain hidden, the ending reveals distinct names in both languages, and a reload does not duplicate coins.
- The Archive's CE date is checked in the focused rule test and in the actual Legacy browser route after loading a CE record, in both languages.

This is a synthetic boundary test, not a claim that a human played a 50-year campaign into the Common Era. Longer natural campaigns and the remaining art, geography, naval, and balance work stay open.
