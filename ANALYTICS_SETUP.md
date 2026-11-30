# Anonymous SPQR gameplay analytics

## Current state

- Cloudflare Web Analytics remains the existing page traffic counter. Its visits cannot reveal who played, and its historical visits cannot be converted into gameplay sessions.
- The production GA4 web stream is configured with Measurement ID `G-3VDCWZRJCL`. It loads only after a visitor opts in. The staging stream has no Measurement ID, so staging does not send GA4 events.
- The optional session receiver is implemented in `analytics-worker/worker.js`, with the D1 schema in `analytics-worker/schema.sql`. The D1 database and schema were prepared in Cloudflare, but the Worker is **not deployed**, its account `workers.dev` address and admin secret are not active, and `analytics-settings.js` has an empty `sessionEndpoint`. The private per-session dashboard therefore has **no live data or accessible URL yet**.
- GitHub Actions tests the receiver in a temporary Cloudflare Worker runtime and D1 database on a cloud VM. Passing these tests does not mean the service has been deployed.

## What is measured

With consent, the tracker records page lifetime, visible and focused foreground time, and active gameplay time separately. Active time stops when the game is paused, the tab is hidden or unfocused, or the visitor has been idle for 60 seconds. It uses a monotonic browser clock. A fresh random anonymous session ID is generated per page load; it is not an identity. A reload starts a new session.

The tracker allows fixed event names: `page_view`, `game_loaded`, `game_start`, `campaign_selected`, `country_selected`, `difficulty_selected`, `tutorial_started`, `tutorial_completed`, `tutorial_skipped`, `turn_advanced`, `army_order_issued`, `battle_completed`, `diplomatic_action`, `official_appointed`, `trade_completed`, `game_saved`, `campaign_victory`, and `campaign_defeat`. GA4 also receives `game_session_summary` on page exit when possible. Only release channel/version and short fixed game context fields are sent; names, save contents, letters, IP addresses, precise locations, and browser fingerprints are excluded.

The production GA4 tag disables automatic page views; the tracker sends one explicit page view after consent. Enhanced measurement is disabled in the production GA4 web stream to avoid duplicate history-based page views. Cloudflare Web Analytics is separate and unchanged. Poki, localhost, and known automated browser tests suppress this new telemetry. The GitHub Actions game server also removes the existing Cloudflare beacon so those tests do not inflate public visits.

Consent is off by default and can be changed in the game. Global Privacy Control and Do Not Track suppress the new tracker. Gameplay continues if storage or analytics is unavailable.

## Reading GA4

In the SPQR Production Web property, use **Reports → Realtime** to check recent event names such as `game_start` and `turn_advanced`. Use the **Events** report for event counts and the **Engagement overview** for average engagement time, average engagement time per session, and engaged sessions. GA4 engagement time measures its own focused-page behavior; it is not the game's active-playtime measure. The session receiver's private dashboard will provide the game's active-time distribution after it is deployed. These reports only show data collected after consent and installation; earlier Cloudflare visits cannot be backfilled.

Google's explanations: [Engagement overview](https://support.google.com/analytics/answer/13391283?hl=en), [Events and Realtime](https://support.google.com/analytics/answer/9322688?hl=en).

## Private Worker deployment still required

1. Save a scoped Cloudflare Workers deployment token as the public source repository's Actions secret `SPQR_ANALYTICS_WORKER_TOKEN`. Never send the token in chat or commit it. The deployment workflow `.github/workflows/deploy-spqr-analytics-worker.yml` is manual.
2. Ensure the Cloudflare account has a `workers.dev` subdomain. The Worker configuration enables that address, so no route on `github.io` is required. Set a strong `ADMIN_TOKEN` as a **Cloudflare Worker secret**, not in the public repository or page bundle. The public API and private dashboard use `/api/session` and `/admin` on the deployed Worker address.
3. Run the manual deployment workflow and record the actual HTTPS `workers.dev` URL from its output. Confirm the D1 `DB` and native rate-limit bindings, an unauthenticated `/admin` response of 401, authenticated admin access, and a consented test session through `/api/session`. Only after this succeeds, set `analytics-settings.js` `sessionEndpoint` to that verified HTTPS `/api/session` URL and release the page. Do not point production visitors at a provisional endpoint.
4. Open the private `/admin` URL over HTTPS; sign in with username `admin` and the Worker admin token. It defaults to production, with staging/all filters. `/admin/summary?days=7` provides JSON. The dashboard is server-side authenticated; hiding its link is not the protection.

The receiver validates payloads, enforces per-session and shared Cloudflare-native rate limits, caps claimed durations to the server-observed span, and runs a daily 90-day retention handler. GitHub Actions verifies HTTP collection, isolation, replay handling and scheduled retention against a temporary D1 database in a cloud VM. A client can still forge events; “engaged gameplay session” is evidence of interaction, **not proof of a human**. Country, browser, device and missing referrer are not bot classifications. No visitor can be personally identified through this dashboard.
