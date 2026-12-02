# Two paid ideas in an active Caesar war

The actual atlas interface played three Caesar Standard routes from the same saved January 49 BCE opening and future test seed 7321. Each script took Roma with XIII, held Emporiae with VIII, funded three rear workshops and three irrigation sites when available, alternated short high-tax periods, laid up fleets and used available emergency funding. The two idea routes researched and adopted **Legion Field Training** or **Tax Farming** through the UI. All were player-directed policies; they are not human win rates. Their action timing and random draws diverged after the research choices, so differences are descriptive rather than clean causal estimates.

| State after 36 months | No idea | Legion Field Training | Tax Farming |
| --- | ---: | ---: | ---: |
| Caesar territories | 22 | 20 | 23 |
| Treasury | −100 | −100 | +32 |
| Food | +11 | −9 | +99 |
| Stability | 14 | 0 | 40 |
| Roma controller | Caesar | Senate | Senate |
| Battles recorded | 6 | 10 | 9 |
| Surviving player field armies | 2 | 1 | 1 |

Tax Farming appeared in the saved active slot by January 48 BCE and the campaign budget showed its stated **+3 treasury/month** ceiling through January 46 BCE. Caesar still lost Roma and one field army. Legion Field Training also appeared in the active slot by January 48 BCE; the campaign was bankrupt, unstable and food-short by the end, and it too lost Roma. A controlled civil-war scenario using the same initial state and random roll confirms the training idea multiplies actual attacker power by about **1.06**, reduces or preserves friendly casualties in that encounter, and raises the next levy’s starting morale by six. The browser run proves research and adoption occurred in an active war; the focused scenario isolates the mechanical effect. Neither proves the idea should win the war.

The first combined research run exposed a **test-driver** error: it searched for a material invention while the development panel remained on the idea branch. The driver now selects the material branch explicitly and queues craft research, then the idea, then water research. Both full 36-month UI routes passed English/Chinese switching, mobile ending layout, save/reload, notifications and one-time Legacy import with no page or asset errors. Results are under ignored `outputs/caesar-active-*-fleet-recovery-seed7321-west-*36/summary.json`; the original no-idea route is `outputs/caesar-active-browser-fleet-recovery-seed7321-west-defense/summary.json`.
