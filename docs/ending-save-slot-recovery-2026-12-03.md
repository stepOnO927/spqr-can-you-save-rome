# Loading an earlier save after campaign finalization

The full browser route exposed a recovery trap. When a finalized campaign was the latest automatic recovery copy, reopening the atlas displayed its full-screen results. That overlay blocked the ordinary Load button, so a player could not reach an earlier manual save from the results screen.

The results screen now offers the three manual save slots and a direct **Load saved campaign** action in English and Simplified Chinese. An empty slot reports its error inside the results screen. A successful load restores the chosen campaign and removes the results overlay through the existing save loader. The existing one-time Legacy reward check is still used when a finalized campaign is imported; loading an unfinished save does not award its unrevealed achievements.

The actual-interface grand browser route now tests an empty slot, then loads an unfinished Egyptian campaign from slot 1 after finalizing another one. It confirms the results overlay closes, the unfinished objectives return, and repeated finalization does not increase Laurel Coins a second time. The whole grand browser route passed, along with the merchant voyage route and all 808 rule tests. This does not measure longer Legacy reward pacing.

Test: `node tools/grand-browser-smoke.mjs`.
