# Overview atlas render readiness — 4 December 2026

The first cold Italian screenshot at zoom 5.7 looked flatter and grayer than a later screenshot at the identical camera and settings. Raising the idealized land-cover opacity did not explain the difference: a fresh baseline rendered with the same colors once the overview images had arrived. No new palette was accepted from that trial.

The long-jump loading curtain previously waited for vector land/ocean masks, terrain and hydrography, but omitted the eight overview relief images and their matching land/sea images. A delayed relief image could therefore arrive after the curtain cleared and change the visible map. The readiness check now includes overview image sources whose coordinates intersect the current viewport and waits briefly after their source events. The ten-second fallback remains so a failed source does not trap the player behind the curtain.

The cartography review harness also had an asynchronous `waitForFunction` predicate that could report readiness before the map had settled. It now imports the map once and uses a synchronous predicate. The charting test schedules its camera jump so the transient curtain can be observed reliably. An eight-second artificial delay of the overview relief images kept the curtain visible while they were missing; after it cleared, all relief sources were loaded and the Italian image showed its finished terrain. Ordinary English desktop, shorter desktop and Chinese 390-pixel charting checks passed. The full 814-rule suite, 121-site offline atlas and grand-campaign browser route passed.

This fixes a loading transition and the visual test's false readiness. The final palette, close-view sharpness, historical geography and broader visual acceptance still require work.
