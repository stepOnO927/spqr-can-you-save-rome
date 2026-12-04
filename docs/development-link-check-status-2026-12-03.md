# Development citation reachability — 3 December 2026

`tools/audit-development-links.mjs` checks the 51 distinct source URLs cited by material inventions and national ideas. It is a transport check, not a check that each page supports a card's historical interpretation.

Previously the tool exited successfully even if every request failed. It now writes separate counts for successful HTTP responses, unreachable pages, and HTTP failures, and returns a failure status when any reference is unverified or fails. The detailed report remains at `outputs/development-link-audit.json`.

The run on this computer reported **0 reachable, 51 unreachable (`ENOTFOUND`), 0 confirmed HTTP failures**. DNS was unavailable for the whole run, so this does not show that any cited page is broken. The earlier passage audit of all 50 national ideas is separate; the material-invention references and live link status still need a network-enabled review.

The focused development and Legacy rule suites passed 178/178. The link checker returned exit status 1 as intended for an unverified run.

On 4 December, an independent web reader opened two previously challenged Attalus pages directly: Cicero's *In Verrem* 2.3.188–190, 214 and *Letters to Atticus* 4.8. The cited passages support the narrow claims recorded in `historical-card-audit.md`. This resolves those two page-specific passage doubts, but it does not change the local bulk check's 0/51 result or establish current reachability of the other 49 links from a player's device.
