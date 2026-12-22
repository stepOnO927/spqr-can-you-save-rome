# Field forces after peace

At month 22 of seed 2027 the Senate still had two levies of 3,000 in Italy. At month 23 its holdings around Arretium, Perusia and Spoletium lacked a land connection to a supply source. Both units had 18% supply. The 6% monthly losses persisted despite abundant national food. At month 120 only eight men remained. The Senate had no field army by month 144 and no ordinary recruitment trigger while at peace.

The AI now uses the same release order as the player for a stranded, idle, non-garrison unit on friendly soil in peacetime. Only one release per court in three months is allowed. Up to 3,000 can retire while leaving 1,500 in place. Three quarters of those released return to manpower, rounded down. The troops left behind still need supplies. No army crosses neutral territory or receives free grain. A stocked local granary can prevent isolation.

Each December a peaceful court below the existing force guideline (220 men per territory, minimum 6,000 and maximum 12,000) may raise one 3,000-man levy. The guideline is a trigger, not a hard cap. It needs an unguarded theater with a loyal urban site or port and at least 80% operational supply. Cash, manpower, food and stability must reach 300, 6,000, 60 and 45 respectively, with projected monthly surpluses of six cash and four food. This uses the normal recruitment order and its costs. The thresholds are gameplay choices.

## Matched runs

Set SPQR_MONTHS=240 and run `node tools/construction-gap.mjs --before-guard` for 079aa2a3 and `node tools/construction-gap.mjs` for the new rules. Parthia takes no orders. Saves are upgraded every 24 months. Each column shows control → revised at month 240.

| Seed | Senate men | Senate cash | Caesar cash | Senate territories | Months Senate at war |
| --- | --- | --- | --- | --- | --- |
| 101 | 3,104 → 10,673 | 4,385 → 2,061 | 155 → 170 | 58 → 61 | 22 → 72 |
| 503 | 4,629 → 12,198 | 4,344 → 2,602 | 139 → 104 | 60 → 63 | 22 → 144 |
| 2027 | 0 → 12,000 | 5,092 → 3,245 | 110 → 110 | 59 → 59 | 22 → 22 |

In 101 and 503 the Senate also fought the idle Parthian player from months 191 and 119 respectively. The cash differences include the effects of those wars. In 2027 the revised Senate held 12,000 troops by month 120. All three still have much larger Senate cash reserves. These comparisons do not measure how an actively defended Parthia would fare.

Run `node --test test/peace-guard.test.mjs` for resource checks, isolation, stocked granaries and save migration. In `node tools/workshop-browser.mjs`, an English desktop and a Chinese mobile campaign each import an undefended Senate in November, muster at Emporiae in December and retain the same 3,000 men after loading into January. The player check starts with 3,001 men, displays 1,501 retiring, 1,500 remaining and 1,125 returning to manpower, then verifies the saved balances.
