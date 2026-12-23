# Independent preview loading

Vercel runs `npm run build:preview` and serves `dist`. The source pages and the local development server retain their direct ES module imports. The three release pages use a common build graph. Cache suffixes on local JavaScript import paths resolve to a single file, so each page initializes one engine. Geographic datasets use the original coordinate precision. Only static dependencies are preloaded. Files under `shared/` have content-derived names and a one-year browser cache. HTML and player saves are outside that rule.

## Checks

- Run `npm run build:preview` then `node tools/preview-startup.mjs` with Chrome. Set `SPQR_CHROME_PATH` if needed. Set `SPQR_PREVIEW_URL` to check a deployed release instead. The probe opens a fresh context, starts the campaign, waits for markers, political wash and tiles, and checks duplicate requests and page errors.
- With the preview URL set, run `node tools/entry-art-browser-smoke.mjs`, `node tools/library-browser-smoke.mjs` and `node tools/conflicted-recon-browser-smoke.mjs --march` for the entry screen, museum and a four-month saved march.
- The original live build at eda262e3 made 127 JavaScript requests for 104 paths in one uncached observation. The atlas-only build made six requests. The shared build opens the atlas with eight, including MapLibre and four geographic datasets. The main entry has six initial modules and Legacy has two. Cold timings vary with the network and graphics hardware. The number of requests does not measure frame rate during play.
