# Campaign-era date and intelligence freshness repair — 6 December 2026

## Fault

The simulation advances directly from 1 BCE to 1 CE. Several dynamic UI records nevertheless appended `BCE` regardless of their saved year, including army sightings, court and character intelligence, naval reports, diplomatic letters and building inscriptions. A few character and security panels also computed report age by subtracting signed year numbers, making a report across the era boundary appear twelve months older than it was. The detailed atlas's Chinese date helper said `公元后1年`.

## Repair

`campaign-calendar.js` now provides one zero-free month index, a report-age difference, a dated-report label and a year label. The main campaign, detailed atlas, naval and character panels use it for saved event dates. Historical source text about the fixed 49 BCE setting remains unchanged. A building panel error found during verification was also repaired: the inscription renderer now initializes the language flag before formatting an inscription.

## Evidence

- A direct calendar test checks December 1 BCE to January 1 CE as one month, two BCE/CE labels, Chinese year wording and rejection of year zero.
- A real Chrome render of a saved-style January 1 CE harbor report, map title and building inscription shows `1/1 CE` in English and `公元1年1月` in Chinese.
- The complete rule suite passes **890/890**. The full campaign browser smoke route passes with no page error.

The browser route uses a synthetic 1 CE state for the date edge case; it does not represent a naturally played 50-year human campaign. Broader long-war balance, card art and whole-basin map acceptance remain open.
