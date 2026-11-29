# River and estuary harbors in the 49 BCE campaign

The campaign currently has 53 port-tagged territories. Forty army-scale sea crossings join 46 of them. Burdigala (`t040`), Narbo (`narbo`), Arelate (`t046`), Hispalis (`t062`), Olisipo (`t070`), Narona (`t073`) and Pelusium (`t112`) have no such crossing. They remain ports for local economy, merchant shipping and naval sea-zone orders. The construction and naval panels now tell players when an army cannot embark from one of these harbors.

This is a difference between vessel-scale harbor access and the validated routes used to transport a field army. The naval sea zones are a gameplay abstraction; they are not proof that an army can use the same departure and landing points. Adding an army crossing requires a defensible ancient approach and a route that can be checked against the bundled shoreline. The modern GSHHG coast is itself not a reconstruction of 49 BCE.

## Source checks so far

- **Arelate:** [Caesar, *Civil Wars* 1.36](https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Caesar/Civil_Wars/1B%2A.html) says twelve warships were built at Arelate and brought to Massilia in 49 BCE. The [French Ministry of Culture's Port de Fos report](https://archeologie.culture.gouv.fr/archeo-sous-marine/en/port-de-fos) describes the earlier Marius canal between the Mediterranean and the Rhône. It says the canal's course through today's Vigueirat marshes is still being researched. These sources support navigable access, but do not provide an exact polyline for a campaign crossing or establish a field-army landing at Massilia.
- **Narbo:** The [French Ministry of Culture's Narbonne harbors report](https://archeologie.culture.gouv.fr/archeo-sous-marine/en/ports-narbonne) describes an important river and lagoon port. Its excavated La Nautique facilities date from about 30 BCE to AD 70. That later dated site cannot alone establish the precise 49 BCE approach or a legions' embarkation corridor.

The other five approaches and possible landing pairs need individual source checks. Until then, do not draw straight sea lines through modern land or imply that the seven sites are landlocked. The existing `tools/audit-sea-routes.mjs` still passes all 40 modeled army crossings.
