# Development citation reachability — 3 December 2026

`tools/audit-development-links.mjs` checks the 51 distinct source URLs cited by material inventions and national ideas. It is a transport check, not a check that each page supports a card's historical interpretation.

Previously the tool exited successfully even if every request failed. It now writes separate counts for successful HTTP responses, unreachable pages, and HTTP failures, and returns a failure status when any reference is unverified or fails. The detailed report remains at `outputs/development-link-audit.json`.

The run on this computer reported **0 reachable, 51 unreachable (`ENOTFOUND`), 0 confirmed HTTP failures**. DNS was unavailable for the whole run, so this does not show that any cited page is broken. The earlier passage audit of all 50 national ideas is separate; the material-invention references and live link status still need a network-enabled review.

The focused development and Legacy rule suites passed 178/178. The link checker returned exit status 1 as intended for an unverified run.
