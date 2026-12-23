# Veterans before the Curia

After the original allotment ruling and a formally archived Senate or Caesarian victory, one fictional dispute returns. Sharing the land brings a dispute over a well. Awarding the land to the veteran raises a claim to the standing barley. Protecting the farms brings a cohort asking for payment. The order of the original ruling and the victory does not matter.

The next ruling directs the case toward elected witnesses or improper fees. Hear two other petitions or archive a new campaign of at least twelve months to proceed. The first hearing and final appeal each award 70 Laurels once. The decisions alter the city's existing political measures and preserve the campaign ID. A later victory cannot change the source of the final appeal. The Curia shows the winning faction and campaign end date. No campaign bonus or new achievement is attached.

## Archive limits

A player can win the civil war, keep governing and end in defeat. The earlier milestone remains earned. The Arch now retains the distinction when the final result leaves the visible archive. A compact exception list keeps the affected award IDs. The city also keeps the latest defeat ID so a pending emergency decree remains actionable. Older profiles recover evidence still in their archive at import. A defeat already absent from all surviving evidence cannot be inferred from a victory award alone.

## Checks

- Run `node --test legacy/land-docket.test.js` for six combinations of rulings, profile round trips, new victories during a pending appeal, and controlled rollover past 50 and 100 entries.
- Set `SPQR_LEGACY_ACTIVE_SAVE` to an unfinalized Senate victory save. Run `node tools/legacy-land-browser.mjs` to retire it in the engine, import the city through the file picker, hear the barley case, archive a twelve-month Senate campaign, then resolve the appeal in Chinese at 390 pixels. Set `SPQR_PREVIEW_URL` to the hosted origin to repeat on a deployment. Campaign files remain on the test machine.
- The archived 247-month run also passed `node tools/legacy-active-victory-progression-browser-play.mjs`. The existing grain, emergency decree and estate flow passed `node tools/legacy-curia-vote-browser.mjs`.
