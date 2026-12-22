# Recruitment before committing treasury

The atlas and campaign inspector now quote the starting morale used by the actual order. Only controlled sites return a price or a training breakdown. An enemy armory previously changed the disabled order from 24 to 21, revealing construction. The two views now give only a territorial warning for that order. Rearming an existing force through reconnaissance remains a separate order.

## Matched checks

- A Roman armory and practice ground cost 21 treasury to raise 3,000 troops at morale 62. The same army elsewhere starts at 58 without local or national bonuses.
- Barracks and the practice ground together raise morale to 67. Knowing Legion Field Training changes nothing until adoption. Its active bonus brings this to 73 after reloading. At loyalty 1, the quote and order both deduct only one point.
- Civic exercise requires an integrated town. Galatian recruitment also depends on local culture and support. The tests compare both sides of the integration and support thresholds.
- Run `node --test test/development.test.js` and `node tools/recruitment-quote-browser-smoke.mjs` to exercise these rules and the two interfaces. The browser fixture uses a prepared Senate save with buildings on both sides and just enough money for one discounted order.

## Evidence

[Cicero, Pro Caelio 11](https://www.attalus.org/cicero/caelius.html) distinguishes youth exercise on the Campus Martius from discipline on entering military service. Both card texts now preserve that distinction. [Caesar, Civil War 1.34](https://adfonteslibrary.org/work-caesar-civil-war#par-e4-p4) describes arms production in besieged Massilia. [The Garray centre](https://www.spain.info/en/places-of-interest/siege-numancia-archaeological-education-centre/) presents a modern reconstruction of the siege of Numantia. The facilities, monetary discount and numerical morale gains are game rules.
