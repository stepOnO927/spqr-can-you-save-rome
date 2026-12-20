# Anonymous SPQR gameplay analytics

## Current state

- Cloudflare Web Analytics remains the existing page traffic counter. Its visits cannot reveal who played, and its historical visits cannot be converted into gameplay sessions.
- The production GA4 web stream is configured with Measurement ID `G-3VDCWZRJCL`. It loads only after a visitor opts in. The staging stream has no Measurement ID, so staging does not send GA4 events.
- The optional session receiver is implemented in `analytics-worker/worker.js`, with the D1 schema in `analytics-worker/schema.sql`. The D1 database and schema are live in Cloudflare. The Worker is deployed at `https://spqr-analytics.stephenchu927.workers.dev`; its public `/api/session` endpoint has passed a cloud-runner staging write, idempotent replay, CORS, and unauthenticated-admin checks. Cloudflare Worker settings displayed an `ADMIN_TOKEN` secret on 1 December 2026; its value was not inspected. Owner sign-in has not been verified. The verified public beta `0.1.0-beta.254` includes the public `/api/session` URL in its bundle; a GitHub-hosted browser confirmed that an opted-in staging session was accepted by the live Worker and an opted-out session sent nothing. The main game's `analytics-settings.js` points to the public `/api/session` endpoint. This setting reaches production only after this source revision is deployed; verify the live bundle before claiming that player sessions are collected.
- GitHub Actions tests the receiver in a temporary Cloudflare Worker runtime and D1 database on a cloud VM. The deployment workflow also performs a staging-only write against the real Worker after upload. Its synthetic `deploy-smoke` session is not a player and does not enter the production-channel dashboard.

## What is measured

With consent, the tracker records page lifetime, visible and focused foreground time, and active gameplay time separately. Active time stops when the game is paused, the tab is hidden or unfocused, or the visitor has been idle for 60 seconds. It uses a monotonic browser clock. A fresh random anonymous session ID is generated per page load; it is not an identity. A reload starts a new session.

The tracker allows fixed event names: `page_view`, `game_loaded`, `game_start`, `campaign_selected`, `country_selected`, `difficulty_selected`, `tutorial_started`, `tutorial_completed`, `tutorial_skipped`, `turn_advanced`, `army_order_issued`, `battle_completed`, `diplomatic_action`, `official_appointed`, `trade_completed`, `game_saved`, `campaign_victory`, and `campaign_defeat`. GA4 also receives `game_session_summary` on page exit when possible. Only release channel/version and short fixed game context fields are sent; names, save contents, letters, IP addresses, precise locations, and browser fingerprints are excluded.

The production GA4 tag disables automatic page views; the tracker sends one explicit page view after consent. Enhanced measurement is disabled in the production GA4 web stream to avoid duplicate history-based page views. Cloudflare Web Analytics is separate and unchanged. Poki, localhost, and known automated browser tests suppress this new telemetry. The GitHub Actions game server also removes the existing Cloudflare beacon so those tests do not inflate public visits.

Consent is off by default and can be changed in the game. Global Privacy Control and Do Not Track suppress the new tracker. Gameplay continues if storage or analytics is unavailable.

## Reading GA4

In the SPQR Production Web property, use **Reports → Realtime** to check recent event names such as `game_start` and `turn_advanced`. Use the **Events** report for event counts and the **Engagement overview** for average engagement time, average engagement time per session, and engaged sessions. GA4 engagement time measures its own focused-page behavior; it is not the game's active-playtime measure. The session receiver's private dashboard will provide the game's active-time distribution after the admin secret is configured and game pages are connected. These reports only show data collected after consent and installation; earlier Cloudflare visits cannot be backfilled.

Google's explanations: [Engagement overview](https://support.google.com/analytics/answer/13391283?hl=en), [Events and Realtime](https://support.google.com/analytics/answer/9322688?hl=en).

## Complete the private dashboard and game connection

1. The `spqr-analytics` Worker now displays an `ADMIN_TOKEN` secret in Cloudflare settings. Its value was not inspected. If a token was ever posted in chat, rotate it in Cloudflare and keep the replacement in a password manager; never put it in GitHub source or a page bundle.
2. Verify `https://spqr-analytics.stephenchu927.workers.dev/admin` challenges an unauthenticated visitor, then sign in with username `admin` and the Worker secret. `/admin/summary?days=7` provides JSON under the same authentication.
3. After the admin view works, publish the configured production endpoint and verify the live game bundle. This change is kept in a separate review branch while other gameplay pull requests remain active.
4. Verify in a cloud browser that an opt-in session reaches the Worker; confirm a visitor who declines consent or uses Poki sends nothing. Keep production and staging channels distinct.

The source repository's `SPQR_ANALYTICS_WORKER_TOKEN` GitHub secret is already configured. Changes to `analytics-worker/**` or its deployment workflow on `main` automatically deploy and run a live staging-only D1 smoke test. Its `deploy-smoke` row is synthetic; do not count it as a human or player.

The receiver validates payloads, enforces per-session and shared Cloudflare-native rate limits, caps claimed durations to the server-observed span, and runs a daily 90-day retention handler. GitHub Actions verifies HTTP collection, isolation, replay handling and scheduled retention against a temporary D1 database in a cloud VM. A client can still forge events; “engaged gameplay session” is evidence of interaction, **not proof of a human**. Country, browser, device and missing referrer are not bot classifications. No visitor can be personally identified through this dashboard.
