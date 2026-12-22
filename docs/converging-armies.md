# Converging land columns

In the Parthian observer run with seed 503, reload after nine turns. Two Caesarian columns from t004 and Pompey from t005 have one month left to t006. The former roster order put Pompey between the two columns. One unit defended, the other attacked, and all 3,733 men died in two separate battles.

The game now records which movement orders are due before advancing their clocks. A two-month march and a new leg of an onward journey cannot reinforce an attack this month. Opposing marches on a shared road still settle before arrival. Sea crossings retain their transport checks.

For opposing land arrivals, a fort or a stationary force lets the owner's relief column join the defense. On open ground the lower route distance per travel month takes precedence. Ties favor the owner, then use army ID. This is a game rule for resolving a monthly tie. It uses no concealed strength in AI planning. Units of the same faction in the contested arrival group resolve together.

## Checks

- Run `node --test test/converging-armies.test.js test/italian-river-routes.test.js`. All six orders of the three armies produce one engagement. Pompey arrives first on the 37 km link, ahead of the two columns on the 107 km link. The attackers lose 2,165 of 3,733 against 5,525. The Upper Tiber test separately checks Pompey's 8,800 and the actual survivors of the earlier road contact.
- Run `node tools/early-front-cohort.mjs`. Against bbec4031 the 15 two-year openings still give the Senate seven wins, Caesar one and seven unresolved wars. Land battles change from 198 to 195 and naval engagements from four to five. A discarded version that always granted the owner priority gave the Senate all 15 wins.
- Run `node tools/natural-naval-contact-cohort.mjs --count=3 --months=120`. Seed 29 ends its civil war in November 44 BCE. Seeds 503 and 2027 end in December 48 BCE, nine months later than before. All three favor the Senate. Their respective naval battle counts are four, zero and one. Seed 29 still reaches the debt floor.
