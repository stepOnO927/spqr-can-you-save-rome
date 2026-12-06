import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {IDEA_CATEGORIES,IDEAS,MATERIALS,activeEffects,constructionCheck,ideaSlotExpansionCheck,researchTerms,templeGuaranteeExpense} from '../development.js';
import {figureActive} from '../great-figures.js';
import {tick} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 const plans={egypt:{idea:'egyptian-multiscript-decrees',category:'government'},parthia:{idea:'parthian-arrow-trains',category:'military',materialsFirst:true},bosporus:{idea:'bosporan-grain-stewardship',category:'economy',materialsFirst:true}};
 const chosen=process.env.SPQR_CROSS_CIV;
 const religionRun=process.env.SPQR_EGYPT_RITES==='1';
 const figureRun=process.env.SPQR_SENATE_FIGURE==='1';
 const legacyRun=process.env.SPQR_LEGACY_IMPORT==='1';
 if(religionRun&&chosen!=='egypt')throw Error('The temple and provincial-rites route requires SPQR_CROSS_CIV=egypt');
 if(figureRun&&chosen!=='senate')throw Error('The Senate scholar route requires SPQR_CROSS_CIV=senate');
 if(legacyRun&&(!figureRun||chosen!=='senate'))throw Error('The pre-Phase XIV save route requires SPQR_CROSS_CIV=senate and SPQR_SENATE_FIGURE=1');
 if(religionRun)plans.egypt={idea:'egyptian-temple-revenues',category:'culture'};
 if(figureRun)plans.senate={idea:'rhetorical-education',category:'culture',home:'roma'};
 for(const [owner,plan] of Object.entries(plans).filter(([id])=>!chosen||id===chosen)){
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 page.setDefaultTimeout(20000);page.setDefaultNavigationTimeout(30000);
 const errors=[],missing=[],actions=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
 if(legacyRun){
  const old=JSON.parse(await readFile(resolve(root,'test/fixtures/legacy-pre-xiv-senate.json'),'utf8'));
  assert.equal(old.version,3);assert.equal(old.development,undefined);
  await page.locator('#entry-lang').click();
  await page.locator('#entry-file').setInputFiles({name:'legacy-pre-xiv-senate.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(old))});
  await page.locator('.migration-dialog').waitFor();
  assert.match(await page.locator('.migration-dialog').innerText(),new RegExp(`当前战役的${old.regions.length}个旧版大战区[\\s\\S]*121个领土`));
  await page.reload();
  await page.locator('#entry-lang').click();
  await page.locator('#entry-file').setInputFiles({name:'legacy-pre-xiv-senate.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(old))});
  await page.locator('.migration-dialog').waitFor();
  assert.match(await page.locator('.migration-dialog').innerText(),new RegExp(`this campaign's ${old.regions.length} legacy theaters[\\s\\S]*121 territories`));
  await page.locator('#migrate-now').click();
  await page.locator('#open-atlas').click();
  actions.push({month:0,kind:'import historical pre-development save',oldRegions:old.regions.length});
 }
 else if(owner==='senate')await page.locator('#entry-senate').click();
 else{await page.locator('#entry-foreign-choice').selectOption(owner);await page.locator('#entry-foreign').click()}
 await page.waitForURL('**/map-lab/');
 const readState=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')));
 let state=await readState(),elapsed=0;
 assert.equal(state.player,owner);
 if(legacyRun){
  assert.equal(state.grandMap,true);
  assert.equal(state.regions.length,121);
  assert.equal(state.regions.find(r=>r.id==='roma').owner,'senate');
  assert.equal(state.factions.senate.treasury,135);
 }
 const openingPriest=owner==='egypt'?state.regions.find(r=>r.id==='egypt').priesthood.influence:null;
 assert.deepEqual(Object.fromEntries(IDEA_CATEGORIES.map(c=>[c.id,state.development[owner].slots[c.id]])),Object.fromEntries(IDEA_CATEGORIES.map(c=>[c.id,[null]])),`${owner}: five separate starting slots`);
 const initialAi=Object.fromEntries(Object.entries(state.development).filter(([id])=>id!==owner).map(([id,d])=>[id,{material:d.knownMaterial.length,ideas:d.knownIdeas.length,buildings:state.regions.filter(r=>r.owner===id).reduce((n,r)=>n+r.buildings.length,0)}]));
 const idea=IDEAS.find(item=>item.id===plan.idea);
 assert.equal(idea.category,plan.category);
 let scholarBaseline=null;
 const step=async()=>{
  const before=await readState();await page.locator('#advance').click();let after=await readState();
  assert.notDeepEqual([after.year,after.month],[before.year,before.month],`${owner}: month must advance`);
  elapsed++;assert.notEqual(after.achievementState?.finalized,true,`${owner}: campaign ended early`);
  if(elapsed===12){await page.locator('#language').click();await page.locator('#development').click();await page.locator('[data-dev-page="ideas"]').click();assert.match(await page.locator('.dev-category').first().innerText(),/[\u3400-\u9fff]/);actions.push({month:elapsed,kind:'switch Chinese'})}
  if(elapsed===18){
   await page.locator('#save').click();const saved=await page.evaluate(()=>localStorage.getItem('spqr-save-1'));assert.ok(saved);
   const checkpoint=structuredClone(after);await page.locator('#advance').click();const later=await readState();assert.notDeepEqual([later.year,later.month],[checkpoint.year,checkpoint.month]);
   await page.locator('#load').click();after=await readState();assert.deepEqual([after.year,after.month],[checkpoint.year,checkpoint.month]);
   assert.deepEqual(after.development[owner].slots,checkpoint.development[owner].slots);
   actions.push({month:elapsed,kind:'manual save reload'});
  }
  if(elapsed===24){await page.locator('#language').click();actions.push({month:elapsed,kind:'switch English'})}
  if(owner==='egypt'&&!religionRun&&elapsed===26){
   await page.locator('#development').click();await page.locator('[data-dev-page="ideas"]').click();
   await page.locator(`[data-remove-idea="${plan.category}"][data-slot="0"]`).click();
   actions.push({month:elapsed,kind:'remove idea'});
  }
  if(owner==='egypt'&&!religionRun&&elapsed===28){
   assert.equal(after.development[owner].slots[plan.category][0],null,'removal must clear the slot after its transition');
   for(const [key] of Object.entries(idea.effects))assert.equal(activeEffects(after,owner)[key]||0,0,`removed idea must stop ${key}`);
   await page.locator('#development').click();await page.locator('[data-dev-page="ideas"]').click();await page.locator(`[data-select-idea="${plan.idea}"]`).click();
   await page.locator(`[data-adopt-idea="${plan.idea}"][data-slot="0"]`).click();
   actions.push({month:elapsed,kind:'re-adopt idea'});
  }
  if(elapsed%12===0)console.log(JSON.stringify({owner,month:elapsed,date:[after.year,after.month],treasury:after.factions[owner].treasury,stability:after.factions[owner].stability,active:after.development[owner].slots[plan.category][0],workshops:after.regions.filter(r=>r.owner===owner&&r.buildings.includes('workshop')).length}));
  return after;
 };
 const awaitKnown=async(branch,id)=>{for(let i=0;i<8;i++){const s=await readState();if(s.development[owner][branch==='idea'?'knownIdeas':'knownMaterial'].includes(id))return s;await step()}throw Error(`${owner}: ${id} research did not complete`)};
 const material='craft-workshops';
 const buildWorkshop=async()=>{
  await page.locator('#development').click();await page.locator('[data-dev-page="research"]').click();
  await page.locator('[data-dev-branch="material"]').click();
  const materialButton=page.locator(`[data-research="${material}"]`);
  assert.equal(await page.locator(`#tech-${material} a[target="_blank"]`).first().getAttribute('href'),MATERIALS.find(item=>item.id===material).source.url,'the material card must render its historical link');
  assert.equal(await materialButton.isEnabled(),true,`${owner}: material research must be available`);
  const before=(await readState()).factions[owner].treasury;
  await materialButton.click();state=await readState();
  assert.ok(state.factions[owner].treasury<before);
  actions.push({month:elapsed,kind:'material research',id:material,cost:before-state.factions[owner].treasury});
  state=await awaitKnown('material',material);
  if(figureRun){
   assert.equal(constructionCheck(state,'senate','t021','shipyard').reason,'coast','an inland plain cannot build a shipyard despite knowing its technology');
   const coast=state.regions.find(r=>r.owner==='senate'&&r.port&&['plain','hills','desert'].includes(r.terrain)&&!r.buildings.includes('port'));
   assert.ok(coast,'the Senate must retain a coast without a built port');
   assert.equal(constructionCheck(state,'senate',coast.id,'shipyard').reason,'port','a coastal territory still needs an actual port');
   actions.push({month:elapsed,kind:'geography restriction',sites:['t021',coast.id],building:'shipyard'});
  }
  await page.locator('#factions').click();await page.locator(`.faction-directory [data-faction="${owner}"]`).click();await page.locator('#focus-faction').click();
  const homeSite=page.locator(`[data-site="${plan.home||owner}"]`);
  await homeSite.waitFor({state:'visible',timeout:15000});await homeSite.click();
  if(figureRun){
   const shipyard=page.locator('[data-build="shipyard"]');
   assert.equal(await shipyard.isDisabled(),true,'the Rome province panel must prevent shipyard construction');
  }
  const build=page.locator('[data-build="workshop"]');
  if(!await build.isEnabled())console.log(JSON.stringify({owner,month:elapsed,workshopRow:await build.locator('xpath=..').innerText(),cash:state.factions[owner].treasury,materials:state.development[owner].materials}));
  assert.equal(await build.isEnabled(),true,`${owner}: researched workshop must be buildable in home theater`);
  const buildCash=state.factions[owner].treasury;
  await build.click();state=await readState();
  assert.ok(state.factions[owner].treasury<buildCash);
  assert.equal(state.regions.find(r=>r.id===(plan.home||owner))?.construction?.buildingId,'workshop');
  actions.push({month:elapsed,kind:'construction',id:'workshop',cost:buildCash-state.factions[owner].treasury});
 };
 if(figureRun){
  scholarBaseline=researchTerms(state,'senate','idea',plan.idea);
  assert.equal(scholarBaseline.scholar,false);
  await page.locator('#development').click();
  const recruit=page.locator('[data-recruit-figure="varro"]');
  assert.equal(await recruit.isEnabled(),true,'Varro must be available for an ordinary Senate appointment');
  const before=state.factions.senate.treasury;await recruit.click();state=await readState();
  assert.equal(before-state.factions.senate.treasury,20);
  actions.push({month:elapsed,kind:'appoint Great Figure',id:'varro',cost:20});
  for(let i=0;i<8&&!figureActive(state,'senate','scholar');i++)state=await step();
  assert.equal(figureActive(state,'senate','scholar'),true,'Varro must arrive and take the scholar role');
  const improved=researchTerms(state,'senate','idea',plan.idea);
  assert.equal(improved.scholar,true);
  assert.equal(improved.cost,scholarBaseline.cost-3);
  assert.equal(improved.months,scholarBaseline.months-1);
  actions.push({month:elapsed,kind:'specialty benefit',researchCost:[scholarBaseline.cost,improved.cost],researchMonths:[scholarBaseline.months,improved.months]});
 }
 if(plan.materialsFirst)await buildWorkshop();
 await page.locator('#development').click();
 await page.locator('[data-dev-branch="idea"]').click();
 const research=page.locator(`[data-research="${plan.idea}"]`);
 assert.equal(await page.locator(`#tech-${plan.idea} a[target="_blank"]`).first().getAttribute('href'),idea.source.url,'the idea card must render its historical link');
 for(let i=0;i<24&&!await research.isEnabled();i++){state=await step();await page.locator('#development').click();await page.locator('[data-dev-branch="idea"]').click()}
 if(!await research.isEnabled())console.log(JSON.stringify({owner,month:elapsed,problem:'idea research',button:await research.innerText(),treasury:state.factions[owner].treasury,research:state.development[owner].research}));
 assert.equal(await research.isEnabled(),true,`${owner}: idea must be researchable`);
 const openingCash=state.factions[owner].treasury;
 await research.click();state=await readState();
 assert.equal(state.development[owner].research?.id,plan.idea);
 assert.ok(state.factions[owner].treasury<openingCash);
 actions.push({month:elapsed,kind:'idea research',id:plan.idea,cost:openingCash-state.factions[owner].treasury});
 state=await awaitKnown('idea',plan.idea);
 assert.equal(state.development[owner].slots[plan.category][0],null,'research alone must not activate the idea');
 for(const [key] of Object.entries(idea.effects))assert.equal(activeEffects(state,owner)[key]||0,0,`research alone must not apply ${key}`);
 await page.locator('#development').click();await page.locator('[data-dev-page="ideas"]').click();
 await page.locator(`[data-select-idea="${plan.idea}"]`).click();
 const adoption=page.locator(`[data-adopt-idea="${plan.idea}"][data-slot="0"]`);
 for(let i=0;i<24&&!await adoption.isEnabled();i++){state=await step();await page.locator('#development').click();await page.locator('[data-dev-page="ideas"]').click();await page.locator(`[data-select-idea="${plan.idea}"]`).click()}
 if(!await adoption.isEnabled())console.log(JSON.stringify({owner,month:elapsed,problem:'adoption',button:await adoption.innerText(),treasury:state.factions[owner].treasury,adoption:state.development[owner].adoption}));
 assert.equal(await adoption.isEnabled(),true,`${owner}: adoption must be available`);
 const adoptCash=state.factions[owner].treasury;
 await adoption.click();state=await readState();
 assert.ok(state.factions[owner].treasury<adoptCash);
 actions.push({month:elapsed,kind:'adoption',id:plan.idea,cost:adoptCash-state.factions[owner].treasury});
 for(let i=0;i<8&&state.development[owner].slots[plan.category][0]!==plan.idea;i++)state=await step();
 assert.equal(state.development[owner].slots[plan.category][0],plan.idea);
 for(const [key,value] of Object.entries(idea.effects))assert.equal(activeEffects(state,owner)[key],value,`adoption must apply ${key}`);
 if(!plan.materialsFirst)await buildWorkshop();
 if(figureRun){
  const second='ancestral-rites';
  assert.equal(state.development.senate.slots.culture.length,1);
  await page.locator('#development').click();await page.locator('[data-dev-page="research"]').click();await page.locator('[data-dev-branch="idea"]').click();
  const secondResearch=page.locator(`[data-research="${second}"]`);
  assert.equal(await secondResearch.isEnabled(),true);
  const before=state.factions.senate.treasury;await secondResearch.click();state=await readState();
  actions.push({month:elapsed,kind:'second culture research',id:second,cost:before-state.factions.senate.treasury});
  state=await awaitKnown('idea',second);
  assert.equal(state.development.senate.slots.culture.length,1,'research must not create a free slot');
  assert.equal(ideaSlotExpansionCheck(state,'senate','culture').ok,true);
  await page.locator('#development').click();await page.locator('[data-dev-page="ideas"]').click();
  await page.locator(`[data-select-idea="${second}"]`).click();
  assert.equal(await page.locator(`[data-adopt-idea="${second}"][data-slot="1"]`).count(),0,'a locked slot must not offer an adoption order');
  const expand=page.locator('[data-expand-idea="culture"]');
  assert.equal(await expand.isEnabled(),true);
  const expandBefore=state.factions.senate.treasury;await expand.click();state=await readState();
  assert.equal(state.development.senate.expansion.category,'culture');
  actions.push({month:elapsed,kind:'expand culture slot',cost:expandBefore-state.factions.senate.treasury});
  for(let i=0;i<9&&state.development.senate.slots.culture.length<2;i++)state=await step();
  assert.equal(state.development.senate.slots.culture.length,2);
  assert.equal(state.development.senate.slots.government.length,1,'culture expansion must not unlock government slots');
  await page.locator('#development').click();await page.locator('[data-dev-page="ideas"]').click();await page.locator(`[data-select-idea="${second}"]`).click();
  const equip=page.locator(`[data-adopt-idea="${second}"][data-slot="1"]`);
  assert.equal(await equip.isEnabled(),true);
  const equipBefore=state.factions.senate.treasury;await equip.click();state=await readState();
  actions.push({month:elapsed,kind:'equip second culture idea',cost:equipBefore-state.factions.senate.treasury});
  for(let i=0;i<5&&state.development.senate.slots.culture[1]!==second;i++)state=await step();
  assert.equal(state.development.senate.slots.culture[0],plan.idea);
  assert.equal(state.development.senate.slots.culture[1],second);
  const equipped=structuredClone(state),without=structuredClone(state);
  without.development.senate.slots.culture[1]=null;
  assert.equal(equipped.regions.find(r=>r.id==='roma').owner,'senate');
  assert.equal(equipped.regions.find(r=>r.id==='achaia').owner,'senate');
  let pairedMonths=0;
  do{tick(equipped);tick(without);pairedMonths++}while(equipped.month%3!==0&&pairedMonths<4);
  assert.ok(pairedMonths<=3,'the next religious quarter must be within three months');
  const civic=id=>equipped.regions.find(r=>r.id===id).civicSatisfaction-without.regions.find(r=>r.id===id).civicSatisfaction;
  assert.equal(civic('roma'),1,'ancestral rites should benefit a supported Roman-cult territory');
  assert.equal(civic('achaia'),-1,'ancestral rites should strain a supported foreign-cult territory');
  const treasuryGap=equipped.factions.senate.treasury-without.factions.senate.treasury;
  assert.ok(treasuryGap<0,'idea upkeep must reduce the treasury in matched simulation');
  actions.push({month:elapsed,kind:'matched positive and negative effects',pairedMonths,romeSatisfaction:civic('roma'),achaiaSatisfaction:civic('achaia'),treasuryGap});
 }
 if(owner==='egypt'&&religionRun){
  assert.ok(templeGuaranteeExpense(state,'egypt')>0);
  await page.locator('#development').click();await page.locator('[data-dev-page="ideas"]').click();
  const rites=page.locator('[data-religion-policy="local-rites"]');
  for(let i=0;i<24&&!await rites.isEnabled();i++){state=await step();await page.locator('#development').click();await page.locator('[data-dev-page="ideas"]').click()}
  assert.equal(await rites.isEnabled(),true,'Egypt must afford local rites');
  const ritesBefore=state.factions.egypt.treasury;await rites.click();state=await readState();
  assert.equal(state.religion.egypt.transition.policy,'local-rites');
  actions.push({month:elapsed,kind:'religious policy',cost:ritesBefore-state.factions.egypt.treasury});
  await page.locator('#development').click();await page.locator('[data-dev-page="research"]').click();
  const importRoads=page.locator('[data-trade-seller="senate"][data-trade-branch="material"][data-trade-id="roadmaking"]');
  assert.equal(state.development.egypt.knownMaterial.includes('roadmaking'),false,'purchased knowledge must begin unknown');
  for(let i=0;i<24&&!await importRoads.isEnabled();i++){state=await step();await page.locator('#development').click();await page.locator('[data-dev-page="research"]').click()}
  assert.equal(await importRoads.isEnabled(),true,'Egypt must be able to buy Roman roadmaking through a civilian corridor');
  const tradeBefore=state.factions.egypt.treasury;await importRoads.click();state=await readState();
  assert.ok(state.development.egypt.trade.some(t=>t.seller==='senate'&&t.id==='roadmaking'));
  assert.equal(state.development.egypt.knownMaterial.includes('roadmaking'),false,'knowledge must remain in transit after payment');
  actions.push({month:elapsed,kind:'knowledge purchase',seller:'senate',id:'roadmaking',cost:tradeBefore-state.factions.egypt.treasury});
  for(let i=0;i<4&&!state.development.egypt.knownMaterial.includes('roadmaking');i++)state=await step();
  assert.equal(state.development.egypt.knownMaterial.includes('roadmaking'),true,'the paid knowledge must arrive through the actual monthly simulation');
  assert.equal(state.regions.find(r=>r.id==='egypt').buildings.includes('road'),false,'knowledge arrival must not construct a road');
 }
 while(elapsed<36){
  state=await step();
 }
 assert.ok(state.regions.some(r=>r.owner===owner&&r.buildings.includes('workshop')));
 assert.equal(state.development[owner].slots[plan.category][0],plan.idea);
 const additional=figureRun?IDEAS.find(item=>item.id==='ancestral-rites').effects:{};
 for(const [key,value] of Object.entries(idea.effects))assert.equal(activeEffects(state,owner)[key],value+(additional[key]||0),`final ${key}`);
 if(figureRun){
  assert.equal(figureActive(state,'senate','scholar'),true,'the Great Figure must still be active at month 36');
  assert.deepEqual(state.development.senate.slots.culture,[plan.idea,'ancestral-rites']);
  assert.equal(state.development.senate.slots.government.length,1);
  assert.equal(activeEffects(state,'senate').ancestralRites,1);
  assert.equal(activeEffects(state,'senate').upkeep,5);
 }
 if(owner==='egypt'&&religionRun){
  assert.equal(state.development.egypt.slots.culture[0],'egyptian-temple-revenues');
  assert.equal(state.religion.egypt.policy,'local-rites');
  assert.equal(state.development.egypt.knownMaterial.includes('roadmaking'),true);
  assert.ok(state.regions.find(r=>r.id==='egypt').priesthood.influence>openingPriest,'funded rites and temple policy must strengthen local priesthood');
 }
 const aiProgress=Object.entries(initialAi).filter(([id,before])=>{const d=state.development[id];return d&&(
  d.knownMaterial.length>before.material||d.knownIdeas.length>before.ideas||state.regions.filter(r=>r.owner===id).reduce((n,r)=>n+r.buildings.length,0)>before.buildings
 )}).map(([id])=>id);
 assert.ok(aiProgress.length>0,`${owner}: AI courts should research or build during a 36-month campaign`);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({owner,route:legacyRun?'historical save upgrade':religionRun?'temple and rites':figureRun?'scholar and culture expansion':'national idea and workshop',elapsed,actions,knownMaterial:state.development[owner].knownMaterial.includes(material),active:state.development[owner].slots[plan.category][0],cultureSlots:figureRun?state.development.senate.slots.culture:undefined,activeEffects:Object.fromEntries(Object.keys(idea.effects).map(key=>[key,activeEffects(state,owner)[key]])),religion:religionRun?{policy:state.religion.egypt.policy,temple:state.development.egypt.slots.culture[0],priestBefore:openingPriest,priestAfter:state.regions.find(r=>r.id==='egypt').priesthood.influence,monthlyTempleCost:templeGuaranteeExpense(state,'egypt')}:undefined,aiProgress,treasury:state.factions[owner].treasury,stability:state.factions[owner].stability,pageErrors:errors.length,missingAssets:missing.length}));
 await page.close();
 }
}finally{await browser.close()}
