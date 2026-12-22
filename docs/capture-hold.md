# Holding a new position

The AI could cancel a capture-month hold by choosing the same unit as a supporting army, regardless of which formation acted first. The same eligibility check now covers the unit's own orders, relief of a strategic garrison and support for an assault. The check expires the next month. It gives no immediate preparation bonus.

The regression varies unit size, siege versus field battle, and observation month after a save round trip. With SPQR_CAPTURE=1, tools/hold-browser.mjs loads a Senate campaign with one month of siege left at t005. VIII takes the site and stays while XIII marches alone. After a save and reload VIII can march the next month. English desktop and Chinese phone layouts passed. The default browser route also checks a retreat and the scouting warning.

## Five-year trials

tools/italian-rally.mjs now records the first formal result and whether the sides are still at war. War months count end-of-turn observations, so a conclusion on turn 10 can yield nine war months. All runs use Parthia as the observer and reload annually.

| Seed | Final rules | Caesar debt months | Experimental regroup | Regroup plus recruitment limit |
| --- | --- | ---: | ---: | ---: |
| 29 | War ongoing, Caesar entered Rome on turn 25 | 0 | 15 | 30 |
| 503 | Senate military victory on turn 10 | 1 | 32 | 21 |
| 2027 | Senate military victory on turn 10 | 1 | 20 | 20 |
| 211 | Senate military victory on turn 10 | 1 | 3 | 20 |
| 101 | Senate settlement on turn 23 | 0 | 0 | 0 |
| 8191 | Senate settlement on turn 23 | 0 | 0 | 0 |

The last two columns also count months in debt. The first experiment held supplied surviving defenders for the loss month after at least 40% losses against a higher lower-bound estimate. The second also required six months of deficit coverage for discretionary replacements when at least 6,000 troops remained. Both experiments were discarded. The second eliminated the only observed entry into Rome. The shipped fix retains the baseline results in these six trials. They do not establish overall balance.
