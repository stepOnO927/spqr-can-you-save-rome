import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {IDEA_CATEGORIES,IDEAS,activeEffects} from '../development.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 const plans={egypt:{idea:'egyptian-multiscript-decrees',category:'government'},parthia:{idea:'parthian-arrow-trains',category:'military',materialsFirst:true},bosporus:{idea:'bosporan-grain-stewardship',category:'economy',materialsFirst:true}};
 const chosen=process.env.SPQR_CROSS_CIV;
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
 await page.locator('#entry-foreign-choice').selectOption(owner);
 await page.locator('#entry-foreign').click();
 await page.waitForURL('**/map-lab/');
 const readState=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')));
 let state=await readState(),elapsed=0;
 assert.equal(state.player,owner);
 assert.deepEqual(Object.fromEntries(IDEA_CATEGORIES.map(c=>[c.id,state.development[owner].slots[c.id]])),Object.fromEntries(IDEA_CATEGORIES.map(c=>[c.id,[null]])),`${owner}: five separate starting slots`);
 const initialAi=Object.fromEntries(Object.entries(state.development).filter(([id])=>id!==owner).map(([id,d])=>[id,{material:d.knownMaterial.length,ideas:d.knownIdeas.length,buildings:state.regions.filter(r=>r.owner===id).reduce((n,r)=>n+r.buildings.length,0)}]));
 const idea=IDEAS.find(item=>item.id===plan.idea);
 assert.equal(idea.category,plan.category);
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
  if(owner==='egypt'&&elapsed===26){
   await page.locator('#development').click();await page.locator('[data-dev-page="ideas"]').click();
   await page.locator(`[data-remove-idea="${plan.category}"][data-slot="0"]`).click();
   actions.push({month:elapsed,kind:'remove idea'});
  }
  if(owner==='egypt'&&elapsed===28){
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
  assert.equal(await materialButton.isEnabled(),true,`${owner}: material research must be available`);
  const before=(await readState()).factions[owner].treasury;
  await materialButton.click();state=await readState();
  assert.ok(state.factions[owner].treasury<before);
  actions.push({month:elapsed,kind:'material research',id:material,cost:before-state.factions[owner].treasury});
  state=await awaitKnown('material',material);
  await page.locator('#factions').click();await page.locator(`.faction-directory [data-faction="${owner}"]`).click();await page.locator('#focus-faction').click();
  const homeSite=page.locator(`[data-site="${owner}"]`);
  await homeSite.waitFor({state:'visible',timeout:15000});await homeSite.click();
  const build=page.locator('[data-build="workshop"]');
  if(!await build.isEnabled())console.log(JSON.stringify({owner,month:elapsed,workshopRow:await build.locator('xpath=..').innerText(),cash:state.factions[owner].treasury,materials:state.development[owner].materials}));
  assert.equal(await build.isEnabled(),true,`${owner}: researched workshop must be buildable in home theater`);
  const buildCash=state.factions[owner].treasury;
  await build.click();state=await readState();
  assert.ok(state.factions[owner].treasury<buildCash);
  assert.equal(state.regions.find(r=>r.id===owner)?.construction?.buildingId,'workshop');
  actions.push({month:elapsed,kind:'construction',id:'workshop',cost:buildCash-state.factions[owner].treasury});
 };
 if(plan.materialsFirst)await buildWorkshop();
 await page.locator('#development').click();
 await page.locator('[data-dev-branch="idea"]').click();
 const research=page.locator(`[data-research="${plan.idea}"]`);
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
 while(elapsed<36){
  state=await step();
 }
 assert.ok(state.regions.some(r=>r.owner===owner&&r.buildings.includes('workshop')));
 assert.equal(state.development[owner].slots[plan.category][0],plan.idea);
 for(const [key,value] of Object.entries(idea.effects))assert.equal(activeEffects(state,owner)[key],value,`final ${key}`);
 const aiProgress=Object.entries(initialAi).filter(([id,before])=>{const d=state.development[id];return d&&(
  d.knownMaterial.length>before.material||d.knownIdeas.length>before.ideas||state.regions.filter(r=>r.owner===id).reduce((n,r)=>n+r.buildings.length,0)>before.buildings
 )}).map(([id])=>id);
 assert.ok(aiProgress.length>0,`${owner}: AI courts should research or build during a 36-month campaign`);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({owner,elapsed,actions,knownMaterial:state.development[owner].knownMaterial.includes(material),active:state.development[owner].slots[plan.category][0],activeEffects:Object.fromEntries(Object.keys(idea.effects).map(key=>[key,activeEffects(state,owner)[key]])),aiProgress,treasury:state.factions[owner].treasury,stability:state.factions[owner].stability,pageErrors:errors.length,missingAssets:missing.length}));
 await page.close();
 }
}finally{await browser.close()}
