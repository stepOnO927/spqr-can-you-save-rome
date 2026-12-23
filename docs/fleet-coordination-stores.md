# Fleet Coordination at sea

The Senate's military idea reduces monthly consumption from eight stores to five. Offshore settlement, transport pickup planning, reserve evacuation, commercial dispatch and the screen warning now use the same monthly rate. The staging estimate covers travel to the departure harbor only. Trade still depends on a viable contract and free merchant capacity.

## Reproduction

Run `node --test test/idea-active-war.test.js test/reserve-harbor.test.js`.

- Senate seed 101 pays 25 for research, waits four months, pays 13 for adoption and waits two more. Reload, restore a merchant at Utica and compare with a copy with the policy slot cleared. On the three-month run to Alexandria the dispatch rule requires a month in reserve and at least 25 stores. Without the policy 31 fails and 32 sails. With the policy 24 fails and 25 sails. The accepted trips reload after one month and arrive with eight and ten stores respectively.
- In the isolated seed 2027 evacuation a coordinated reserve with 70 stores can afford a four-step detour including its docking turn and retain 40 stores. With 69 it chooses the exposed near port. Without the policy even 70 is insufficient for the detour.

Run `node tools/merchant-stage-browser-smoke.mjs` and repeat with `--coordinated`. Both runs start with 27 stores. The first checks the five-store shortfall and retries with restocked vessels. The second uses development from a paid research run in the same opening trade fixture. Both check English and Chinese, save in transit, reload and verify Senate shipping actually departs. The fixture suppresses war, piracy and competing shipments to isolate commercial orders. It does not measure spontaneous AI trade frequency.
