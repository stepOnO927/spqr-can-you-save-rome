import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {regionalSource,LOCAL_GENERATION_BANDS,VILLAGE_GENERATION_BANDS,CITY_HINTERLAND_CHANCES,LOCAL_REGION_PROFILES,LOCAL_GENERATION_SITES,INDEPENDENT_VILLAGE_SITES,NOMADIC_RANGES,WILDERNESS_SITES,generatedLocalPolities,generatedIndependentVillages,generatedCityHinterlands,generatedNomadicCommunities,generatedWildernessSites} from '../local-generation.js';
import {localOfferChance,advanceLocalEntities,reconcileLocalCareers,advanceLocalTrade,localEntity,localTradeOpen,localContactQuote,offerLocalContact,localCareerQuote,inviteLocalCareer,localSiegeQuote,besiegeLocalEntity,strongmanNetwork,strongmanIndependenceAssessment,attemptStrongmanIndependence,strongmanFactionEconomy,strongmanReconciliationQuote,offerStrongmanReconciliation} from '../local-polities.js';
import {FACTIONS} from '../data.js?v=world-main-merge-1';
import {officeCandidates,appointOffice} from '../office-system.js?v=world-main-merge-1';
import {createFictionalPerson,proposeMarriage} from '../dynasties.js?v=world-main-merge-1';
import {initializeCursus} from '../cursus-honorum.js?v=world-main-merge-1';
import {localDiscoveryLevel,localRulerKnown,recordLocalDiscovery,LOCAL_DISCOVERY_LEVELS} from '../local-discovery.js';
import {advanceVillages,takeVillageFood} from '../local-villages.js';
import {advanceLocalResistance} from '../local-resistance.js';
import {receivedMail,replyToLetter,advanceMail} from '../epistulae.js?v=world-main-merge-1';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';
import {mailboxHtml} from '../mail-ui.js';

const start=(mode,seed)=>configureStartingDifficulty(newGame('caesar'),mode,false,{localSeed:seed});
const generated=s=>s.regions.flatMap(region=>region.localEntities||[]).filter(entity=>entity.procedural&&!entity.proceduralVillage&&!entity.proceduralNomad&&!entity.proceduralWilderness);
const villages=s=>s.regions.flatMap(region=>region.localEntities||[]).filter(entity=>entity.proceduralVillage&&!entity.proceduralIndependentVillage&&!entity.proceduralCityVillage);
const cityVillages=s=>s.regions.flatMap(region=>region.localEntities||[]).filter(entity=>entity.proceduralCityVillage);
const independentVillages=s=>s.regions.flatMap(region=>region.localEntities||[]).filter(entity=>entity.proceduralIndependentVillage);

test('Hispanian generated frontier uses attested place and river only as geographic anchors',()=>{
 const wilderness=generatedWildernessSites(31,new Set(['hispaniaN']))[0];
 assert.equal(wilderness.contextSource,'https://assets.press.princeton.edu/B_ATLAS/BATL025_.pdf');
 assert.match(wilderness.description[0],/Hiberus.*gameplay estimates/);
 assert.equal(wilderness.historical,false);
 const theaters=new Set(LOCAL_GENERATION_SITES.map(site=>site.theater));
 let selected=null,absent=null;
 for(let seed=1;seed<=512;seed++){
  const polity=generatedLocalPolities(seed,'expert',theaters).find(entity=>entity.id==='generated:hispaniaN');
  if(polity)selected??={seed,polity};else absent??=seed;
  if(selected&&absent)break;
 }
 assert.ok(selected&&absent,'a historical anchor must not force a fictional polity into every campaign');
 assert.equal(selected.polity.contextSource,'https://academic.oup.com/edited-volume/61673/chapter-abstract/548932028');
 assert.match(selected.polity.description[0],/Ilerda.*fictional.*do not depict the Ilergetes/);
 assert.equal(selected.polity.historical,false);
 assert.deepEqual(generatedLocalPolities(selected.seed,'expert',theaters).find(entity=>entity.id===selected.polity.id),selected.polity);
});

test('sourced regional anchors remain optional fictional powers across seeds and saves',()=>{
 const expected={
  narbo:['Narbo Martius','academic.oup.com'],
  africa:['Utica','Civil_Wars/2B'],
  illyricum:['Salona','Civil_Wars/3A'],
  syria:['Samosata','iranicaonline.org'],
  italiaN:['Ariminum','Civil_Wars/1A'],
  media:['Ecbatana','iranicaonline.org/articles/ecbatana'],
  hecatompylos:['Hecatompylos','iranicaonline.org/articles/achaemenid-satrapies'],
  aria:['Hari Rud','iranicaonline.org/articles/herat-i'],
  merv:['Murghab','whc.unesco.org/en/list/886']
 },theaters=new Set(LOCAL_GENERATION_SITES.map(site=>site.theater));
 const selected={},absent={};
 for(let seed=1;seed<=512;seed++){
  const powers=generatedLocalPolities(seed,'expert',theaters);
  for(const theater of Object.keys(expected)){
   const power=powers.find(entity=>entity.id===`generated:${theater}`);
   if(power)selected[theater]??={seed,power};else absent[theater]??=seed;
  }
  if(Object.keys(selected).length===Object.keys(expected).length&&Object.keys(absent).length===Object.keys(expected).length)break;
 }
 for(const [theater,[landmark,source]] of Object.entries(expected)){
  assert.ok(selected[theater]&&absent[theater],`${theater} must be seed-selected, not fixed`);
  const {seed,power}=selected[theater];
  assert.equal(power.historical,false);assert.equal(power.procedural,true);
  assert.equal(power.spatialAccuracy,'fictional_approximate_point');
  assert.match(power.description[0],new RegExp(landmark));
  assert.match(power.description[0],/fictional/);
  assert.match(power.description[1],/架空/);
  assert.ok(power.contextSource.includes(source));
  assert.deepEqual(generatedLocalPolities(seed,'expert',theaters).find(entity=>entity.id===power.id),power);
  const saved=upgradeSave(structuredClone(start('expert',seed)));
  const restored=generated(saved).find(entity=>entity.id===power.id);
  assert.ok(restored);
  for(const key of ['id','type','name','ruler','coordinates','description','contextSource','population','militia','treasury','food'])assert.deepEqual(restored[key],power[key],`${theater} ${key}`);
 }
});

test('Edessa vicinity is a seeded fictional candidate with distinct authority and sourced regional context',()=>{
 const id='generated:syria:edessa-vicinity',theaters=new Set(LOCAL_GENERATION_SITES.map(site=>site.theater));
 let selectedSeed=null,absentSeed=null,bothSeed=null;
 for(let seed=1;seed<=1024;seed++){
  const powers=generatedLocalPolities(seed,'expert',theaters);
  if(powers.some(power=>power.id===id))selectedSeed??=seed;else absentSeed??=seed;
  if(powers.some(power=>power.id===id)&&powers.some(power=>power.id==='generated:syria'))bothSeed??=seed;
  if(selectedSeed&&absentSeed&&bothSeed)break;
 }
 assert.ok(selectedSeed&&absentSeed&&bothSeed,'the candidate varies by seed and can coexist with the other Syrian candidate');
 const inGame=start('expert',bothSeed),powers=generated(inGame),nearby=powers.find(power=>power.id===id),other=powers.find(power=>power.id==='generated:syria');
 assert.ok(nearby&&other);assert.equal(nearby.historical,false);assert.equal(nearby.procedural,true);
 assert.equal(nearby.spatialAccuracy,'fictional_approximate_point');assert.match(nearby.description[0],/fictional/);
 assert.equal(nearby.contextSource,'https://www.iranicaonline.org/articles/edessa/');
 assert.notEqual(nearby.ruler.id,other.ruler.id);assert.notEqual(nearby.civicOfficers.steward.id,other.civicOfficers.steward.id);
 assert.equal(inGame.regions.find(region=>region.id==='syria').owner,'senate');
 assert.equal(inspectState(inGame).some(finding=>finding.code==='invalid-local-civic-officers'),false);
 assert.deepEqual(generated(upgradeSave(structuredClone(inGame))).find(power=>power.id===id),nearby);
 const modes=['travel','beginner','standard','hard','expert'];let previous=null;
 for(const mode of modes){
  const power=generatedLocalPolities(bothSeed,mode,new Set(['syria'])).find(item=>item.id===id);
  if(mode!=='expert'){assert.equal(power,undefined);continue}
  if(previous)for(const key of ['population','militia','treasury','food','fort','strategy'])assert.ok(power[key]>=previous[key],`${mode} ${key}`);
  previous=power;
 }
 assert.ok(previous);
});

test('Emesa vicinity can draw a fictional microstate or strongman without pre-setting its existence',()=>{
 const id='generated:syria:emesa-vicinity',theaters=new Set(LOCAL_GENERATION_SITES.map(site=>site.theater));
 const selected={microstate:null,strongman:null};let absent=null,both=null;
 for(let seed=1;seed<=2048;seed++){
  const powers=generatedLocalPolities(seed,'hard',theaters),nearby=powers.find(power=>power.id===id);
  if(nearby)selected[nearby.type]??=seed;else absent??=seed;
  if(nearby&&powers.some(power=>power.id==='generated:syria'))both??=seed;
  if(selected.microstate&&selected.strongman&&absent&&both)break;
 }
 assert.ok(selected.microstate&&selected.strongman&&absent&&both,'both forms and absence must occur across seeds');
 const state=start('hard',both),nearby=generated(state).find(power=>power.id===id),other=generated(state).find(power=>power.id==='generated:syria');
 assert.ok(nearby&&other);assert.equal(nearby.historical,false);assert.equal(nearby.procedural,true);
 assert.equal(nearby.spatialAccuracy,'fictional_approximate_point');
 assert.equal(nearby.contextSource,'https://academic.oup.com/edited-volume/61673/chapter-abstract/548723349');
 assert.match(nearby.description[0],/Emesa.*fictional.*do not depict Sampsigeramus/);
 assert.notEqual(nearby.name[0],other.name[0]);assert.notEqual(nearby.ruler.id,other.ruler.id);
 assert.equal(state.regions.find(region=>region.id==='syria').owner,'senate');
 assert.deepEqual(generated(upgradeSave(structuredClone(state))).find(power=>power.id===id),nearby);
 for(const mode of ['travel','beginner','standard'])assert.equal(generatedLocalPolities(both,mode,theaters).some(power=>power.id===id),false);
 const hard=generatedLocalPolities(both,'hard',theaters).find(power=>power.id===id);
 const expert=generatedLocalPolities(both,'expert',theaters).find(power=>power.id===id);
 assert.ok(hard&&expert);assert.equal(hard.type,expert.type);assert.deepEqual(hard.name,expert.name);
 for(const key of ['population','militia','treasury','food','fort','strategy'])assert.ok(expert[key]>=hard[key],key);
});

test('Cirta hinterland is an optional seeded tribe or strongman distinct from Juba and stronger on Expert',()=>{
 const id='generated:numidia:cirta-hinterland',theaters=new Set(LOCAL_GENERATION_SITES.map(site=>site.theater));
 const selected={tribe:null,strongman:null};let absent=null,both=null;
 for(let seed=1;seed<=2048;seed++){
  const powers=generatedLocalPolities(seed,'hard',theaters),nearby=powers.find(power=>power.id===id);
  if(nearby)selected[nearby.type]??=seed;else absent??=seed;
  if(nearby&&powers.some(power=>power.id==='generated:numidia'))both??=seed;
  if(selected.tribe&&selected.strongman&&absent&&both)break;
 }
 assert.ok(selected.tribe&&selected.strongman&&absent&&both,'both forms, coexistence and absence must occur across seeds');
 const state=start('hard',both),nearby=generated(state).find(power=>power.id===id),other=generated(state).find(power=>power.id==='generated:numidia');
 assert.ok(nearby&&other);assert.equal(nearby.historical,false);assert.equal(nearby.procedural,true);
 assert.equal(nearby.spatialAccuracy,'fictional_approximate_point');
 assert.equal(nearby.contextSource,'https://pleiades.stoa.org/places/305064');
 assert.match(nearby.description[0],/Cirta.*fictional.*do not depict Juba/);
 assert.notEqual(nearby.name[0],other.name[0]);assert.notEqual(nearby.ruler.id,other.ruler.id);
 assert.deepEqual(generated(upgradeSave(structuredClone(state))).find(power=>power.id===id),nearby);
 const home=configureStartingDifficulty(newGame('numidia'),'hard',false,{localSeed:both});
 assert.ok(localDiscoveryLevel(home,'numidia',id)>=3,'the home court can see its generated neighbor');
 assert.ok(localDiscoveryLevel(state,'caesar',id)<3,'a distant Caesarian court cannot see it without a report');
 for(const mode of ['travel','beginner','standard'])assert.equal(generatedLocalPolities(both,mode,theaters).some(power=>power.id===id),false);
 const hard=generatedLocalPolities(both,'hard',theaters).find(power=>power.id===id);
 const expert=generatedLocalPolities(both,'expert',theaters).find(power=>power.id===id);
 assert.ok(hard&&expert);assert.equal(hard.type,expert.type);assert.deepEqual(hard.name,expert.name);
 for(const key of ['population','militia','treasury','food','fort','strategy'])assert.ok(expert[key]>=hard[key],key);
});

test('Illyricum and Media wilderness retain sourced regional anchors without claiming historical terrain',()=>{
 const sites=generatedWildernessSites(33,new Set(['illyricum','media']));
 assert.equal(sites.length,2);
 const byTheater=Object.fromEntries(sites.map(site=>[site.theater,site]));
 assert.equal(byTheater.illyricum.contextSource,'https://topostext.org/place/435165USal');
 assert.match(byTheater.illyricum.description[0],/Salona.*fictional gameplay estimates/);
 assert.equal(byTheater.media.contextSource,'https://www.iranicaonline.org/articles/ecbatana/');
 assert.match(byTheater.media.description[0],/Ecbatana.*fictional gameplay assumptions/);
 for(const site of sites){assert.equal(site.historical,false);assert.equal(site.spatialAccuracy,'fictional_approximate_point');assert.equal(site.maxFootholdLevel,site.theater==='media'?0:1)}
});

test('regional weights vary seeded polity, village, and wilderness density without fixing any one opening',()=>{
 const polities=new Set(LOCAL_GENERATION_SITES.map(site=>site.theater)),villages=new Set(INDEPENDENT_VILLAGE_SITES.map(site=>site.theater)),wilderness=new Set(WILDERNESS_SITES.map(site=>site.theater)),nomads=new Set(NOMADIC_RANGES.flatMap(range=>range.camps.map(camp=>camp.theater)));
 const hits={political:{},village:{},wilderness:{}},counts={political:new Set(),village:new Set(),nomad:new Set(),wilderness:new Set()};
 const polityTypes=Object.fromEntries(['city_state','microstate','tribe','strongman'].map(type=>[type,new Set()]));
 for(let seed=1;seed<=512;seed++){
  const powers=generatedLocalPolities(seed,'standard',polities),hamlets=generatedIndependentVillages(seed,'standard',villages),camps=generatedNomadicCommunities(seed,'hard',nomads),wilds=generatedWildernessSites(seed,wilderness);
  counts.political.add(powers.length);counts.village.add(hamlets.length);counts.nomad.add(camps.length);counts.wilderness.add(wilds.length);
  for(const [type,totals] of Object.entries(polityTypes))totals.add(powers.filter(power=>power.type===type).length);
  for(const entity of powers)hits.political[entity.theater]=(hits.political[entity.theater]||0)+1;
  for(const entity of hamlets)hits.village[entity.theater]=(hits.village[entity.theater]||0)+1;
  for(const entity of wilds)hits.wilderness[entity.theater]=(hits.wilderness[entity.theater]||0)+1;
 }
 for(const values of Object.values(counts))assert.equal(values.size,2,'neighboring seeds must sample both values in each count band');
 for(const [type,values] of Object.entries(polityTypes)){if(type==='city_state')assert.ok(values.has(1),'every campaign needs a playable city');else assert.ok(values.has(0),`${type} must be absent in some standard campaigns`);assert.ok([...values].some(value=>value>=2),`${type} must have multiple sites in other campaigns`)}
 assert.ok(hits.political.sicilia>hits.political.africa*1.4);
 assert.ok(hits.village.achaia>hits.village.media*1.5);
 assert.ok(hits.wilderness.egyptUpper>hits.wilderness.hispaniaN);
 for(const theater of new Set([...polities,...villages,...wilderness])){
  const profile=LOCAL_REGION_PROFILES[theater];
  for(const key of ['political','village','nomad','wilderness','population','food','trade','city_state','microstate','tribe','strongman'])assert.ok(profile[key]>=.3&&profile[key]<=2,`${theater} ${key}`);
 }
});

test('plausible local power types vary by seed and stay stable across difficulty and saves',()=>{
 for(const candidate of LOCAL_GENERATION_SITES.filter(site=>site.eligibleTypes&&!site.minDifficulty)){
  const seen=new Set(),available=new Set([candidate.theater]);
  for(let seed=1;seed<=128;seed++){
   const first=generatedLocalPolities(seed,'travel',available)[0],harder=generatedLocalPolities(seed,'expert',available)[0];
   assert.ok(candidate.eligibleTypes.includes(first.type));
   assert.equal(first.type,harder.type,`${candidate.theater} ${seed}`);
   assert.equal(first.id,harder.id);
   assert.equal(first.government,first.type==='strongman'?'personal_following':first.type==='city_state'?'civic_council':first.type==='tribe'?'tribal_assembly':'local_dynasty');
   assert.equal(Boolean(first.civicOfficers),first.type!=='strongman');
   seen.add(first.type);
  }
  assert.deepEqual([...seen].sort(),[...candidate.eligibleTypes].sort(),candidate.theater);
 }
 const base=start('expert',41),saved=upgradeSave(structuredClone(base));
 assert.deepEqual(generated(saved).map(entity=>[entity.id,entity.type]),generated(base).map(entity=>[entity.id,entity.type]));
});

test('fictional local names vary by seed and broad theater without repeating one global style',()=>{
 const theaters=['hispaniaN','achaia','syria','numidia'];
 const samples=theaters.map(theater=>new Set(Array.from({length:128},(_,seed)=>generatedLocalPolities(seed+1,'standard',new Set([theater]))[0].name[0].split(' ')[0])));
 const leaders=theaters.map(theater=>new Set(Array.from({length:128},(_,seed)=>generatedLocalPolities(seed+1,'standard',new Set([theater]))[0].ruler.name[0].split(' ').at(-1))));
 for(const names of samples)assert.ok(names.size>=9);
 for(let i=0;i<samples.length;i++)for(let j=i+1;j<samples.length;j++)assert.equal([...samples[i]].filter(name=>samples[j].has(name)).length,0);
 for(const names of leaders)assert.ok(names.size>=8);
 for(let i=0;i<leaders.length;i++)for(let j=i+1;j<leaders.length;j++)assert.equal([...leaders[i]].filter(name=>leaders[j].has(name)).length,0);
});

test('one seeded microstate never weakens when difficulty rises',()=>{
 const modes=['travel','beginner','standard','hard','expert'];
 for(let seed=1;seed<=64;seed++){
  let previous=null;
  for(const mode of modes){
   const polity=generatedLocalPolities(seed,mode,new Set(['syria'])).find(entity=>entity.id==='generated:syria');
   assert.equal(polity.type,'microstate');
   if(previous)for(const key of ['population','militia','treasury','food','fort','strategy'])assert.ok(polity[key]>=previous[key],`${seed}: ${mode} ${key}`);
   previous=polity;
  }
 }
});

test('all regional notes use the authored catalogue without fixing a court, camp or village in every game',()=>{
 const ids=new Set([...LOCAL_GENERATION_SITES,...INDEPENDENT_VILLAGE_SITES,...WILDERNESS_SITES,...NOMADIC_RANGES.flatMap(r=>r.camps)].map(r=>r.theater));
 const catalog=[
  ...LOCAL_GENERATION_SITES.map(r=>['generated:'+(r.id||r.theater),r]),
  ...INDEPENDENT_VILLAGE_SITES.map(r=>['generated-independent-village:'+r.theater,r]),
  ...NOMADIC_RANGES.map(r=>['generated-nomad:'+r.id,r]),
  ...WILDERNESS_SITES.map(r=>['generated-wilderness:'+r.theater,r])
 ];
 const count=new Map(catalog.map(([id])=>[id,0]));
 assert.equal(count.size,catalog.length);
 const records=new Map(catalog);
 for(const [,site] of catalog){
  assert.match(site.contextSource,/^https:\/\//);
  assert.equal(site.geographicContext.length,2);
  if(site.contextSource==='https://topostext.org/work/144'){
   assert.match(site.geographicContext[0],/Strabo, Geography \d+\.\d+\.\d+/);
   assert.match(site.geographicContext[0],/fictional/i);
   assert.match(site.geographicContext[1],/斯特拉波《地理志》.*架空/);
  }
 }
 for(let seed=1;seed<=512;seed++){
  const generated=[...generatedLocalPolities(seed,'expert',ids),...generatedIndependentVillages(seed,'expert',ids),
   ...generatedNomadicCommunities(seed,'expert',ids),...generatedWildernessSites(seed,ids)];
  assert.equal(new Set(generated.map(e=>e.id)).size,generated.length);
  for(const e of generated){
   const site=records.get(e.id);
   assert.ok(site,e.id);
   assert.equal(e.historical,false);
   assert.deepEqual(e.description,site.geographicContext);
   count.set(e.id,count.get(e.id)+1);
   if(count.get(e.id)>1)continue;
   const copy=JSON.parse(JSON.stringify(e));
   copy.contextSource='https://example.invalid/edited-save';
   if(e.proceduralNomad)copy.theater=e.seasonalRange[1].theater;
   assert.equal(regionalSource(copy),site.contextSource);
   assert.equal(regionalSource({...copy,id:'unknown'}),null);
  }
 }
 for(const [id,n] of count){
  assert.ok(n>0,id+' was never selected');
  if(!id.startsWith('generated-wilderness:'))assert.ok(n<512,id+' was fixed');
 }
});

test('Hexi and Shanshan villages vary independently within the existing village budget',()=>{
 const theaters=new Set(INDEPENDENT_VILLAGE_SITES.map(site=>site.theater));
 const samples={hanHexi:[],shanshanOasis:[]};
 for(let seed=1;seed<=512;seed++){
  const all=generatedIndependentVillages(seed,'expert',theaters);
  const [min,max]=VILLAGE_GENERATION_BANDS.expert;
  assert.ok(all.length>=min&&all.length<=max);
  for(const entity of all)samples[entity.theater]?.push(entity);
 }
 for(const [theater,rows] of Object.entries(samples)){
  assert.ok(rows.length>10&&rows.length<256);
  assert.ok(new Set(rows.map(row=>row.name[0])).size>=8);
  assert.ok(new Set(rows.map(row=>row.village.leader[0])).size>=5);
  const site=INDEPENDENT_VILLAGE_SITES.find(candidate=>candidate.theater===theater);
  assert.match(site.contextSource,/^https:\/\/(idp\.bl\.uk|en\.unesco\.org)\//);
  for(const entity of rows){
   assert.equal(entity.historical,false);
   assert.equal(entity.spatialAccuracy,'fictional_approximate_point');
   assert.deepEqual(entity.description,site.geographicContext);
   assert.equal(entity.village.specialty[0],theater==='hanHexi'?'grain':'pastoral food');
   assert.ok(entity.village.foodProduction>entity.village.foodNeed);
  }
 }
});

test('Han can buy only its own oasis surplus and retains an unidentified Shanshan frontier after reload',()=>{
 // Seed 69 draws both oases from the expanded pool and leaves two units for purchase.
 const state=configureStartingDifficulty(newGame('han'),'expert',false,{localSeed:69});
 const hexi=independentVillages(state).find(site=>site.theater==='hanHexi');
 const shanshan=independentVillages(state).find(site=>site.theater==='shanshanOasis');
 for(const [site,owner,level] of [[hexi,'han',5],[shanshan,'shanshan',1]]){
  assert.equal(site.controller,owner);
  assert.equal(site.legalSovereign,owner);
  assert.equal(localDiscoveryLevel(state,'han',site.id),level);
  assert.equal(localDiscoveryLevel(state,'caesar',site.id),0);
 }
 const before={...state.factions.han},stock=hexi.village.storedFood;
 assert.equal(takeVillageFood(state,shanshan.id,'han').reason,'control');
 const purchase=takeVillageFood(state,hexi.id,'han');
 assert.ok(purchase.ok);
 assert.equal(state.factions.han.food,before.food+purchase.food);
 assert.equal(state.factions.han.treasury,before.treasury-purchase.treasury);
 assert.equal(hexi.village.storedFood,stock-purchase.food);
 assert.ok(hexi.village.storedFood>=2*hexi.village.foodNeed);
 const restored=upgradeSave(JSON.parse(JSON.stringify(state)));
 assert.equal(localDiscoveryLevel(restored,'han',shanshan.id),1);
 for(const site of [hexi,shanshan]){
  const saved=independentVillages(restored).find(item=>item.id===site.id);
  assert.deepEqual(saved.village,site.village);
  assert.deepEqual(saved.name,site.name);
  assert.equal(saved.legalSovereign,site.legalSovereign);
 }
});

test('seeded independent villages gain bounded people, food and wealth with difficulty',()=>{
 const sites=new Set(INDEPENDENT_VILLAGE_SITES.map(site=>site.theater));
 for(const seed of [1,42,87,305419896]){
  const previous=new Map();let count=0;
  for(const mode of ['travel','beginner','standard','hard','expert']){
   const villages=generatedIndependentVillages(seed,mode,sites);
   assert.ok(villages.length>=count);
   count=villages.length;
   for(const village of villages){
    const prior=previous.get(village.id);
    if(prior){
     assert.deepEqual(village.name,prior.name);
     assert.ok(village.village.population>=prior.village.population);
     assert.ok(village.village.storedFood>=prior.village.storedFood);
     assert.ok(village.village.foodProduction>=prior.village.foodProduction);
     assert.ok(village.treasury>=prior.treasury);
    }
    assert.ok(village.treasury>=2);
    assert.ok(village.village.storedFood<=12,'local storage remains finite');
    assert.ok(village.village.storedFood>=village.village.foodNeed*2,'civilian food reserve is protected');
    assert.ok(village.village.foodProduction>village.village.foodNeed,'opening production feeds residents');
    assert.equal(village.food,village.village.storedFood);
    previous.set(village.id,village);
   }
  }
 }
});

test('independent village food varies by seed within a bounded local surplus',()=>{
 const available=new Set(['achaia']),reserves=new Set(),surpluses=new Set();
 for(let seed=1;seed<=128;seed++){
  const village=generatedIndependentVillages(seed,'standard',available)[0];
  const {foodNeed,foodProduction,storedFood}=village.village;
  reserves.add(storedFood-foodNeed*2);surpluses.add(foodProduction-foodNeed);
  assert.ok(storedFood>=foodNeed*2&&storedFood<=12);
  assert.ok(foodProduction>foodNeed&&foodProduction<=foodNeed+3);
 }
 assert.ok(reserves.size>=3,'different campaigns draw different safe starting reserves');
 assert.ok(surpluses.size>=2,'different campaigns draw different annual food yields');
});

test('strongman dependent villages draw bounded local resources without weakening at higher difficulty',()=>{
 const reserves=new Set(),surpluses=new Set(),treasuries=new Set();
 for(let seed=1;seed<=48;seed++){
  const previous=new Map();
  for(const mode of ['travel','beginner','standard','hard','expert']){
   for(const village of villages(start(mode,seed))){
    const v=village.village,prior=previous.get(village.id);
    assert.ok(v.population>=350&&v.population<=1200);
    assert.ok(v.storedFood>=v.foodNeed*2&&v.storedFood<=12);
    assert.ok(v.foodProduction>=v.foodNeed+1&&v.foodProduction<=v.foodNeed+2);
    assert.ok(village.treasury>=1&&village.treasury<=4);
    assert.equal(village.food,v.storedFood);
    assert.ok(v.satisfaction>=55&&v.satisfaction<=75);
    assert.ok(v.security>=50&&v.security<=70);
    assert.ok(v.marketAccess>=35&&v.marketAccess<=65);
    if(prior)for(const key of ['population','storedFood','foodProduction','treasury']){
     const current=key==='treasury'?village[key]:v[key],before=key==='treasury'?prior[key]:prior.village[key];
     assert.ok(current>=before,`${village.id} ${key} fell at ${mode}`);
    }
    previous.set(village.id,village);
    if(mode==='expert'){
     reserves.add(v.storedFood-v.foodNeed*2);
     surpluses.add(v.foodProduction-v.foodNeed);
     treasuries.add(village.treasury);
    }
   }
  }
 }
 assert.ok(reserves.size>=3&&surpluses.size===2&&treasuries.size>=2);
});

test('city hinterland villages are seeded, bounded, and grow with difficulty without annexing a theater',()=>{
 const modes=['travel','beginner','standard','hard','expert'];
 const counts=Object.fromEntries(modes.map(mode=>[mode,new Set()]));
 for(let seed=1;seed<=48;seed++){
  let previous=new Map();
  for(const mode of modes){
   const state=start(mode,seed),cities=state.regions.flatMap(region=>region.localEntities||[]).filter(entity=>entity.type==='city_state'&&entity.controller===entity.id);
   const samples=generatedCityHinterlands(seed,mode,cities,state.year),villageSites=cityVillages(state);
   assert.equal(villageSites.length,samples.length);
   assert.equal(state.world.localGeneration.cityVillageCount,samples.length);
   assert.equal(state.world.localGeneration.version,5);
   assert.equal(new Set(villageSites.map(site=>site.name[0])).size,villageSites.length);
   counts[mode].add(villageSites.filter(site=>site.sponsor==='massilia').length);
   for(const village of villageSites){
    const city=localEntity(state,village.sponsor),region=state.regions.find(item=>item.id===village.theater),prior=previous.get(village.id);
    assert.equal(city?.type,'city_state');assert.equal(village.controller,city.id);assert.equal(village.legalSovereign,city.id);
    assert.equal(village.lastHostOwner,region.owner);assert.equal(village.lastPatronController,city.id);
    assert.equal(village.historical,false);assert.equal(village.spatialAccuracy,'fictional_approximate_point');
    assert.ok(village.village.population>=100&&village.village.population<=city.population);
    assert.ok(village.village.storedFood>=village.village.foodNeed*2&&village.village.storedFood<=12);
    assert.ok(village.village.foodProduction>village.village.foodNeed);
    assert.ok(village.militia<=village.village.population/4);
    if(prior)for(const key of ['population','foodProduction','storedFood'])assert.ok(village.village[key]>=prior.village[key],`${village.id} ${key} fell at ${mode}`);
    if(prior)for(const key of ['treasury','militia'])assert.ok(village[key]>=prior[key],`${village.id} ${key} fell at ${mode}`);
   }
   for(const id of previous.keys())assert.ok(villageSites.some(site=>site.id===id),`${id} disappeared at ${mode}`);
   previous=new Map(villageSites.map(site=>[site.id,site]));
   assert.equal(inspectState(state).filter(f=>['invalid-local-controller','invalid-generated-city-village','invalid-generated-city-village-count'].includes(f.code)).length,0);
  }
 }
 assert.ok(counts.travel.has(0)&&counts.travel.has(1));
 assert.ok(counts.expert.has(1)&&counts.expert.has(2));
 assert.deepEqual(CITY_HINTERLAND_CHANCES.expert,[1,.7]);
 const original=start('expert',9),saved=upgradeSave(structuredClone(original));
 assert.deepEqual(cityVillages(saved),cityVillages(original));
 const legacy=newGame('caesar');assert.equal(cityVillages(upgradeSave(structuredClone(legacy))).length,0);
});

test('each court and seasonal range draws strictly rising forces and reserves for the same seed and site',()=>{
 const theaters=new Set([...LOCAL_GENERATION_SITES.map(s=>s.theater),...NOMADIC_RANGES.flatMap(r=>r.camps.map(c=>c.theater))]);
 const fields=['population','militia','treasury','food'],kinds=new Set();
 for(let i=0;i<160;i++){
  const seed=Math.imul(i,2654435761)>>>0,previous=new Map();
  for(const [mode,band] of Object.entries(LOCAL_GENERATION_BANDS)){
   const rank=Object.keys(LOCAL_GENERATION_BANDS).indexOf(mode);
   const courts=[...generatedLocalPolities(seed,mode,theaters),...generatedNomadicCommunities(seed,mode,theaters)];
   for(const court of courts){
    const old=previous.get(court.id),ratio=court.militia/court.population;
    assert.ok(ratio>=band.militia[0]&&ratio<=band.militia[1],court.id+' '+mode);
    assert.ok(court.treasury>=2+rank&&court.food>=4+rank);
    for(const key of fields){
     assert.ok(Number.isSafeInteger(court[key])&&court[key]>0);
     if(old)assert.ok(court[key]>old[key],court.id+' '+mode+' '+key);
    }
    if(old){assert.equal(court.type,old.type);kinds.add(court.type)}
    previous.set(court.id,court);
   }
  }
 }
 assert.deepEqual([...kinds].sort(),['city_state','microstate','nomadic','strongman','tribe']);
});

test('both ends of each frontier household range rise, even at sparsely settled Qiemo',()=>{
 const fields=['population','militia','food','treasury'],available=new Set(['qiemo']);
 let previous;
 for(const mode of Object.keys(LOCAL_GENERATION_BANDS)){
  const households=Array.from({length:256},(_,i)=>generatedLocalPolities(Math.imul(i,2654435761)>>>0,mode,available)[0]).filter(e=>e.type==='strongman');
  assert.ok(households.length>20);
  const ranges={};
  for(const k of fields){
   const values=households.map(h=>h[k]),min=Math.min(...values),max=Math.max(...values);
   assert.ok(max>min,mode+' still rolls '+k);
   if(previous)assert.ok(min>previous[k].min&&max>previous[k].max,mode+' '+k);
   ranges[k]={min,max};
  }
  previous=ranges;
 }
});

test('pre-rebalance frontier saves keep their actual stocks, population and militia, even below new floors',()=>{
 const state=start('expert',9);
 const chief=generated(state).find(t=>t.type==='strongman');
 assert.ok(chief);
 const old={population:400,militia:100,food:4,treasury:3};
 Object.assign(chief,old);
 const loaded=upgradeSave(JSON.parse(JSON.stringify(state)));
 for(const [key,value] of Object.entries(old))assert.equal(localEntity(loaded,chief.id)[key],value);
 assert.deepEqual(loaded.world.localGeneration,state.world.localGeneration);
});

test('difficulty raises generated polity counts and coherent population, militia and resource bands',()=>{
 const modes=['travel','beginner','standard','hard','expert'];
 for(const seed of [1,42,305419896,4000000000]){
  let previous=0,previousAnchor=null;const previousProfiles=new Map();let previousIds=new Set();
  for(const mode of modes){
   const s=start(mode,seed),entities=generated(s),band=LOCAL_GENERATION_BANDS[mode],anchor=s.regions.flatMap(r=>r.localEntities||[]).find(e=>e.id==='massilia');
   assert.ok(entities.length>=band.count[0]&&entities.length<=band.count[1]);assert.ok(entities.length>previous);previous=entities.length;
   assert.equal(s.world.localGeneration.count,entities.length);assert.equal(s.world.localGeneration.seed,seed);
   assert.equal(new Set(entities.map(e=>e.name[0])).size,entities.length);
   for(const id of previousIds)assert.ok(entities.some(entity=>entity.id===id),`${id} disappeared at ${mode}`);
   previousIds=new Set(entities.map(entity=>entity.id));
   assert.equal(new Set(entities.map(e=>e.ruler.name[0])).size,entities.length);
   for(const e of entities){assert.equal(e.historical,false);assert.equal(e.spatialAccuracy,'fictional_approximate_point');assert.equal(e.controller,e.id);assert.ok(e.population>=e.militia*4);assert.ok(e.food>0&&e.treasury>0);assert.ok(e.strategy>=band.skill[0]&&e.strategy<=band.skill[1]);assert.ok(s.regions.some(r=>r.id===e.theater&&r.localEntities.includes(e)));assert.equal(s.world.localRulers[e.ruler.id].polityId,e.id);assert.deepEqual(s.world.localRulers[e.ruler.id].name,e.ruler.name);assert.ok(s.year-s.world.localRulers[e.ruler.id].birthYear>=28);const prior=previousProfiles.get(e.id);if(prior)for(const key of ['population','militia','treasury','food','fort','strategy'])assert.ok(e[key]>=prior[key],`${e.id} ${key} fell at ${mode}`);previousProfiles.set(e.id,e)}
   assert.equal(villages(s).length,entities.filter(e=>e.type==='strongman').length);
   const independents=independentVillages(s),villageBand=VILLAGE_GENERATION_BANDS[mode];
   assert.ok(independents.length>=villageBand[0]&&independents.length<=villageBand[1]);
   assert.equal(s.world.localGeneration.independentVillageCount,independents.length);
   assert.equal(new Set(independents.map(v=>v.name[0])).size,independents.length);
   for(const v of independents){const host=s.regions.find(r=>r.id===v.theater);assert.equal(v.controller,host.owner);assert.equal(v.legalSovereign,host.owner);assert.equal(v.historical,false);assert.equal(v.spatialAccuracy,'fictional_approximate_point');assert.ok(v.village.population>=100);assert.ok(v.village.storedFood>=v.village.foodNeed*2);assert.ok(v.village.foodProduction>v.village.foodNeed)}
   for(const v of villages(s)){const chief=localEntity(s,v.sponsor),host=s.regions.find(r=>r.id===v.theater);assert.equal(v.controller,chief.id);assert.equal(v.legalSovereign,host.owner);assert.equal(chief.legalSovereign,host.owner);assert.equal(chief.claimedSovereignty,false);assert.ok(v.village.population<=chief.population);assert.ok(v.village.storedFood>=v.village.foodNeed*2);assert.deepEqual(v.village.leader,chief.ruler.name)}
   if(previousAnchor){assert.ok(anchor.population>previousAnchor.population);assert.ok(anchor.militia>previousAnchor.militia);assert.ok(anchor.treasury>previousAnchor.treasury);assert.ok(anchor.food>previousAnchor.food)}
   previousAnchor=anchor;
   assert.equal(inspectState(s).filter(f=>['invalid-generated-polity','invalid-generated-village','invalid-generated-village-count','invalid-independent-village-count','invalid-local-controller','invalid-local-generation','invalid-local-ruler-registry'].includes(f.code)).length,0);
  }
 }
});

test('campaigns vary by seed, replay the same seed, and keep all generated values through saves',()=>{
 const first=start('standard',71),again=start('standard',71),other=start('standard',72);
 assert.deepEqual(generated(first),generated(again));
 assert.notDeepEqual(generated(first).map(e=>e.name),generated(other).map(e=>e.name));
 assert.deepEqual(independentVillages(first),independentVillages(again));
 assert.notDeepEqual(independentVillages(first).map(e=>e.name),independentVillages(other).map(e=>e.name));
 const saved=upgradeSave(JSON.parse(JSON.stringify(first)));
 assert.deepEqual(generated(saved),generated(first));assert.deepEqual(saved.world.localGeneration,first.world.localGeneration);
 assert.deepEqual(villages(saved),villages(first));
 assert.deepEqual(independentVillages(saved),independentVillages(first));
 assert.deepEqual(saved.world.localRulers,first.world.localRulers);
 const legacy=newGame('caesar');const upgraded=upgradeSave(JSON.parse(JSON.stringify(legacy)));
 assert.equal(generated(upgraded).length,0);assert.equal(upgraded.world.localGeneration,undefined);
 assert.equal(independentVillages(upgraded).length,0);
 assert.equal(upgraded.world.localRulers['commagene-antiochus-i'].polityId,'commagene');
});

test('a generated independent village follows host control while retaining its legal title',()=>{
 const s=start('hard',9),village=independentVillages(s)[0],host=s.regions.find(region=>region.id===village.theater);
 const original=host.owner,conqueror=Object.keys(s.factions).find(id=>id!==original&&id!=='rebels');
 assert.equal(village.controller,original);
 host.owner=conqueror;
 advanceVillages(s);
 assert.equal(village.controller,conqueror);
 assert.equal(village.legalSovereign,original);
 assert.equal(village.administrativeStatus,'occupied');
 assert.equal(inspectState(s).filter(item=>['invalid-generated-village','invalid-local-controller','invalid-independent-village-count'].includes(item.code)).length,0);
});

test('higher council skill weighs local strength and nearby military pressure in negotiations',()=>{
 const s=start('expert',1),e=generated(s).find(entity=>entity.type==='city_state');
 e.strategy=1;e.treasury=40;
 const noPressure=localOfferChance(s,e,'caesar','protectorate');
 e.strategy=5;assert.ok(localOfferChance(s,e,'caesar','protectorate')<noPressure);
 s.armies.push({owner:'caesar',region:e.theater,men:e.militia*3,move:null});
 const underPressure=localOfferChance(s,e,'caesar','protectorate');
 assert.ok(underPressure>noPressure);
});

test('capable local councils spend their own reserves to mobilize under a stronger nearby army',()=>{
 const s=start('expert',9),e=generated(s)[0];e.strategy=5;e.treasury=Math.max(20,e.treasury);e.food=Math.max(10,e.food);
 const host=s.regions.find(region=>region.id===e.theater).owner,enemy=s.wars.find(war=>war.includes(host))?.find(actor=>actor!==host);
 assert.ok(enemy,'the fixture has a real enemy of the host');
 s.armies.push({owner:enemy,region:e.theater,men:e.militia*3,move:null});s.month=3;
 const before={militia:e.militia,treasury:e.treasury,food:e.food};advanceLocalEntities(s);
 assert.ok(e.militia>before.militia);assert.ok(e.militia<=Math.floor(e.population*.22));
 assert.equal(e.treasury,before.treasury-4);assert.equal(e.food,before.food-2);
 assert.deepEqual(e.lastMobilized,{year:s.year,month:3});
 const after={militia:e.militia,treasury:e.treasury,food:e.food};advanceLocalEntities(s);
 assert.deepEqual({militia:e.militia,treasury:e.treasury,food:e.food},after);
 e.strategy=1;advanceLocalEntities(s);
 assert.deepEqual({militia:e.militia,treasury:e.treasury,food:e.food},after);
});

test('local councils distinguish the host, a neutral visitor and an invited garrison from a hostile army',()=>{
 const s=start('expert',9),e=localEntity(s,'generated:narbo'),host=s.regions.find(region=>region.id===e.theater).owner;
 assert.ok(e);e.strategy=5;e.treasury=Math.max(20,e.treasury);e.food=Math.max(10,e.food);
 s.armies=s.armies.filter(army=>army.region!==e.theater);
 const visitor={id:'local-threat-fixture',owner:host,region:e.theater,men:e.militia*3,move:null};s.armies.push(visitor);
 const baseline=e.militia;
 s.month=3;advanceLocalEntities(s);assert.equal(e.militia,baseline,'host troops do not trigger local mobilization');
 visitor.owner='egypt';s.month=6;advanceLocalEntities(s);assert.equal(e.militia,baseline,'a neutral army in the broad theater is not assumed to besiege the site');
 visitor.owner='senate';e.access.senate=s.year*12+10;s.month=9;advanceLocalEntities(s);
 assert.equal(e.militia,baseline,'an invited garrison remains permitted despite the host war');
 s.month=12;advanceLocalEntities(s);
 assert.ok(e.militia>baseline,'expired local permission exposes a hostile army');
 assert.deepEqual(e.lastMobilized,{year:s.year,month:12});
});

test('a well funded council can improve its fort once in a quiet year',()=>{
 const s=start('expert',9),e=generated(s)[0];s.armies=s.armies.filter(army=>army.region!==e.theater);
 e.strategy=5;e.fort=1;e.treasury=30;e.food=10;s.month=12;
 advanceLocalEntities(s);assert.equal(e.fort,2);assert.equal(e.treasury,18);assert.equal(e.food,8);
 advanceLocalEntities(s);assert.equal(e.fort,2);assert.equal(e.treasury,18);assert.equal(e.food,8);
});

test('a generated ruler stays identified in the saved outcome and the player receives one delayed envoy report',()=>{
 const s=start('expert',9),e=localEntity(s,'generated:narbo');
 assert.ok(e?.ruler?.name?.[0]);
 assert.equal(offerLocalContact(s,e.id,'caesar','access').ok,true);
 assert.equal(receivedMail(s).filter(m=>m.context?.kind==='local_contact_result').length,0);
 for(let n=0;n<2;n++){s.month++;advanceLocalEntities(s)}
 const result=receivedMail(s).filter(m=>m.context?.kind==='local_contact_result');
 assert.equal(result.length,1);assert.equal(result[0].context.polityId,e.id);
 assert.deepEqual(result[0].context.rulerName,e.ruler.name);
 assert.ok(result[0].body[0].includes(e.ruler.name[0]));
 assert.equal(result[0].context.accepted,e.lastOutcome.accepted);
 assert.equal(e.lastOutcome.mailId,result[0].id);
 assert.equal(replyToLetter(s,result[0].id,'acknowledge',{}).ok,true);
 assert.equal(result[0].responses[0].choice,'acknowledge');
 const saved=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(receivedMail(saved).filter(m=>m.context?.kind==='local_contact_result'),result);
 advanceLocalEntities(saved);
 assert.equal(receivedMail(saved).filter(m=>m.context?.kind==='local_contact_result').length,1);
 assert.equal(inspectState(saved).filter(f=>f.code==='invalid-local-ruler-registry').length,0);
});

test('a strongman draws only civilian surplus once each quarter and keeps a separate legal title',()=>{
 const s=start('standard',9),chief=generated(s).find(e=>e.type==='strongman'),village=localEntity(s,`generated-village:${chief.theater}`);
 assert.ok(chief&&village);s.month=3;
 village.village.storedFood=village.village.foodNeed*2+1;
 const food=chief.food,satisfaction=village.village.satisfaction;
 advanceLocalEntities(s);assert.equal(chief.food,food+1);assert.equal(village.village.storedFood,village.village.foodNeed*2);assert.equal(village.village.satisfaction,satisfaction-1);
 advanceLocalEntities(s);assert.equal(chief.food,food+1);assert.equal(village.village.storedFood,village.village.foodNeed*2);
 advanceVillages(s);assert.equal(village.controller,chief.id);
 assert.notEqual(chief.legalSovereign,chief.id);assert.equal(chief.claimedSovereignty,false);
 assert.equal(inspectState(s).filter(f=>f.code.startsWith('invalid-generated')||f.code==='invalid-local-controller').length,0);
});

test('service is delayed, costs treasury, and never annexes the chief or village',()=>{
 const s=start('standard',9),chief=generated(s).find(e=>e.type==='strongman'),village=localEntity(s,`generated-village:${chief.theater}`);
 const actor=s.regions.find(r=>r.id===chief.theater).owner,legal=chief.legalSovereign,before=s.factions[actor].treasury;
 assert.equal(offerLocalContact(s,chief.id,actor,'protectorate').ok,false);
 assert.equal(offerLocalContact(s,chief.id,actor,'service').ok,true);
 assert.equal(s.factions[actor].treasury,before-12);
 assert.equal(chief.pending.remaining,2);
 advanceLocalEntities(s);assert.equal(chief.pending.remaining,1);
 advanceLocalEntities(s);assert.equal(chief.pending,null);
 assert.equal(chief.controller,chief.id);assert.equal(village.controller,chief.id);assert.equal(chief.legalSovereign,legal);assert.equal(village.legalSovereign,legal);
 assert.equal(chief.allegiance,chief.lastOutcome.accepted?actor:null);
 const saved=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(localEntity(saved,chief.id),chief);assert.deepEqual(localEntity(saved,village.id),village);
});

test('a loyal local chief reaches the court after a paid escort and becomes an eligible named candidate',()=>{
 const s=start('hard',9),chief=generated(s).find(entity=>entity.type==='strongman'&&s.regions.find(region=>region.id===entity.theater).owner==='caesar'),actor='caesar',village=localEntity(s,`generated-village:${chief.theater}`);
 assert.equal(localCareerQuote(s,chief.id,actor).reason,'authority');
 chief.seed=0;assert.equal(offerLocalContact(s,chief.id,actor,'service').ok,true);advanceLocalEntities(s);advanceLocalEntities(s);
 assert.equal(chief.allegiance,actor);assert.equal(localCareerQuote(s,chief.id,actor).ok,true);
 const treasury=s.factions[actor].treasury;assert.equal(inviteLocalCareer(s,chief.id,actor).ok,true);assert.equal(s.factions[actor].treasury,treasury-6);
 advanceLocalEntities(s);assert.equal(chief.careerMission.remaining,2,'a second settlement in the dispatch month cannot shorten the escort');
 s.month++;advanceLocalEntities(s);assert.equal(chief.careerMission.remaining,1);
 s.month++;advanceLocalEntities(s);const id=chief.careerPersonId;
 assert.ok(id?.startsWith('fictional:'));assert.equal(s.world.characters[id].localOrigin,chief.id);assert.deepEqual(s.world.dynasties.catalog[id].name,chief.ruler.name);
 assert.ok(officeCandidates(s,actor,'administration').includes(id));assert.equal(chief.controller,chief.id);assert.equal(village.controller,chief.id);assert.equal(chief.legalSovereign,actor);
 assert.ok(initializeCursus(s).talents.some(talent=>talent.id===id&&talent.source==='local strongman invitation'));
 assert.equal(inspectState(s).filter(item=>item.code==='invalid-strongman-career').length,0);
 const saved=upgradeSave(JSON.parse(JSON.stringify(s)));assert.equal(localEntity(saved,chief.id).careerPersonId,id);assert.ok(initializeCursus(saved).talents.some(talent=>talent.id===id));assert.equal(inspectState(saved).filter(item=>item.code==='invalid-strongman-career').length,0);
 assert.equal(localCareerQuote(saved,chief.id,actor).reason,'already_recruited');
 const appointed=upgradeSave(JSON.parse(JSON.stringify(saved))),appointedChief=localEntity(appointed,chief.id),beforeOffice=strongmanNetwork(appointed,appointedChief);
 assert.equal(beforeOffice.factors.appointment,false);assert.equal(appointOffice(appointed,'administration',id,actor).ok,true);
 const inOffice=strongmanNetwork(appointed,appointedChief);assert.equal(inOffice.factors.appointment,true);assert.equal(inOffice.strength,beforeOffice.strength+1);assert.equal(inOffice.influence,beforeOffice.influence);
 const appointmentHost=appointed.regions.find(region=>region.id===appointedChief.theater);appointmentHost.owner='senate';assert.equal(strongmanNetwork(appointed,appointedChief).factors.appointment,false,'a court office cannot support a chief after that court loses the host theater');appointmentHost.owner=actor;
 const spouse=createFictionalPerson(appointed,{name:['Local court partner','地方宫廷伴侣'],faction:actor,birthYear:appointed.year-34,location:chief.theater});
 appointed.world.dynasties.seed=0;assert.equal(proposeMarriage(appointed,id,spouse).ok,true);
 const family=strongmanNetwork(appointed,appointedChief);assert.equal(family.factors.family,true);assert.equal(family.strength,inOffice.strength+1);
 const familySaved=upgradeSave(JSON.parse(JSON.stringify(appointed)));assert.equal(strongmanNetwork(familySaved,localEntity(familySaved,chief.id)).factors.family,true);
 appointed.month=12;advanceLocalEntities(appointed);assert.equal(appointedChief.influence,Math.min(100,beforeOffice.influence+Math.max(-8,Math.min(8,family.strength*2-5))));
 appointed.world.characters[spouse].alive=false;assert.equal(strongmanNetwork(appointed,appointedChief).factors.family,false);
 const child=createFictionalPerson(appointed,{name:['Local household child','地方家族子女'],faction:actor,birthYear:appointed.year,parents:[id,spouse],location:chief.theater});
 assert.ok(appointed.world.characters[id].children.includes(child));assert.equal(strongmanNetwork(appointed,appointedChief).factors.family,false);
 appointed.year+=18;assert.equal(strongmanNetwork(appointed,appointedChief).factors.family,true);
 appointed.world.characters[id].faction='senate';reconcileLocalCareers(appointed);assert.equal(strongmanNetwork(appointed,appointedChief).factors.appointment,false);
 const departed=upgradeSave(JSON.parse(JSON.stringify(saved))),defector=localEntity(departed,chief.id),departedInfluence=defector.influence;
 departed.world.characters[id].faction='senate';reconcileLocalCareers(departed);
 assert.equal(defector.allegiance,null);assert.deepEqual(defector.lastCareerDepartureAt,{year:departed.year,month:departed.month});assert.equal(defector.influence,Math.max(0,departedInfluence-10));
 assert.equal(inspectState(departed).filter(item=>item.code==='invalid-strongman-career').length,0);
 const departedSave=upgradeSave(JSON.parse(JSON.stringify(departed)));assert.equal(localEntity(departedSave,chief.id).influence,defector.influence,'departure repair is idempotent');
 const influence=localEntity(saved,chief.id).influence;
 saved.world.characters[id].alive=false;saved.world.characters[id].health='deceased';saved.world.characters[id].deathYear=saved.year;saved.world.characters[id].deathMonth=saved.month;
 reconcileLocalCareers(saved);assert.equal(saved.world.localRulers[chief.ruler.id].alive,false);assert.equal(localEntity(saved,chief.id).allegiance,null);assert.equal(localEntity(saved,chief.id).influence,Math.max(0,influence-20));
 assert.equal(localContactQuote(saved,chief.id,actor,'service').reason,'unavailable');assert.equal(inspectState(saved).filter(item=>item.code==='invalid-local-ruler-registry'||item.code==='invalid-strongman-career').length,0);
 const old=upgradeSave(JSON.parse(JSON.stringify(saved)));assert.equal(localEntity(old,chief.id).influence,localEntity(saved,chief.id).influence,'old-save repair is idempotent');
 saved.year++;saved.month=12;advanceLocalEntities(saved);assert.equal(localEntity(saved,chief.id).influence,Math.max(0,influence-20),'a deceased chief cannot accumulate influence at year end');
 assert.equal(localEntity(upgradeSave(JSON.parse(JSON.stringify(saved))),chief.id).influence,Math.max(0,influence-20),'archived personal influence survives save upgrade');
});

test('an adult local child can inherit a chief household without inheriting legal title or personal allegiance',()=>{
 const s=start('hard',9),chief=generated(s).find(entity=>entity.type==='strongman'&&s.regions.find(region=>region.id===entity.theater).owner==='caesar'),village=localEntity(s,`generated-village:${chief.theater}`);
 chief.seed=0;offerLocalContact(s,chief.id,'caesar','service');advanceLocalEntities(s);advanceLocalEntities(s);
 inviteLocalCareer(s,chief.id,'caesar');s.month++;advanceLocalEntities(s);s.month++;advanceLocalEntities(s);
 const formerId=chief.careerPersonId,formerRuler=chief.ruler.id,legal=chief.legalSovereign,control=chief.controller;
 recordLocalDiscovery(s,'senate',chief.id,3,'dated_foreign_report');assert.equal(localRulerKnown(s,'senate',chief),true);
 const minor=createFictionalPerson(s,{name:['Minor household child','未成年家族子女'],faction:'caesar',birthYear:s.year-12,parents:[formerId],location:chief.theater});
 const foreign=createFictionalPerson(s,{name:['Absent household child','外地家族子女'],faction:'senate',birthYear:s.year-25,parents:[formerId],location:chief.theater});
 const adult=createFictionalPerson(s,{name:['Household successor','家族继承人'],faction:'caesar',birthYear:s.year-22,parents:[formerId],location:chief.theater});
 chief.recognizedBy='caesar';chief.titleRecognizedAt={year:s.year,month:s.month};
 const formerInfluence=chief.influence,person=s.world.characters[formerId];person.alive=false;person.health='deceased';person.deathYear=s.year;person.deathMonth=s.month;
 reconcileLocalCareers(s);
 assert.equal(s.world.localRulers[formerRuler].alive,false);assert.equal(chief.careerPersonId,adult);assert.notEqual(chief.careerPersonId,minor);assert.notEqual(chief.careerPersonId,foreign);
 assert.equal(chief.ruler.name[0],'Household successor');assert.equal(s.world.localRulers[chief.ruler.id].alive,true);assert.equal(s.world.characters[adult].localOrigin,chief.id);
 assert.equal(chief.allegiance,null);assert.equal(chief.recognizedBy,null);assert.equal(chief.controller,control);assert.equal(chief.legalSovereign,legal);assert.equal(village.controller,chief.id);assert.deepEqual(village.village.leader,chief.ruler.name);
 assert.equal(localRulerKnown(s,'senate',chief),false,'old foreign report cannot identify a new heir');
 assert.equal(recordLocalDiscovery(s,'senate',chief.id,3,'new_dated_report'),true);assert.equal(localRulerKnown(s,'senate',chief),true);
 assert.ok(chief.influence>=0&&chief.influence<formerInfluence);assert.equal(chief.lastSuccession.predecessor.id,formerRuler);
 assert.equal(inspectState(s).filter(item=>['invalid-local-ruler-registry','invalid-strongman-career'].includes(item.code)).length,0);
 const saved=upgradeSave(JSON.parse(JSON.stringify(s))),inherited=localEntity(saved,chief.id);assert.equal(inherited.careerPersonId,adult);assert.deepEqual(inherited.lastSuccession,chief.lastSuccession);
 reconcileLocalCareers(saved);assert.equal(localEntity(saved,chief.id).careerPersonId,adult,'save repair must not repeat succession');
});

function independenceFixture(seed){
 const s=start('hard',9),chief=generated(s).find(entity=>entity.type==='strongman'&&s.regions.find(region=>region.id===entity.theater).owner==='caesar');
 const village=localEntity(s,`generated-village:${chief.theater}`);
 chief.ruler.personality='ambitious';chief.strategy=5;chief.influence=90;chief.population=Math.max(chief.population,2400);
 chief.militia=400;chief.treasury=30;chief.food=20;chief.seed=seed;
 village.village.agriculture=1;village.village.market=1;village.village.road=1;village.village.marketAccess=80;
 village.village.satisfaction=70;village.village.security=70;village.village.storedFood=20;
 s.factions.caesar.stability=30;
 return {s,chief,village};
}

test('an ambitious chief may fail a costly independence bid without creating a faction',()=>{
 const {s,chief,village}=independenceFixture(4000),legal=chief.legalSovereign;
 const assessment=strongmanIndependenceAssessment(s,chief);assert.equal(assessment.ready,true);assert.ok(assessment.chance<.7);
 const result=attemptStrongmanIndependence(s,chief);assert.equal(result.ok,true);assert.equal(result.succeeded,false);
 assert.equal(s.factions[chief.id],undefined);assert.equal(chief.independentFactionId,undefined);assert.equal(chief.legalSovereign,legal);
 assert.equal(chief.treasury,24);assert.equal(chief.food,18);assert.equal(village.village.satisfaction,65);assert.equal(chief.influence,82);
 assert.equal(attemptStrongmanIndependence(s,chief).ok,false,'a failed bid cannot be retried in the same turn');
 assert.ok(s.mail.messages.some(letter=>letter.context?.kind==='strongman_independence'&&letter.context.succeeded===false));
});

test('a successful local independence bid founds a bounded faction without annexing its host theater',()=>{
 const {s,chief,village}=independenceFixture(2000),host=s.regions.find(region=>region.id===chief.theater),legal=chief.legalSovereign;
 const militia=chief.militia,treasury=chief.treasury,food=chief.food;
 const result=attemptStrongmanIndependence(s,chief);assert.equal(result.ok,true);assert.equal(result.succeeded,true);assert.equal(result.factionId,chief.id);
 const faction=s.factions[chief.id],field=s.armies.find(army=>army.owner===chief.id);
 assert.ok(faction&&field&&field.men>0);assert.equal(field.men+chief.militia,militia);
 assert.equal(chief.treasury+faction.treasury,treasury-6);assert.equal(chief.food+faction.food,food-2);
 assert.equal(chief.independentFactionId,chief.id);assert.equal(chief.claimedSovereignty,true);assert.equal(chief.legalSovereign,legal);assert.equal(host.owner,legal);assert.equal(village.controller,chief.id);assert.equal(village.legalSovereign,legal);
 assert.equal(FACTIONS[chief.id].ruler[0],chief.ruler.name[0]);assert.ok(s.world.characters[chief.founderPersonId]);assert.ok(s.world.leadership[chief.id].includes(chief.founderPersonId));
 assert.equal(s.world.localPolityObjectives[chief.id].kind,'defend_local_domain');assert.ok(s.wars.some(war=>war.includes(chief.id)&&war.includes(legal)));
 assert.equal(localContactQuote(s,chief.id,'caesar','service').reason,'independent_court');assert.equal(strongmanIndependenceAssessment(s,chief).ready,false);
 assert.ok(s.mail.messages.some(letter=>letter.context?.kind==='strongman_independence'&&letter.context.succeeded===true));
 assert.equal(inspectState(s).filter(item=>['invalid-generated-polity','invalid-emergent-strongman'].includes(item.code)).length,0);
 delete FACTIONS[chief.id];const saved=upgradeSave(JSON.parse(JSON.stringify(s)));assert.equal(FACTIONS[chief.id].name[0],chief.name[0]);
 assert.equal(localEntity(saved,chief.id).independentFactionId,chief.id);assert.equal(inspectState(saved).filter(item=>['invalid-generated-polity','invalid-emergent-strongman'].includes(item.code)).length,0);
 const budget=strongmanFactionEconomy(saved,chief.id);assert.ok(budget&&budget.foodTransfer<=2);assert.ok(budget.village.storedFood-budget.foodTransfer>=budget.village.foodNeed*2);
 tick(saved);assert.ok(saved.factions[chief.id]);assert.equal(saved.regions.find(region=>region.id===chief.theater).owner,legal);
});

test('a seeded independence attempt enters the normal yearly turn and remains saveable for ten years',()=>{
 const {s,chief}=independenceFixture(2000),id=chief.id;
 s.month=8;tick(s);assert.equal(s.month,9);assert.equal(chief.lastIndependenceAttempt?.succeeded,true);
 const saved=upgradeSave(JSON.parse(JSON.stringify(s)));
 for(let month=0;month<120;month++)tick(saved);
 assert.ok(saved.factions[id]);assert.equal(localEntity(saved,id).independentFactionId,id);
 assert.ok(saved.factions[id].treasury>=-100&&saved.factions[id].food>=-100);
 assert.equal(inspectState(saved).filter(item=>item.severity==='fatal').length,0);
});

test('a founded household enters council rule when its chief dies without an eligible local heir',()=>{
 const {s,chief}=independenceFixture(2000),legal=chief.legalSovereign;
 assert.equal(attemptStrongmanIndependence(s,chief).succeeded,true);
 const founder=s.world.characters[chief.founderPersonId],oldRuler=chief.ruler.id;
 founder.alive=false;founder.health='deceased';founder.deathYear=s.year;founder.deathMonth=s.month;
 reconcileLocalCareers(s);
 assert.equal(s.world.localRulers[oldRuler].alive,false);
 assert.deepEqual(s.world.leadership[chief.id],[]);assert.equal(chief.independentLeaderPersonId,null);
 assert.deepEqual(FACTIONS[chief.id].ruler,['Household council','家族议事会']);
 assert.equal(s.regions.find(region=>region.id===chief.theater).owner,legal);
 const saved=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(saved.world.leadership[chief.id],[]);assert.deepEqual(FACTIONS[chief.id].ruler,['Household council','家族议事会']);
});

test('a founded household passes local rule only to an existing adult child present in the domain',()=>{
 const {s,chief,village}=independenceFixture(2000),legal=chief.legalSovereign;
 assert.equal(attemptStrongmanIndependence(s,chief).succeeded,true);
 const founderId=chief.founderPersonId,oldRuler=chief.ruler.id;
 createFictionalPerson(s,{name:['Absent child','外地子女'],faction:chief.id,birthYear:s.year-27,parents:[founderId],location:'roma'});
 createFictionalPerson(s,{name:['Minor child','未成年子女'],faction:chief.id,birthYear:s.year-12,parents:[founderId],location:chief.theater});
 const adult=createFictionalPerson(s,{name:['Local household heir','地方家族继承人'],faction:chief.id,birthYear:s.year-24,parents:[founderId],location:chief.theater});
 const founder=s.world.characters[founderId];founder.alive=false;founder.health='deceased';founder.deathYear=s.year;founder.deathMonth=s.month;
 reconcileLocalCareers(s);
 assert.equal(s.world.localRulers[oldRuler].alive,false);assert.equal(chief.independentLeaderPersonId,adult);
 assert.deepEqual(s.world.leadership[chief.id],[adult]);assert.equal(chief.ruler.name[0],'Local household heir');
 assert.deepEqual(village.village.leader,chief.ruler.name);assert.equal(FACTIONS[chief.id].ruler[0],'Local household heir');
 assert.equal(s.regions.find(region=>region.id===chief.theater).owner,legal);
 assert.equal(inspectState(s).filter(item=>item.severity==='fatal').length,0);
});

test('a funded armistice can reconcile an independent household without annexing its court or village',()=>{
 const {s,chief,village}=independenceFixture(2000),legal=chief.legalSovereign;
 assert.equal(attemptStrongmanIndependence(s,chief).succeeded,true);
 s.armies.push({id:'test-host-garrison',name:['Host garrison','宗主驻军'],owner:legal,region:chief.theater,men:6000,morale:70,skill:2,experience:0,commander:['Test','测试'],move:null,siege:null});
 const originalHost=s.factions[legal].treasury,originalCourt=s.factions[chief.id].treasury;
 assert.equal(strongmanReconciliationQuote(s,chief.id,legal).ok,true);
 assert.equal(offerStrongmanReconciliation(s,chief.id,legal).ok,true);
 assert.equal(s.factions[legal].treasury,originalHost-8);
 assert.equal(inspectState(s).filter(item=>item.code==='invalid-strongman-reconciliation').length,0);
 const forged=JSON.parse(JSON.stringify(s));localEntity(forged,chief.id).reconciliationOffer.escrow=500;
 assert.equal(inspectState(forged).filter(item=>item.code==='invalid-strongman-reconciliation').length,1);
 advanceLocalEntities(s);assert.equal(chief.reconciliationOffer.remaining,2,'the same month cannot advance the envoy');
 s.month++;advanceLocalEntities(s);assert.equal(chief.reconciliationOffer.remaining,1);
 s.month++;advanceLocalEntities(s);
 assert.equal(chief.lastReconciliation.accepted,true);assert.equal(chief.reconciledWith,legal);
 assert.equal(s.wars.some(war=>war.includes(chief.id)&&war.includes(legal)),false);
 assert.equal(s.factions[chief.id].treasury,originalCourt+5);
 assert.equal(s.world.localPolityObjectives[chief.id].kind,'hold_autonomous_court');
 assert.equal(s.regions.find(region=>region.id===chief.theater).owner,legal);assert.equal(chief.controller,chief.id);assert.equal(village.controller,chief.id);
 assert.equal(chief.allegiance,null);assert.equal(chief.legalSovereign,legal);
 assert.equal(localSiegeQuote(s,chief.id,'test-host-garrison',legal).reason,'not_at_war');
 assert.ok(s.mail.messages.some(letter=>letter.context?.kind==='strongman_reconciliation'&&letter.context.accepted));
 const saved=upgradeSave(JSON.parse(JSON.stringify(s)));assert.equal(saved.world.localPolityObjectives[chief.id].kind,'hold_autonomous_court');
 tick(saved);assert.equal(localEntity(saved,chief.id).reconciledWith,legal);
 assert.equal(inspectState(saved).filter(item=>item.severity==='fatal').length,0);
});

test('a refused or stale armistice returns its escrow and keeps the household polity distinct',()=>{
 for(const changedHost of [false,true]){
  const {s,chief}=independenceFixture(2000),legal=chief.legalSovereign;
  assert.equal(attemptStrongmanIndependence(s,chief).succeeded,true);
  for(const army of s.armies.filter(unit=>unit.owner===legal&&unit.region===chief.theater))army.region='roma';
  const before=s.factions[legal].treasury;
  assert.equal(offerStrongmanReconciliation(s,chief.id,legal).ok,true);
  if(changedHost)s.regions.find(region=>region.id===chief.theater).owner='senate';
  s.month++;advanceLocalEntities(s);s.month++;advanceLocalEntities(s);
  assert.equal(chief.lastReconciliation.accepted,false);
  assert.equal(s.factions[legal].treasury,before-3);
  assert.equal(s.wars.some(war=>war.includes(chief.id)&&war.includes(legal)),true);
  assert.ok(s.factions[chief.id]);assert.equal(chief.independentFactionId,chief.id);
  assert.equal(strongmanReconciliationQuote(s,chief.id,legal).ok,false);
 }
});

test('a chief cannot enter court after host control changes during the escort',()=>{
 const s=start('hard',9),chief=generated(s).find(entity=>entity.type==='strongman'&&s.regions.find(region=>region.id===entity.theater).owner==='caesar'),region=s.regions.find(item=>item.id===chief.theater);
 chief.seed=0;offerLocalContact(s,chief.id,'caesar','service');advanceLocalEntities(s);advanceLocalEntities(s);assert.equal(chief.allegiance,'caesar');
 inviteLocalCareer(s,chief.id,'caesar');s.month++;advanceLocalEntities(s);region.owner='senate';s.month++;advanceLocalEntities(s);
 assert.equal(chief.careerMission,null);assert.equal(chief.careerPersonId,undefined);assert.equal(chief.lastCareerOutcome.accepted,false);
 assert.ok(s.mail.messages.some(letter=>letter.context?.kind==='local_career_result'&&letter.context.polityId===chief.id&&letter.context.accepted===false));
});

test('a host court can recognize a chief title without gaining passage or village control',()=>{
 const s=start('hard',9),chief=generated(s).find(entity=>entity.type==='strongman'),village=localEntity(s,`generated-village:${chief.theater}`);
 const actor=s.regions.find(region=>region.id===chief.theater).owner,treasury=s.factions[actor].treasury;
 chief.seed=0;
 const before=localOfferChance(s,chief,actor,'service');
 assert.equal(offerLocalContact(s,chief.id,actor,'recognition').ok,true);
 assert.equal(s.factions[actor].treasury,treasury-8);
 assert.equal(chief.pending.remaining,2);
 advanceLocalEntities(s);advanceLocalEntities(s);
 assert.equal(chief.lastOutcome.accepted,true);
 assert.equal(chief.recognizedBy,actor);
 assert.deepEqual(chief.titleRecognizedAt,{year:s.year,month:s.month});
 assert.equal(chief.controller,chief.id);
 assert.equal(chief.allegiance,null);
 assert.equal(chief.access[actor],undefined);
 assert.equal(village.controller,chief.id);
 assert.equal(village.village.satisfaction,65);
 assert.ok(localOfferChance(s,chief,actor,'service')>before);
 assert.deepEqual(localEntity(upgradeSave(structuredClone(s)),chief.id).titleRecognizedAt,chief.titleRecognizedAt);
 assert.equal(inspectState(s).filter(item=>item.code==='invalid-local-recognition').length,0);
 chief.titleRecognizedAt.month=13;
 assert.ok(inspectState(s).some(item=>item.code==='invalid-local-recognition'));
});

test('hard nonplayer court initiates a paid title negotiation with a local chief',()=>{
 const s=configureStartingDifficulty(newGame('senate'),'hard',false,{localSeed:9});
 const chief=generated(s).find(entity=>entity.type==='strongman'&&s.regions.find(region=>region.id===entity.theater).owner==='caesar');
 assert.ok(chief);
 s.factions.caesar.treasury=100;
 tick(s);
 assert.equal(chief.pending?.proposal,'recognition');
 assert.equal(chief.pending?.actor,'caesar');
 assert.equal(s.factions.caesar.treasury<=92,true);
 assert.equal(chief.controller,chief.id);
});

test('a strongman gains bounded influence from actual village, retinue and patronage conditions',()=>{
 const s=start('hard',9),chief=generated(s).find(entity=>entity.type==='strongman');
 assert.ok(chief);const village=localEntity(s,`generated-village:${chief.theater}`).village;
 const before=strongmanNetwork(s,chief);
 assert.equal(chief.influence,before.influence);
 village.population=Math.max(700,village.population);village.agriculture=1;village.security=70;village.satisfaction=65;village.market=1;village.road=1;village.marketAccess=75;
 chief.treasury=20;chief.militia=Math.max(chief.militia,Math.ceil(chief.population*.1));
 const developed=strongmanNetwork(s,chief);assert.equal(developed.strength,5);assert.equal(developed.influence,before.influence);
 const chanceBeforeAnnual=localOfferChance(s,chief,s.regions.find(region=>region.id===chief.theater).owner,'service');
 s.month=12;advanceLocalEntities(s);const influence=chief.influence;assert.equal(influence,developed.influence+5);
 advanceLocalEntities(s);assert.equal(chief.influence,influence);
 chief.treasury=20; // Hold wealth constant; the same annual turn may separately fund a fort.
 assert.ok(localOfferChance(s,chief,s.regions.find(region=>region.id===chief.theater).owner,'service')<chanceBeforeAnnual);
 const restored=upgradeSave(structuredClone(s));assert.equal(localEntity(restored,chief.id).influence,influence);
 assert.equal(inspectState(restored).filter(item=>item.code==='invalid-strongman-network').length,0);
 const legacy=structuredClone(s);delete localEntity(legacy,chief.id).influence;delete localEntity(legacy,chief.id).lastNetworkAt;
 const expected=strongmanNetwork(legacy,localEntity(legacy,chief.id)).influence;
 const upgraded=upgradeSave(legacy);assert.equal(localEntity(upgraded,chief.id).influence,expected);
 assert.equal(inspectState(upgraded).filter(item=>item.code==='invalid-strongman-network').length,0);
 chief.controller=s.regions.find(region=>region.id===chief.theater).owner;s.year++;s.month=12;advanceLocalEntities(s);assert.equal(chief.influence,influence-8);
});

test('a strongman requests a local charter without gaining sovereignty or army passage',()=>{
 const s=start('hard',9),chief=generated(s).find(entity=>entity.type==='strongman'&&s.regions.find(region=>region.id===entity.theater).owner==='caesar');
 assert.ok(chief);chief.strategy=5;chief.treasury=10;chief.militia=Math.max(chief.militia,Math.ceil(chief.population*.1));
 const village=localEntity(s,`generated-village:${chief.theater}`),legal=chief.legalSovereign;
 s.month=4;advanceLocalEntities(s);
 const letter=s.mail.messages.find(mail=>mail.context?.kind==='strongman_charter_request'&&mail.context.polityId===chief.id);
 assert.ok(letter);assert.deepEqual(letter.senderName,chief.ruler.name);
 assert.deepEqual(chief.lastCharterPetitionAt,{year:s.year,month:4});
 letter.delivery='received';const cash=s.factions.caesar.treasury;
 s.factions.caesar.treasury=4;
 assert.equal(replyToLetter(s,letter.id,'grant_local_charter',{}).reason,'treasury');
 assert.equal(letter.responses.length,0);
 s.factions.caesar.treasury=cash;
 assert.equal(replyToLetter(s,letter.id,'grant_local_charter',{}).ok,true);
 assert.equal(s.factions.caesar.treasury,cash-5);
 assert.equal(chief.localCharter.active,true);
 assert.equal(chief.controller,chief.id);assert.equal(chief.legalSovereign,legal);assert.equal(chief.access.caesar,undefined);
 assert.equal(village.controller,chief.id);assert.equal(village.village.satisfaction,65);
 s.month=6;const paid=s.factions.caesar.treasury;advanceLocalEntities(s);
 assert.equal(s.factions.caesar.treasury,paid+2);assert.equal(chief.localCharter.arrears,0);
 advanceLocalEntities(s);assert.equal(s.factions.caesar.treasury,paid+2);
 const restored=upgradeSave(structuredClone(s));assert.deepEqual(localEntity(restored,chief.id).localCharter,chief.localCharter);
 assert.equal(inspectState(s).filter(item=>item.code==='invalid-local-charter').length,0);
 restored.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id===chief.id).localCharter.granted.month=13;
 assert.ok(inspectState(restored).some(item=>item.code==='invalid-local-charter'));
 s.month=12;chief.treasury=0;advanceLocalEntities(s);assert.equal(chief.localCharter.arrears,1);
 s.year++;s.month=6;advanceLocalEntities(s);assert.equal(chief.localCharter.active,false);assert.equal(chief.administrativeStatus,'personal_rule');
});

test('an old charter petition cannot be granted after the host theater changes hands',()=>{
 const s=start('hard',9),chief=generated(s).find(entity=>entity.type==='strongman'&&s.regions.find(region=>region.id===entity.theater).owner==='caesar');
 assert.ok(chief);chief.strategy=5;chief.treasury=10;chief.militia=Math.max(chief.militia,Math.ceil(chief.population*.1));
 s.month=4;advanceLocalEntities(s);
 const letter=s.mail.messages.find(mail=>mail.context?.kind==='strongman_charter_request'&&mail.context.polityId===chief.id);
 assert.ok(letter);letter.delivery='received';s.regions.find(region=>region.id===chief.theater).owner='senate';
 assert.equal(replyToLetter(s,letter.id,'grant_local_charter',{}).reason,'changed_state');
 assert.equal(chief.localCharter,undefined);
});

test('a known strongman can secure a delayed household charter from a nonplayer host',()=>{
 const s=configureStartingDifficulty(newGame('senate'),'hard',false,{localSeed:9});
 const chief=generated(s).find(entity=>entity.type==='strongman'&&s.regions.find(region=>region.id===entity.theater).owner==='caesar');
 assert.ok(chief);chief.strategy=5;chief.treasury=12;chief.militia=Math.max(chief.militia,Math.ceil(chief.population*.1));
 const village=localEntity(s,`generated-village:${chief.theater}`),legal=chief.legalSovereign;
 village.village.storedFood=village.village.foodNeed*2;
 s.factions.caesar.treasury=40;s.factions.caesar.stability=70;s.month=4;
 s.localDiscovery.caesar[chief.id]={level:0,year:s.year,month:s.month,source:'unknown'};
 advanceLocalEntities(s);assert.equal(chief.npcCharterOffer,undefined);
 s.localDiscovery.caesar[chief.id]={level:3,year:s.year,month:s.month,source:'frontier'};
 advanceLocalEntities(s);
 assert.equal(chief.npcCharterOffer.host,'caesar');assert.equal(chief.localCharter,undefined);
 assert.equal(localEntity(upgradeSave(structuredClone(s)),chief.id).npcCharterOffer.remaining,2);
 assert.equal(inspectState(s).filter(item=>item.code==='invalid-local-npc-charter-offer').length,0);
 s.month=5;advanceLocalEntities(s);assert.equal(chief.npcCharterOffer.remaining,1);
 advanceLocalEntities(s);assert.equal(chief.npcCharterOffer.remaining,1);
 s.month=6;advanceLocalEntities(s);
 assert.equal(chief.npcCharterOffer,null);assert.equal(chief.lastNpcCharterOutcome.accepted,true);
 assert.equal(chief.localCharter.host,'caesar');assert.equal(chief.localCharter.active,true);
 assert.equal(s.factions.caesar.treasury,35);assert.equal(chief.controller,chief.id);
 assert.equal(chief.legalSovereign,legal);assert.equal(chief.access.caesar,undefined);
 assert.equal(village.controller,chief.id);assert.equal(village.village.satisfaction,65);
 assert.ok(!s.log.some(item=>item.en?.includes(chief.name[0])),'the player does not learn foreign charter terms instantly');
 s.month=12;const treasury=s.factions.caesar.treasury;advanceLocalEntities(s);
 assert.equal(s.factions.caesar.treasury,treasury+2);
 const restored=upgradeSave(structuredClone(s));assert.deepEqual(localEntity(restored,chief.id).localCharter,chief.localCharter);
 chief.lastNpcCharterAt.month=13;assert.ok(inspectState(s).some(item=>item.code==='invalid-local-npc-charter-date'));
});

test('a nonplayer household charter fails if the host loses the theater in transit',()=>{
 const s=configureStartingDifficulty(newGame('senate'),'hard',false,{localSeed:9});
 const chief=generated(s).find(entity=>entity.type==='strongman'&&s.regions.find(region=>region.id===entity.theater).owner==='caesar');
 assert.ok(chief);chief.strategy=5;chief.treasury=12;chief.militia=Math.max(chief.militia,Math.ceil(chief.population*.1));
 s.factions.caesar.treasury=40;s.factions.caesar.stability=70;s.month=4;advanceLocalEntities(s);
 assert.equal(chief.npcCharterOffer.host,'caesar');
 s.regions.find(region=>region.id===chief.theater).owner='senate';
 s.month=5;advanceLocalEntities(s);s.month=6;advanceLocalEntities(s);
 assert.equal(chief.lastNpcCharterOutcome.accepted,false);assert.equal(chief.localCharter,undefined);
 assert.equal(s.factions.caesar.treasury,40);
});

test('a capable generated polity can request player-approved, funded food trade',()=>{
 const s=start('expert',8),entity=generated(s).find(site=>['city_state','microstate','tribe'].includes(site.type));
 assert.ok(entity);
 const theater=s.regions.find(region=>region.id===entity.theater);
 theater.owner='caesar';entity.strategy=2;entity.food=30;entity.treasury=12;
 s.factions.caesar.food=10;s.factions.caesar.treasury=40;s.month=4;
 advanceLocalEntities(s);
 assert.ok(!s.mail.messages.some(mail=>mail.context?.kind==='local_trade_petition'&&mail.context.polityId===entity.id),'a weak council does not initiate this negotiation');
 entity.strategy=5;advanceLocalEntities(s);
 const letter=s.mail.messages.find(mail=>mail.context?.kind==='local_trade_petition'&&mail.context.polityId===entity.id);
 assert.ok(letter);assert.deepEqual(letter.senderName,entity.ruler.name);
 assert.ok(letter.arrival>s.year*12+s.month,'the proposal travels by courier');
 assert.equal(entity.tradeRights?.caesar,undefined);
 assert.equal(inspectState(s).filter(item=>item.code==='invalid-local-trade-petition').length,0);
 assert.equal(localEntity(upgradeSave(structuredClone(s)),entity.id).tradePetitionMailId,letter.id);
 advanceLocalEntities(s);
 assert.equal(s.mail.messages.filter(mail=>mail.context?.kind==='local_trade_petition'&&mail.context.polityId===entity.id).length,1);
 s.month=letter.arrival-s.year*12;advanceMail(s);
 assert.ok(receivedMail(s).some(mail=>mail.id===letter.id));
 assert.match(mailboxHtml(s,{sender:entity.id}),/Food compact proposed by/);
 assert.equal(replyToLetter(s,letter.id,'accept_local_trade',{}).ok,true);
 assert.equal(entity.tradeRights?.caesar,undefined,'the pact waits for the return courier');
 const replyMonths=entity.tradePetitionReply.remaining;
 advanceLocalEntities(s);
 assert.equal(entity.tradePetitionReply.remaining,replyMonths,'the return courier cannot travel twice in one month');
 assert.equal(localEntity(upgradeSave(structuredClone(s)),entity.id).tradePetitionReply.remaining,replyMonths);
 assert.equal(inspectState(s).filter(item=>item.code==='invalid-local-trade-reply').length,0);
 for(let month=0;month<replyMonths;month++){
  if(++s.month>12){s.month=1;s.year++}
  advanceLocalEntities(s);
  if(month<replyMonths-1)assert.equal(entity.tradeRights?.caesar,undefined);
 }
 assert.ok(entity.tradeRights.caesar>s.year*12+s.month);
 assert.ok(receivedMail(s).some(mail=>mail.context?.kind==='local_trade_reply_result'&&mail.context.polityId===entity.id&&mail.context.accepted));
 assert.equal(entity.controller,entity.id);assert.equal(theater.owner,'caesar');
 while(s.month%3!==0||s.localTradeLastAdvancedAt===s.year*12+s.month){if(++s.month>12){s.month=1;s.year++}}
 const before={localFood:entity.food,localTreasury:entity.treasury,courtFood:s.factions.caesar.food,courtTreasury:s.factions.caesar.treasury};
 advanceLocalTrade(s);
 assert.equal(entity.food,before.localFood-2);assert.equal(entity.treasury,before.localTreasury+3);
 assert.equal(s.factions.caesar.food,before.courtFood+2);assert.equal(s.factions.caesar.treasury,before.courtTreasury-3);
 const restored=upgradeSave(structuredClone(s));assert.equal(localEntity(restored,entity.id).tradeRights.caesar,entity.tradeRights.caesar);
 restored.regions.flatMap(region=>region.localEntities||[]).find(site=>site.id===entity.id).lastTradePetitionAt.month=13;
 assert.ok(inspectState(restored).some(item=>item.code==='invalid-local-trade-petition'));
});

test('an acceptance reveals no secret change and creates no right across closed commerce',()=>{
 const s=start('expert',8),entity=generated(s).find(site=>['city_state','microstate','tribe'].includes(site.type));
 const theater=s.regions.find(region=>region.id===entity.theater);
 theater.owner='caesar';entity.strategy=5;entity.food=30;entity.treasury=12;
 s.factions.caesar.food=10;s.factions.caesar.treasury=40;s.month=4;advanceLocalEntities(s);
 const letter=s.mail.messages.find(mail=>mail.context?.kind==='local_trade_petition'&&mail.context.polityId===entity.id);
 assert.ok(letter);letter.delivery='received';
 theater.owner='senate';s.borderPolicies.senate.commercial='closed';
 assert.equal(replyToLetter(s,letter.id,'accept_local_trade',{}).ok,true,'dispatch does not inspect secret current control');
 assert.equal(entity.tradeRights?.caesar,undefined);
 const replyMonths=entity.tradePetitionReply.remaining;
 for(let month=0;month<replyMonths;month++){if(++s.month>12){s.month=1;s.year++}advanceLocalEntities(s)}
 assert.equal(entity.tradePetitionReply,null);assert.equal(entity.tradeRights?.caesar,undefined);
 assert.ok(receivedMail(s).some(mail=>mail.context?.kind==='local_trade_reply_result'&&mail.context.polityId===entity.id&&!mail.context.accepted));
});

test('an unrelated access negotiation does not cancel an accepted local food compact',()=>{
 const s=start('expert',8),entity=generated(s).find(site=>['city_state','microstate','tribe'].includes(site.type));
 s.regions.find(region=>region.id===entity.theater).owner='caesar';
 entity.strategy=5;entity.food=30;entity.treasury=12;
 s.factions.caesar.food=10;s.factions.caesar.treasury=40;s.month=4;advanceLocalEntities(s);
 const letter=s.mail.messages.find(mail=>mail.context?.kind==='local_trade_petition'&&mail.context.polityId===entity.id);
 assert.ok(letter);s.month=letter.arrival-s.year*12;advanceMail(s);
 assert.equal(replyToLetter(s,letter.id,'accept_local_trade',{}).ok,true);
 entity.pending={actor:'mauretania',proposal:'access',remaining:5};
 const months=entity.tradePetitionReply.remaining;
 for(let month=0;month<months;month++){if(++s.month>12){s.month=1;s.year++}advanceLocalEntities(s)}
 assert.equal(entity.pending.proposal,'access');
 assert.ok(entity.tradeRights.caesar>s.year*12+s.month);
 assert.ok(receivedMail(s).some(mail=>mail.context?.kind==='local_trade_reply_result'&&mail.context.accepted));
});

test('refusing a generated locality trade petition creates no right',()=>{
 const s=start('expert',8),entity=generated(s).find(site=>['city_state','microstate','tribe'].includes(site.type));
 s.regions.find(region=>region.id===entity.theater).owner='caesar';entity.strategy=5;entity.food=30;entity.treasury=12;
 s.factions.caesar.food=10;s.factions.caesar.treasury=40;s.month=4;advanceLocalEntities(s);
 const letter=s.mail.messages.find(mail=>mail.context?.kind==='local_trade_petition'&&mail.context.polityId===entity.id);
 assert.ok(letter);s.month=letter.arrival-s.year*12;advanceMail(s);
 assert.equal(replyToLetter(s,letter.id,'refuse',{}).ok,true);
 const months=entity.tradePetitionReply.remaining;
 for(let month=0;month<months;month++){if(++s.month>12){s.month=1;s.year++}advanceLocalEntities(s)}
 assert.equal(entity.tradeRights?.caesar,undefined);
 assert.equal(entity.lastOutcome.accepted,false);
});

test('a commercial route closing while the acceptance returns prevents a stale compact',()=>{
 const s=start('expert',8),entity=generated(s).find(site=>['city_state','microstate','tribe'].includes(site.type));
 const theater=s.regions.find(region=>region.id===entity.theater);
 theater.owner='caesar';entity.strategy=5;entity.food=30;entity.treasury=12;
 s.factions.caesar.food=10;s.factions.caesar.treasury=40;s.month=4;advanceLocalEntities(s);
 const letter=s.mail.messages.find(mail=>mail.context?.kind==='local_trade_petition'&&mail.context.polityId===entity.id);
 assert.ok(letter);s.month=letter.arrival-s.year*12;advanceMail(s);
 assert.equal(replyToLetter(s,letter.id,'accept_local_trade',{}).ok,true);
 const replyMonths=entity.tradePetitionReply.remaining;
 theater.owner='senate';s.borderPolicies.senate.commercial='closed';
 for(let month=0;month<replyMonths;month++){if(++s.month>12){s.month=1;s.year++}advanceLocalEntities(s)}
 assert.equal(entity.tradeRights?.caesar,undefined);
 assert.equal(entity.lastOutcome.accepted,false);
});

test('a known hungry nonplayer neighbor can conclude its own delayed local food compact',()=>{
 const s=start('expert',8),entity=generated(s).find(site=>['city_state','microstate','tribe'].includes(site.type));
 const theater=s.regions.find(region=>region.id===entity.theater);theater.owner='senate';
 entity.strategy=5;entity.food=30;entity.treasury=12;
 for(const court of Object.values(s.factions))court.food=100;
 s.factions.senate.food=10;s.factions.senate.treasury=40;s.month=4;
 s.localDiscovery.senate[entity.id]={level:0,year:s.year,month:s.month,source:'unknown'};
 assert.equal(localTradeOpen(s,entity,'senate'),true);
 advanceLocalEntities(s);assert.equal(entity.npcTradeOffer,undefined,'a court cannot negotiate with an unknown locality');
 s.localDiscovery.senate[entity.id]={level:LOCAL_DISCOVERY_LEVELS.identified,year:s.year,month:s.month,source:'frontier'};
 advanceLocalEntities(s);
 assert.equal(localDiscoveryLevel(s,'senate',entity.id),LOCAL_DISCOVERY_LEVELS.identified);
 assert.equal(entity.npcTradeOffer.host,'senate');assert.equal(entity.tradeRights?.senate,undefined);
 assert.equal(localEntity(upgradeSave(structuredClone(s)),entity.id).npcTradeOffer.remaining,2);
 assert.equal(inspectState(s).filter(item=>item.code==='invalid-local-npc-trade-offer').length,0);
 s.month=5;advanceLocalEntities(s);assert.equal(entity.npcTradeOffer.remaining,1);assert.equal(entity.tradeRights?.senate,undefined);
 advanceLocalEntities(s);assert.equal(entity.npcTradeOffer.remaining,1,'the envoy advances only once per month');
 entity.pending={actor:'mauretania',proposal:'access',remaining:2};
 s.month=6;advanceLocalEntities(s);
 assert.equal(entity.npcTradeOffer,null);assert.equal(entity.lastNpcTradeOutcome.accepted,true);
 assert.equal(entity.pending.proposal,'access','a separate access negotiation remains open');
 assert.ok(entity.tradeRights.senate>s.year*12+s.month);
 s.month=9;
 for(const site of s.regions.flatMap(region=>region.localEntities||[]))if(site!==entity)site.tradeRights={};
 const before={localFood:entity.food,localTreasury:entity.treasury,courtFood:s.factions.senate.food,courtTreasury:s.factions.senate.treasury};
 advanceLocalTrade(s);
 assert.equal(entity.food,before.localFood-2);assert.equal(entity.treasury,before.localTreasury+3);
 assert.equal(s.factions.senate.food,before.courtFood+2);assert.equal(s.factions.senate.treasury,before.courtTreasury-3);
 assert.ok(!s.log.some(item=>item.en?.includes(`from ${entity.name[0]}`)),'a foreign compact is not revealed in the player chronicle');
 assert.equal(localEntity(upgradeSave(structuredClone(s)),entity.id).lastNpcTradeOutcome.host,'senate');
 entity.lastNpcTradeOfferAt.month=13;
 assert.ok(inspectState(s).some(item=>item.code==='invalid-local-npc-trade-date'));
});

test('a nonplayer court may no longer need food when a local offer reaches it',()=>{
 const s=start('expert',8),entity=generated(s).find(site=>['city_state','microstate','tribe'].includes(site.type));
 s.regions.find(region=>region.id===entity.theater).owner='senate';entity.strategy=5;entity.food=30;
 for(const court of Object.values(s.factions))court.food=100;
 s.factions.senate.food=10;s.factions.senate.treasury=40;s.month=4;
 s.localDiscovery.senate[entity.id]={level:3,year:s.year,month:s.month,source:'frontier'};
 advanceLocalEntities(s);assert.equal(entity.npcTradeOffer.host,'senate');
 s.factions.senate.food=40;s.month=5;advanceLocalEntities(s);s.month=6;advanceLocalEntities(s);
 assert.equal(entity.lastNpcTradeOutcome.accepted,false);assert.equal(entity.tradeRights?.senate,undefined);
 assert.equal(inspectState(s).filter(item=>item.code==='invalid-local-npc-trade-outcome').length,0);
});

test('capable local councils recognize split hostile commands but exclude unrelated, passing and authorized units',()=>{
 const initial=start('expert',8);
 const id=generated(initial).find(e=>['microstate','city_state','tribe'].includes(e.type)).id;
 const assess=({strategy=4,second='caesar',moving=false,permission=false,patron=false,war=false,month=3}={})=>{
  const s=structuredClone(initial),e=localEntity(s,id),theater=s.regions.find(region=>region.id===e.theater);
  theater.owner='senate';s.factions.senate.treasury=40;s.factions.senate.stability=80;
  Object.assign(e,{population:6000,militia:600,treasury:20,food:10,strategy});
  if(permission)e.access.caesar=s.year*12+9;
  if(patron)e.overlord='caesar';
  s.localDiscovery.senate[e.id]={level:LOCAL_DISCOVERY_LEVELS.identified,year:s.year,month:s.month,source:'frontier'};
  s.wars=[['senate','caesar'],['senate','egypt']];
  if(war)s.wars.push(['caesar',id]);
  s.armies=s.armies.filter(a=>a.region!==e.theater);
  for(const [n,owner] of ['caesar',second].entries())s.armies.push({id:'column-'+n,owner,men:400,region:e.theater,move:n&&moving?{to:'roma'}:null});
  s.month=month;advanceLocalEntities(s);return {s,e};
 };
 for(const opts of [{strategy:3},{second:'egypt'},{moving:true},{permission:true},{patron:true}]){
  const {e}=assess(opts);
  assert.equal(e.militia,600);assert.equal(e.treasury,20);assert.equal(e.food,10);
 }
 const {s,e}=assess();
 assert.equal(e.militia,840);assert.equal(e.treasury,16);assert.equal(e.food,8);
 advanceLocalEntities(s);assert.equal(e.treasury,16);
 assert.equal(assess({permission:true,war:true}).e.militia,840);
 const request=assess({month:4});
 assert.equal(request.e.npcProtectorateOffer.host,'senate');
 assert.equal(request.e.treasury,18);
 const saved=upgradeSave(structuredClone(request.s)),court=localEntity(saved,id);
 saved.armies=saved.armies.filter(a=>a.id!=='column-1');
 for(const month of [5,6,7]){saved.month=month;advanceLocalEntities(saved)}
 assert.equal(court.lastNpcProtectorateOutcome.accepted,false);
 assert.equal(court.overlord,null);
 assert.equal(court.controller,id);
});

test('a threatened autonomous polity can seek a funded nonplayer protector without transferring local control',()=>{
 const s=start('expert',8),entity=generated(s).find(site=>['city_state','microstate','tribe'].includes(site.type));
 const theater=s.regions.find(region=>region.id===entity.theater),host='senate',threat=Object.keys(s.factions).find(id=>id!==host&&id!==s.player);
 const originalTitle=entity.legalSovereign;
 theater.owner=host;entity.strategy=5;entity.treasury=20;s.factions[host].treasury=40;s.factions[host].stability=80;
 for(const peer of theater.localEntities||[])if(peer.id!==entity.id&&peer.historical)peer.strategy=1;
 s.localDiscovery[host][entity.id]={level:LOCAL_DISCOVERY_LEVELS.identified,year:s.year,month:s.month,source:'frontier'};
 s.armies=s.armies.filter(army=>army.region!==entity.theater);
 s.armies.push({id:'test-local-threat',owner:threat,region:entity.theater,men:entity.militia+10000,morale:80,skill:2,experience:1,move:null,siege:null});
 s.wars.push([host,threat]);
 s.month=4;advanceLocalEntities(s);
 assert.equal(entity.npcProtectorateOffer.host,host);assert.equal(entity.npcProtectorateOffer.remaining,3);
 assert.equal(entity.treasury,18,'the local court funds its own envoy');assert.equal(entity.overlord,null);
 const restored=localEntity(upgradeSave(structuredClone(s)),entity.id);
 assert.equal(restored.npcProtectorateOffer.remaining,3);
 assert.equal(inspectState(s).filter(item=>item.code==='invalid-local-npc-protectorate-offer').length,0);
 s.month=5;advanceLocalEntities(s);advanceLocalEntities(s);assert.equal(entity.npcProtectorateOffer.remaining,2,'one month cannot deliver several replies');
 s.month=6;advanceLocalEntities(s);assert.equal(entity.npcProtectorateOffer.remaining,1);
 const before={host:s.factions[host].treasury,local:entity.treasury};
 s.month=7;advanceLocalEntities(s);
 assert.equal(entity.npcProtectorateOffer,null);assert.equal(entity.overlord,host);assert.equal(entity.controller,entity.id);
 assert.equal(entity.legalSovereign,originalTitle);assert.equal(s.factions[host].treasury,before.host-6);
 assert.equal(entity.treasury,before.local+6-(entity.npcPeerFactionOffer?6:0),'a separate council envoy spends its own funds after the protection payment');assert.equal(entity.lastNpcProtectorateOutcome.accepted,true);
 assert.ok(!s.log.some(item=>item.en?.includes(entity.name[0])),'hidden nonplayer business stays out of the player chronicle');
 assert.equal(localEntity(upgradeSave(structuredClone(s)),entity.id).overlord,host);
 entity.lastNpcProtectorateAt.month=13;
 assert.ok(inspectState(s).some(item=>item.code==='invalid-local-npc-protectorate-date'));
});

test('a vanished hostile army cancels a local protection petition',()=>{
 const s=start('expert',8),entity=generated(s).find(site=>['city_state','microstate','tribe'].includes(site.type));
 const theater=s.regions.find(region=>region.id===entity.theater),host='senate',threat=Object.keys(s.factions).find(id=>id!==host&&id!==s.player);
 theater.owner=host;entity.strategy=5;entity.treasury=20;s.factions[host].treasury=40;s.factions[host].stability=80;
 s.localDiscovery[host][entity.id]={level:LOCAL_DISCOVERY_LEVELS.identified,year:s.year,month:s.month,source:'frontier'};
 s.armies=s.armies.filter(army=>army.region!==entity.theater);
 s.armies.push({id:'test-local-threat',owner:threat,region:entity.theater,men:entity.militia+10000,morale:80,skill:2,experience:1,move:null,siege:null});
 s.wars.push([host,threat]);
 s.month=4;advanceLocalEntities(s);assert.ok(entity.npcProtectorateOffer);
 s.armies=s.armies.filter(army=>army.id!=='test-local-threat');
 for(const month of [5,6]){s.month=month;advanceLocalEntities(s)}
 const beforeHost=s.factions[host].treasury;s.month=7;advanceLocalEntities(s);
 assert.equal(entity.lastNpcProtectorateOutcome.accepted,false);assert.equal(entity.overlord,null);
 assert.equal(s.factions[host].treasury,beforeHost,'the host pays only when it accepts');
 assert.equal(inspectState(s).filter(item=>item.code==='invalid-local-npc-protectorate-outcome').length,0);
});

test('occupation transfers a dependent village and a successful local revolt restores personal control',()=>{
 const s=start('standard',9),chief=generated(s).find(e=>e.type==='strongman'),village=localEntity(s,`generated-village:${chief.theater}`),host=s.regions.find(r=>r.id===chief.theater),actor=host.owner;
 chief.controller=actor;chief.militaryOccupier=actor;chief.administrativeStatus='occupied';chief.resistance=100;
 village.controller=actor;village.lastPatronController=actor;village.militaryOccupier=actor;
 s.armies=s.armies.filter(a=>a.region!==chief.theater);
 const result=advanceLocalResistance(s);
 assert.ok(result.some(event=>event.id===chief.id));assert.equal(chief.controller,chief.id);assert.equal(chief.administrativeStatus,'personal_rule');assert.equal(village.controller,chief.id);assert.equal(village.legalSovereign,actor);
 assert.equal(inspectState(s).filter(f=>f.code==='invalid-local-controller'||f.code==='invalid-generated-village').length,0);
 host.owner=Object.keys(s.factions).find(id=>id!==actor);
 advanceVillages(s);assert.equal(village.controller,host.owner);assert.equal(village.administrativeStatus,'occupied');
});

test('an army-backed assault occupies the chief and village without annexing the host theater',()=>{
 const s=start('hard',9),chief=generated(s).find(e=>e.type==='strongman'),village=localEntity(s,`generated-village:${chief.theater}`),host=s.regions.find(r=>r.id===chief.theater),actor=host.owner;
 const army=s.armies.find(a=>a.owner===actor&&a.region===chief.theater&&a.men>=chief.militia*1.5&&!a.move);
 assert.ok(army);const owner=host.owner,legal=chief.legalSovereign,food=s.factions[actor].food;
 const quote=localSiegeQuote(s,chief.id,army.id,actor);assert.equal(quote.ok,true);
 assert.equal(besiegeLocalEntity(s,chief.id,army.id,actor).ok,true);assert.equal(s.factions[actor].food,food-8);
 for(let month=0;month<quote.months;month++)advanceLocalEntities(s);
 assert.equal(chief.controller,actor);assert.equal(village.controller,actor);assert.equal(host.owner,owner);assert.equal(chief.legalSovereign,legal);assert.equal(village.legalSovereign,legal);
 assert.equal(inspectState(s).filter(f=>f.code==='invalid-local-controller'||f.code==='invalid-generated-village').length,0);
});
