# Atlas campaign date consistency — 15 December 2026

The atlas already advanced its small campaign date when the month changed. An initial reading of its base renderer missed a later update in `renderHud`; no frozen-date bug was present. The actual inconsistency was that this small date and the Roman masthead used `BC/AD` while the turn control, intelligence and battle chronology used `BCE/CE`.

The small date now uses the shared campaign calendar formatter in both languages. The Roman masthead keeps its Latin numeral style for 49 and 48 BCE, but its era suffix uses `BCE/CE`. No campaign time, save data or historical date rule changed.

`node tools/atlas-header-date-smoke.mjs` loads three separate saved campaigns at January 49 BCE, July 48 BCE and March 1 CE. It checks the small date and masthead in English and Chinese after each load and language switch, with no page or asset errors. A separate browser test earlier exposed that reloading a live campaign can overwrite a test-injected recovery copy on `pagehide`; this test uses isolated browser contexts instead of treating that normal recovery behavior as a game defect.

The complete 923-rule suite and `node tools/grand-browser-smoke.mjs` pass. The grand browser route's two exact English date assertions were updated to the canonical era labels and rerun through its later Legacy, navy and save checks.

The public independent map was also opened after the preceding exact-coast packing deployment: its shoreline, land, sea and game banners rendered and the browser logged no errors. This verifies that deployed payload, not the new date-format change until its own Git-connected deployment arrives.
