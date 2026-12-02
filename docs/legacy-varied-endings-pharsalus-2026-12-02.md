# Legacy of Rome: varied endings to the Thessaly scenario — 2 December 2026

This local diagnostic combines four distinct finalized campaigns. Only the first Senate victory came from an actual browser-played Veteran campaign. The later Senate and Caesar states used scripted AI orders from the player seat; Egypt took no orders. They are real simulated campaigns, but the reward totals are not a claim about typical human playtime or win rates.

| Campaign | End | Newly paid Laurel Coins |
| --- | --- | ---: |
| Active Veteran Senate war, 12 months | military victory, then formally ended | 1,044 |
| Standard Senate scripted command, seed 91, 88 months | military victory, then formally ended | 1,155 |
| Standard Caesar scripted command, seed 7321, 41 months | terminal defeat | 455 |
| Standard Egypt without orders, seed 17, 12 months | voluntary ending | 60 |

The founding grant was 150 coins, giving **2,864** in the imported city profile. Calling `recordCampaign` again for each finalized state awarded zero further coins. The profile had four different archive records and survived import and reload in the Legacy city.

The real shop enabled the 1,200-coin State Residence and then the 1,100-coin Thessaly campaign. Buying both left **564** coins, and a reload preserved the purchases and balance. The Palace opened the purchased scenario. Its English atlas named the Thessaly campaign and displayed the 48 BCE opening; switching to Simplified Chinese showed 色萨利战役. Returning to the main campaign, advancing to July 48 BCE, saving, reloading and loading the slot preserved the scenario and the coin balance. The final 390-pixel viewport fit without horizontal overflow. No page exceptions or missing local assets appeared.

The first attempt to automate this route timed out because the test expected a “Return to City” button after a page reload, while the Legacy page correctly reopened on the city view. The script was corrected and the entire route passed. No product bug or gameplay rule change resulted from this test.

This closes one expensive-unlock and mixed-ending path. Longer play is still needed to assess whether the Palace activities, other buildings and repeatable rewards stay interesting after many distinct campaigns. The tool requires the prior local active-victory save at `outputs/senate-active-browser/postwar-unfinalized.json`; it is an opt-in diagnostic, not part of the default test suite.
