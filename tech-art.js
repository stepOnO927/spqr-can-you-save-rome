// Small interpretive drawings for the 49 BCE development catalog.
// These are original game illustrations, not depictions of archaeological finds.
const drawings={
 'roadmaking':'M8 53L24 10h16l16 43zM22 20l19 1M18 30l28 1M14 42l36 1M32 11l-3 9m5 1-5 9m-4 1-7 11m21-11 5 11m-16 1-2 10m20-10 2 10',
 'water-control':'M8 15h48M16 15v23q0 12 16 12t16-12V15M7 39q7-6 14 0t14 0t14 0t14 0',
 'barracks-design':'M8 49h48M13 49V24l19-12 19 12v25M23 49V31h18v18M10 24l22-14 22 14',
 'stone-fortification':'M7 50h50M11 46l5-7h32l5 7M15 39V23l4-6 4 6v16m18 0V23l4-6 4 6v16M27 39V20h10v19M25 20h14M30 20v-8h4v8M8 55l8 4 8-4 8 4 8-4 8 4 8-4',
 'quarrying':'M8 49l10-27 13 4 8-14 17 37zM17 37l14-11m9-14-5 18m-12 19 8-23',
 'metal-extraction':'M12 45l35-33m-6-3 12 12M16 44l-6 8m28-39q9-7 17-1M18 54h34',
 'grain-storage':'M14 51V20l18-11 18 11v31zM14 27h36M25 51V32h14v19M30 36l-3 6 5 6 5-6-3-6',
 'urban-drainage':'M9 16h46M13 16v22h14v10h27M42 16v18H27m0 0-5 5m5-5 5 5M10 55h45',
 'dam-engineering':'M6 52h52M7 25l9-11 5 11m22 0 5-11 9 11M17 26h30l-5 23H22zM18 33h28m-26 7h24m-21 7h18M8 22q4-3 8 0m32 0q4-3 8 0M48 31v15q4-3 8 0',
 'reservoir-design':'M11 31a21 16 0 1 0 42 0 21 16 0 1 0-42 0M13 33q9-6 19 0t19 0M14 40q9-5 18 0t18 0',
 'aqueduct-refinement':'M7 47h50M10 26h44M10 26v21m12-21v21m20-21v21m12-21v21M10 47q6-17 12 0m0 0q10-17 20 0m0 0q6-17 12 0M7 19h50',
 'sewer-improvement':'M8 51h48M14 51V31a18 18 0 0 1 36 0v20M22 51V32a10 10 0 0 1 20 0v19M6 56h52',
 'training-ground':'M10 51h44M14 45l20-31m-8 4 16 27M16 29h34M36 26a8 8 0 1 0 0 16 8 8 0 1 0 0-16',
 'supply-organization':'M9 39h46l-5 12H14zM16 39V22h31v17M22 22v-8h19v8M19 53a4 4 0 1 0 8 0m18 0a4 4 0 1 0 8 0',
 'armory-craft':'M13 17h38l-5 17H18zM25 34v17h14V34M20 17l12-8 12 8M14 51h36M32 21v11',
 'siege-machinery':'M9 49h46M14 49V22h36v27M14 29h36M23 22V11h18v11M27 49V36h10v13M9 12l8 8',
 'metalworking':'M10 39h44l-9 9H19zM18 39V26h28v13M28 26l-8-14m8 0 8 14m7-15-6 15M15 52h34',
 'craft-workshops':'M8 50h48M14 50V18h36v32M14 26h36M20 40l12-13 12 13M32 27v22M11 18l21-9 21 9',
 'grain-processing':'M9 53h46M16 46h32l-4 7H20zM20 37h24v9H20zM23 18h18l4 19H19zM25 25h14M32 18v-8m8 16h14m-3-4v8M16 46q16-5 32 0',
 'stone-inscription':'M16 54V13h32v41M21 19h22M21 28h22M21 37h15M21 45h20M10 54h44',
 'road-milestones':'M8 52h48M19 52V21q0-9 13-9t13 9v31M24 28h16M24 37h16M27 45h10',
 'public-square-planning':'M8 53h48M12 17h40v32H12zM19 24h26v18H19zM24 17v7m8-7v7m8-7v7M24 42v7m8-7v7m8-7v7M12 28h7m-7 8h7m26-8h7m-7 8h7M23 33h18',
 'library-organization':'M8 53h48M12 15h40v36H12zM15 33h34M15 47h34M21 20a4 4 0 1 1 0 8a4 4 0 1 1 0-8m0 0h24v8H21M21 36a4 4 0 1 1 0 8a4 4 0 1 1 0-8m0 0h24v8H21M34 28v5m0 11v3',
 'bath-construction':'M8 49h48M12 37q5-5 10 0t10 0t10 0t10 0M13 45q5-5 10 0t10 0t10 0t10 0M21 29q-7-8 0-16m11 16q-7-8 0-16m11 16q-7-8 0-16',
 'administrative-building':'M8 52h48M13 52V26l19-15 19 15v26M20 30h24M20 38h24M26 52V43h12v9',
 'bridge-engineering':'M7 27h50M7 33h50M13 27v6m10-6v6m10-6v6m10-6v6m10-6v6M12 33l2 14m9-14 2 14m8-14 2 14m8-14 2 14m8-14 2 14M14 45l11-11m-11 0 11 11m10-11 12 11m-12 0 12-11M7 51q6-4 12 0t12 0t12 0t12 0M9 57q6-4 12 0t12 0t12 0t12 0',
 'port-facilities':'M8 50h48M13 34h38M21 34V17h22v17M19 17l13-8 13 8M17 43q7-5 15 0t15 0M31 16v30',
 'warehouse-management':'M8 52h48M13 52V21l19-10 19 10v31M13 27h38M20 33h9v10h-9zm15 0h9v10h-9zM22 52v-9h20v9',
 'shipyard-craft':'M7 45q25 15 50 0M11 39h42l-8 9H19zM19 39V18h26v21M25 18l7-9 7 9M8 53h48',
 'improved-shipbuilding':'M7 44q25 15 50 0M10 37h44l-8 10H18zM30 37V11m0 0 17 25H30M12 52h42',
 'naval-equipment':'M7 44q25 14 50 0M10 37h44l-9 10H19zM29 37V12l18 24H29M16 27l-6 5m41-5 6 5',
 'repair-facilities':'M8 52h48M12 42h40l-7 8H19zM18 42V22h28v20M24 30h16M32 22v20M12 15l11 8m30-8-11 8',
 'maritime-warehousing':'M8 51h48M12 51V23l20-11 20 11v28M17 28h30M21 34h9v10h-9zm14 0h9v10h-9zM8 56q8-4 16 0t16 0t16 0',
 'military-transport-organization':'M7 44q25 15 50 0M9 38h46l-8 10H17zM17 38V24h30v14M23 24v-9h7v9m5 0v-9h7v9M32 14v23',
 'legion-training':'M14 52 49 13m-8-3 12 12M50 52 15 13m8-3-12 12M22 48h20',
 'frontier-defense':'M9 52h46M14 52V24l18-13 18 13v28M14 30h36M22 30v22m20-22v22M32 30v22',
 'reserve-mobilization':'M8 51h48M15 50V32m10 18V26m14 24V26m10 24V32M15 30l10-15 7 11 7-11 10 15M25 39h14',
 'senatorial-consultation':'M9 51h46M14 48V23h36v25M13 23l19-12 19 12M20 31h24M20 39h24M25 48v-8m14 8v-8',
 'public-legal-reference':'M7 53h50M10 15h12v30H10zM26 15h12v30H26zM42 15h12v30H42zM13 21h6M13 28h6M13 35h6M29 21h6M29 28h6M29 35h6M45 21h6M45 28h6M45 35h6M16 45v8M32 45v8M48 45v8',
 'citizen-registration':'M8 51h48M14 15q4-5 9 0h27v32H23q-5 5-9 0zM23 15v32M29 23h16m-16 8h16m-16 8h11M11 54h42',
 'field-reconnaissance':'M8 51h48M14 43l14-12 8 5 14-17M13 20a7 7 0 1 0 14 0 7 7 0 1 0-14 0m30 25a7 7 0 1 0 14 0 7 7 0 1 0-14 0M20 27v11m30-14v14M29 14h12',
 'numidian-mounted-scouts':'M8 52h48M13 43l10-15 11 3 8-11 9 2M20 28l7-10 12 7-5 9-9-4M27 18l-3-8m18 10 5-9M16 46l7-8m18-2 8 8M12 16h7m27-3h8',
 'galatian-auxiliary-muster':'M8 52h48M12 47l11-13 9 4 9-4 11 13M18 45l5-11m23 11-5-11M24 34l8-19 8 19M27 25h10M21 48h22M28 38v9m8-9v9M13 14h9m20 0h9',
 'parthian-arrow-trains':'M7 53h50M13 39l5-9 8 1 6-10 6 10 7-2 6 10-3 5H17zM19 43l-2 10m11-9-1 9m15-9 1 9m8-13 2 13M48 32l2-8 5-2 2 5-5 1-2 12M14 37l-6-8M27 32l-2 9h14l-2-9M29 31V17m4 14V15m4 16V18',
 'armenian-highland-provisioning':'M7 51h50M10 47l11-21 8 9 10-24 15 36M14 43l9-7 8 4 10-16m-22 22 8-3 8 2 12-5M24 22l5-11 6 14M10 16h8m30-3h7',
 'field-march-coordination':'M8 52h48M13 42l12-13 10 6 16-20M13 42l7 2 5-15M35 35l3-9 13-11M12 16h12M18 10v12M40 48h13M47 42v12M31 42l4 6-4 6',
 'field-reserve-command':'M8 53h48M12 43h40M15 36l9-9 8 9 8-9 9 9M21 42V24m22 18V24M32 36V14m-5 5 5-5 5 5M13 19h8m22 0h8M25 48h14',
 'central-administration':'M10 53h44M16 53V19h32v34M22 25h20m-20 8h20m-20 8h20M32 19V9M27 12h10',
 'provincial-autonomy':'M8 51h48M15 49V27l12-9 12 9v22M39 49V31l10-8 6 8v18M21 35h12M24 49V40h6v9',
 'provincial-tax-review':'M8 53h48M14 14h36v32H14zM20 21h24M20 28h18M20 35h24M20 42h12M39 38l4 4 8-10M16 49h32',
 'hardline-diplomacy':'M12 51h40M20 44l9-31 7 20 8-11M16 29l12 9m18-18-10 19M31 44v8',
 'royal-court-liaison':'M8 52h48M14 42V24l9-8 9 8v18m-18-18h18M38 42V24l6-8 6 8v18m-12-18h12M25 33h13M27 30l-3 3 3 3m9-6 3 3-3 3M18 48h28',
 'court-informant-patronage':'M8 52h48M13 18h38v29H13zM17 24l15 11 15-11M32 35v12M11 13h9m24 0h9M20 42h7m10 0h7',
 'diplomatic-accommodation':'M9 49h46M13 27q10 11 19 0t19 0M13 27l7-12m-7 12 12-3m26 3-7-12m7 12-12-3M24 42l8 8 8-8',
 'commercial-agreements':'M9 51h46M12 24h40v27H12zM19 24v-9h26v9M20 34h24M20 42h24M32 24v27',
 'public-works':'M7 53h50M9 46q6-5 12 0t12 0t12 0t12 0M10 31h44M13 31v12m13-12v12m13-12v12m13-12v12M13 43q6-13 13 0m0 0q6-13 13 0m0 0q6-13 13 0M10 25h44M32 25V8l11 13M32 13l-9 10m20-2v9M17 20h7',
 'tax-farming':'M12 52h40M19 20h26v32H19zM24 29h16M24 38h16M32 14v34M13 23l6 5m32-5-6 5',
 'estate-organization':'M8 51h48M14 51V27l18-12 18 12v24M22 51V35h20v16M11 37q5-8 10 0m22 0q5-8 10 0',
 'bosporan-grain-stewardship':'M8 51h48M13 45V22l19-10 19 10v23M20 45V30h24v15M25 36h14M10 55q11-5 22 0t22 0M32 12v33',
 'grain-dues-commutation':'M8 52h48M12 39h18l-4 10H16zM16 39V24h10v15M19 24l2-11 3 11m-5 7h4M35 18h17v24H35zM39 24h9m-9 6h9m-9 6h9M31 30l-5-4m5 4-5 4M29 45l6-4m-6 4 6 4',
 'rhetorical-education':'M8 52h48M13 21h38v27H13zM13 21c-5 0-5 8 0 8m0 19c-5 0-5-8 0-8M51 21c5 0 5 8 0 8m0 19c5 0 5-8 0-8M20 28h24M20 35h24M20 42h18M25 14l7-6 7 6',
 'cultural-accommodation':'M9 51h46M16 27q8-13 16 0t16 0M15 36q8 9 17 0t17 0M25 45h14M32 12v37',
 'civic-education':'M9 52h46M14 45V20h36v25M20 27h24M20 35h24M25 45v-9m14 9v-9M32 20v-9',
 'naval-crew-training':'M8 49h48M13 39h38l-9 10H22zM20 38l-6-15m15 16V13m15 26 6-15M24 24h16',
 'fleet-coordination':'M7 50h50M9 35h16l-4 12H13zm30 0h16l-4 12H43zM20 25l12-12 12 12M32 13v32M23 45h18',
 'maritime-administration':'M9 52h46M14 46V19h36v27M20 27h24M20 35h24M32 19V9M24 46q8-8 16 0',
 'harbor-regulation':'M8 51h48M12 35h40M19 35V17h26v18M23 17l9-9 9 9M16 45q8-7 16 0t16 0M32 18v29',
 'maritime-intelligence':'M9 50h46M13 37q19-22 38 0-19 20-38 0zM32 25a9 9 0 1 0 0 18 9 9 0 1 0 0-18M32 29v10',
 'commercial-treaties':'M9 52h46M14 42V17h36v25M20 24h24M20 31h24M21 48l11-10 11 10M32 39v12',
 'merchant-patronage':'M10 52h44M16 47V26l16-13 16 13v21M21 34h22M24 42h16M16 47q16-11 32 0',
 'state-supported-trade':'M8 51h48M12 40h40l-6 10H18zM17 40V22h30v18M23 22v-9h18v9M22 31h20',
 'naval-engineering-education':'M7 53h50M11 41q21 14 42 0M13 35h38l-6 11H19zM21 35l7-14m-4-4 9 8M40 30l7-12m-4-5 9 8M20 39l5 7m8-8v9m9-9-5 8',
 'maritime-cultural-exchange':'M8 51h48M11 37q11-11 21 0t21 0M16 42l9 8 7-8 7 8 9-8M25 24l7-11 7 11M32 13v28',
 'sanctuary-protection':'M8 52h48M14 47V25l18-13 18 13v22M20 47V30h24v17M26 40h12M32 21v20M11 55h42',
 'provincial-rites-charter':'M8 52h48M11 42h18v9H11zM35 42h18v9H35zM20 42v-9q-7-6 1-16 7 9 0 16v9M44 42v-9q-7-6 1-16 7 9 0 16v9M29 35q3-4 6 0m-6 5q3 4 6 0',
 'ancestral-rites':'M8 52h48M16 49h32M21 49V31h22v18M18 31h28M23 31l9-18 9 18M32 16v23M25 42h14M11 21q5-5 10 0m22 0q5-5 10 0',
 'civic-exercise':'M9 52h46M15 43h34M18 42l7-15 7 6 8-18M25 27l-5-9m5 9 10-10M37 16a5 5 0 1 0 10 0 5 5 0 1 0-10 0M40 33l8 9M17 51v-8m30 8v-8',
 'philosophical-patronage':'M8 52h48M11 18h18v29H11zM11 18c-4 0-4 7 0 7m0 22c-4 0-4-7 0-7M29 18c4 0 4 7 0 7m0 22c4 0 4-7 0-7M35 22h18v25H35zM35 22c-4 0-4 7 0 7m0 18c-4 0-4-7 0-7M53 22c4 0 4 7 0 7m0 18c4 0 4-7 0-7M17 27h6m-6 7h6m18-4h6m-6 7h6M21 12l11-5 11 5',
 'estate-labor-control':'M8 52h48M13 51V25l19-12 19 12v26M19 30h26M24 30v21m16-21v21M15 39h10m14 0h10M31 19v24m-5-7 5 7 5-7',
 'negotiated-crop-shares':'M8 52h48M11 37q10-8 21 0t21 0M14 45q10-8 18 0t18 0M19 23l6-10 7 10 7-10 6 10M25 23v11m14-11v11M28 51v-9m8 9v-9M28 42q4-5 8 0',
 'seasonal-labor-contracts':'M8 52h48M12 43q10-10 20 0t20 0M18 22l8-10 8 10 8-10 8 10M26 22v19m16-19v19M17 47h13m5 0h13M32 29l-5 5 5 5 5-5z',
 'egyptian-multiscript-decrees':'M8 53h48M12 13h40v35H12zM18 20h8m-8 6h8m-8 6h8M31 20h15m-15 6h15m-15 6h15M18 39q4-5 8 0t8 0t8 0M14 48l-3 5m39-5 3 5',
 'achaean-assembly-practice':'M7 53h50M12 45h40M16 45V23l16-12 16 12v22M12 23h40M20 31h24M23 31v14m18-14v14M26 38h12M18 50h28',
 'egyptian-temple-revenues':'M7 53h50M12 47l3-29h12l-1 29H12zM38 47l-1-29h12l3 29H38zM26 47V29h12v18M15 18h12m10 0h12M18 25h6m16 0h6M18 34h6m16 0h6M32 29v18M13 49h38'
};

export function techIllustration(item){
 const drawing=drawings[item.id];
 if(!drawing)throw new Error(`Missing illustration for ${item.id}`);
 return `<svg viewBox="0 0 64 64" focusable="false" aria-hidden="true"><rect x="2" y="2" width="60" height="60" rx="2" class="tech-art-frame"/><path class="tech-art-mark" d="${drawing}"/></svg>`;
}

// Construction records show the built object rather than repeating the
// research node. Three structures share a research family and need their own
// drawing; the other entries keep that family's recognizable physical form.
const buildingDrawings={
 'naval-depot':'M8 52h48M13 48V22l19-11 19 11v26M18 28h28M22 34h8v11h-8zm13 0h8v11h-8zM32 11v36M10 55q11-5 22 0t22 0',
 'coastal-fort':'M7 50h50M8 39h38l8 8H10zM13 39V26m10 13V26m10 13V26m10 13V26M9 26h39M21 26V13h15v13M18 13h21M24 19h9M8 55q8-4 16 0t16 0t16 0',
 'naval-training':'M8 51h48M13 43q19 9 38 0l-6 8H19zM17 27l9 17m2-22 5 22m6-22 8 22M15 21h34M32 21V9M24 14h16'
};
export function buildingIllustration(building){
 const drawing=buildingDrawings[building.id]||drawings[building.tech];
 if(!drawing)throw new Error(`Missing building illustration for ${building.id}`);
 return `<svg viewBox="0 0 64 64" focusable="false" aria-hidden="true"><rect x="2" y="2" width="60" height="60" rx="2" class="tech-art-frame"/><path class="tech-art-mark" d="${drawing}"/><path class="tech-art-building-corners" d="M5 16V6h10m34 52h10V48"/></svg>`;
}
