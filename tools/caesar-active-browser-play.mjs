// Drive the real command UI using player-visible information for decisions.
// Save contents are read for post-turn audit snapshots; an optional test seed
// changes only future random draws before the first order, then reloads via UI.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {nationalBudget,armySupply} from '../engine.js';
import {publicSettlementTerms} from '../campaign-outcome.js';

const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const months=Number(process.env.SPQR_ACTIVE_MONTHS||36);
assert.ok(Number.isInteger(months)&&months>=12&&months<=120);
// The campaign UI has one fixed historical opening. A test seed changes only
// future random draws in a saved opening, which is then loaded through the UI.
const testSeed=process.env.SPQR_ACTIVE_SEED===undefined?null:Number(process.env.SPQR_ACTIVE_SEED);
assert.ok(testSeed===null||(Number.isInteger(testSeed)&&testSeed>=0&&testSeed<=0xffffffff));
const policyIdea=process.env.SPQR_CAESAR_POLICY_IDEA||'';
assert.ok(['','legion-training','frontier-defense','tax-farming','hardline-diplomacy'].includes(policyIdea));
const recoverFleets=process.env.SPQR_CAESAR_RECOVER_FLEETS==='1';
const reserveAdriatic=process.env.SPQR_CAESAR_RESERVE_ADRIATIC==='1';
const proposeSettlement=process.env.SPQR_CAESAR_PROPOSE_SETTLEMENT==='1';
const endOnVictory=process.env.SPQR_CAESAR_END_ON_VICTORY==='1';
const openingTempo=process.env.SPQR_CAESAR_OPENING_TEMPO==='1';
const easternCorridor=process.env.SPQR_CAESAR_EASTERN_CORRIDOR==='1';
const italianLinkUp=process.env.SPQR_CAESAR_ITALIAN_LINK_UP==='1';
const outputTag=process.env.SPQR_ACTIVE_OUTPUT_TAG||'';
assert.ok(!outputTag||/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(outputTag));
const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs',`${policyIdea?`caesar-active-${policyIdea}`:'caesar-active-browser'}${recoverFleets?'-fleet-recovery':''}${outputTag?`-${outputTag}`:''}`);
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.setDefaultTimeout(30000);
const errors=[],missing=[],actions=[],snapshots=[],scouted=new Set(),reinforced=new Set();
const returningFleets=new Set();
const foodInvestment=process.env.SPQR_CAESAR_FOOD_INVEST==='1';
const cashInvestment=process.env.SPQR_CAESAR_CASH_INVEST==='1';
const fiscal=process.env.SPQR_CAESAR_FISCAL==='1';
const rearBuild=process.env.SPQR_CAESAR_REAR_BUILD==='1';
const northDefense=process.env.SPQR_CAESAR_NORTH_DEFENSE==='1';
const westDefense=process.env.SPQR_CAESAR_WEST_DEFENSE==='1';
const adaptiveFront=process.env.SPQR_CAESAR_ADAPTIVE_FRONT==='1';
// Re-target from map ownership alone, independently of the cautious supply
// rule that can suspend every attack as soon as national food turns negative.
const visibleFront=process.env.SPQR_CAESAR_VISIBLE_FRONT==='1';
const continueItalianFront=process.env.SPQR_CAESAR_CONTINUE_ITALIAN_FRONT==='1';
assert.ok(!(northDefense&&westDefense),'Choose one VIII Legion route');
assert.ok(!italianLinkUp||northDefense,'Italian link-up requires VIII to march toward Ariminum');
const allowReinforcement=process.env.SPQR_CAESAR_NO_REINFORCE!=='1';
const reinforcementLimit=Number(process.env.SPQR_CAESAR_REINFORCEMENT_LIMIT||99);
assert.ok(Number.isInteger(reinforcementLimit)&&reinforcementLimit>=0&&reinforcementLimit<=99);
const canReinforce=()=>allowReinforcement&&actions.filter(item=>item.action==='reinforce').length<reinforcementLimit;
const foodBuildingLimit=Number(process.env.SPQR_CAESAR_FOOD_BUILDINGS||3);
const workshopLimit=Number(process.env.SPQR_CAESAR_WORKSHOPS||3);
assert.ok(Number.isInteger(foodBuildingLimit)&&foodBuildingLimit>=1&&foodBuildingLimit<=3);
assert.ok(Number.isInteger(workshopLimit)&&workshopLimit>=1&&workshopLimit<=4);
const foodSites=rearBuild?['t034','t035','t037','t040','t041','t044','t045','t046','t002','t003','t007','t008','narbo','cisalpine']:['t002','t003','t007','t008','t034','t035','t037','t040','t041','t044','t045','t046','narbo','cisalpine'];
const builtFoodSites=new Set();
const builtWorkshopSites=new Set();
let policyResearchStarted=false,policyAdoptionStarted=false;
let earlyItalianReinforced=false;
let highTaxUntil=-1,lastHighTax=-12;
let lastSettlementMonth=-3;
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
const routes={
 xiii:easternCorridor?[['cisalpine','Ravenna'],['italiaN','Ariminum'],['t013','Ancona'],['t012','Perusia'],['t014','Spoletium'],['roma','Roma'],['t016','Ostia']]:[['cisalpine','Ravenna'],['italiaN','Ariminum'],['t011','Arretium'],['t014','Spoletium'],['roma','Roma'],['t016','Ostia']],
 viii:northDefense?[['narbo','Narbo'],['t045','Nemausus'],['t050','Glanum'],['t049','Forum Iulii'],['t004','Placentia'],['t006','Mutina'],['cisalpine','Ravenna'],['italiaN','Ariminum'],...(italianLinkUp?easternCorridor?[['t013','Ancona'],['t012','Perusia'],['t014','Spoletium'],['roma','Roma'],['t016','Ostia']]:[['t011','Arretium'],['t014','Spoletium'],['roma','Roma'],['t016','Ostia']]:[])]:westDefense?[['narbo','Narbo'],['t060','Emporiae']]:[['narbo','Narbo'],['t060','Emporiae'],['hispaniaN','Tarraco']]
};
const selectSurvivingArmy=async()=>{
 for(const id of ['xiii','viii']){
  const marker=page.locator(`[data-army="${id}"]`).first();
  if(await marker.count()){await marker.evaluate(element=>element.click());return true}
 }
 return false;
};
const visibleController=async siteId=>{
 const marker=page.locator(`.grand-site[data-site="${siteId}"]`);
 // Distant site markers detach outside the current atlas view. Recenter with
 // the player's own map control before reading the visible ownership banner.
 if(!await marker.count()){
  await page.locator('#reset').click();
  await marker.waitFor({state:'attached',timeout:20000});
  actions.push({action:'reset-map-to-inspect',siteId});
 }
 const label=await marker.getAttribute('title');
 return label?.split(' · ').at(-1)||null;
};
const choose=async(id,month)=>{
 const marker=page.locator(`[data-army="${id}"]`).first();
 if(!await marker.count())return;
 await marker.evaluate(element=>element.click());
 assert.equal(await page.locator('#status').isHidden(),true,'opening a command must dismiss the prior month headline');
 const select=page.locator('#lab-orders select');
 if(!await select.count())return;
 const location=await page.locator('#command-detail .detail-grid b').nth(1).innerText();
 if(adaptiveFront){
  const supply=Number.parseInt(await page.locator('#command-detail .detail-grid b').nth(5).innerText(),10);
  if(supply<50){
   const retreat=page.locator('#command-detail .operational-orders select');
   const neighbors=await retreat.locator('option[value]:not([value=""])').evaluateAll(options=>options.map(option=>({id:option.value,name:option.textContent})));
   const safe=neighbors.find(option=>['Ariminum','Ravenna','Placentia','Narbo'].includes(option.name))||neighbors[0];
   if(safe&&await page.locator('#command-detail .operational-orders button').last().isEnabled()){
    await retreat.selectOption(safe.id);
    await page.locator('#command-detail .operational-orders button').last().click();
    actions.push({month,id,from:location,target:safe.name,action:'retreat-for-supply',supply});
   }else{
    actions.push({month,id,from:location,action:'no-retreat-route',supply,neighbors:neighbors.map(option=>option.name)});
    const hold=page.locator('#command-detail .operational-orders button').first();
    if(await hold.isEnabled()){await hold.click();actions.push({month,id,action:'hold-position'})}
   }
   return;
  }
 }
 if(italianLinkUp&&id==='xiii'&&location==='Ariminum'){
  if(!earlyItalianReinforced){
   const next=select.locator(`option[value="${easternCorridor?'t013':'t011'}"]`);
   if(await next.count()&&!await next.isDisabled()){
    await select.selectOption(easternCorridor?'t013':'t011');
    await page.locator('#lab-orders button').click();
    if(await page.locator('#screen-reinforce').count()){
     await page.locator('#screen-reinforce').click();
     if(!await page.locator('.prebattle-screen').count()){
      earlyItalianReinforced=true;actions.push({month,id,from:location,action:'reinforce-italian-front'});return;
     }
     actions.push({month,id,from:location,action:'front-reinforcement-rejected',feedback:await page.locator('.recon-feedback').innerText()});
     await page.locator('#screen-cancel').click();
    }
   }
  }
  const partner=page.locator('[data-army="viii"]').first();
  if(await partner.count()){
   await partner.evaluate(element=>element.click());
   const partnerLocation=await page.locator('#command-detail .detail-grid b').nth(1).innerText();
   await marker.evaluate(element=>element.click());
   if(partnerLocation!=='Ariminum'){
    actions.push({month,id,from:location,action:'hold-for-italian-link-up',partnerLocation});return;
   }
  }
 }
 if(id==='xiii'&&process.env.SPQR_CAESAR_GARRISON_ROME==='1'&&location==='Roma'){
  if(!actions.some(item=>item.action==='garrison-rome'))actions.push({month,id,action:'garrison-rome'});
  return;
 }
 const path=routes[id],index=path.findIndex(([,name])=>name===location);
 let next=path[index+1];
 if((adaptiveFront||visibleFront)&&id==='xiii'){
  // All controllers here come from the atlas marker labels; the test never
  // reads hidden army positions or save internals to issue orders.
  const rome=await visibleController('roma');
  if(location==='Roma'&&rome==='Caesar'){
   next=null;
   for(const site of [['t014','Spoletium'],['t016','Ostia'],['t011','Arretium']]){
    const owner=await visibleController(site[0]);
    if(owner&&owner!=='Caesar'){next=site;break}
   }
  }else if(location==='Spoletium'&&rome!=='Caesar')next=['roma','Roma'];
  else if(location==='Spoletium'&&await visibleController('t011')!=='Caesar')next=['t011','Arretium'];
  else if(location==='Arretium'&&rome!=='Caesar')next=['roma','Roma'];
  else if(location==='Arretium'&&await visibleController('t014')==='Caesar')next=['t014','Spoletium'];
  else if(location==='Ostia'&&rome!=='Caesar')next=['roma','Roma'];
 }
 if(continueItalianFront&&id==='xiii'&&await visibleController('roma')==='Caesar'&&['Roma','Ostia','Arretium','Spoletium','Tibur','Praeneste','Tarracina','Capua','Perusia','Ancona'].includes(location)){
  next=null;
  // Extend the operational route using only map ownership and destinations
  // the player's order picker actually permits. No enemy troop data is read.
  for(const site of [['t014','Spoletium'],['t011','Arretium'],['t017','Tibur'],['t018','Praeneste'],['t019','Tarracina'],['t012','Perusia'],['t013','Ancona'],['t021','Capua']]){
   if(site[1]===location)continue;
   const option=select.locator(`option[value="${site[0]}"]`);
   if(!await option.count()||await option.isDisabled())continue;
   const owner=await visibleController(site[0]);
   if(owner&&owner!=='Caesar'){next=site;break}
  }
 }
 if(!next)return;
 const [target,name]=next,option=select.locator(`option[value="${target}"]`);
 if(!await option.count()||await option.isDisabled())return;
 await select.selectOption(target);
 try{await page.locator('#lab-orders button').click({timeout:5000})}catch(error){
  await page.screenshot({path:resolve(output,'blocked-order.png'),fullPage:true});
  const layout=await page.evaluate(()=>{const rect=selector=>document.querySelector(selector)?.getBoundingClientRect().toJSON();return {status:document.querySelector('#status')?.innerText,statusRect:rect('#status'),orderRect:rect('#lab-orders button'),selectionRect:rect('.selection'),viewport:[innerWidth,innerHeight]}});
  throw Error(`Order blocked: ${JSON.stringify(layout)}; ${error.message}`);
 }
 const screen=page.locator('.prebattle-screen');
 if(!await screen.count()){actions.push({month,id,from:location,target,action:'march'});return}
 const assessment=await screen.innerText(),threat=assessment.match(/first crosses enemy-held ([^.]+)\./)?.[1]||name,key=`${id}:${threat}`;
 const detail=await page.locator('#selection-detail').innerText(),men=Number((detail.match(/[\d,]+(?= soldiers)/)||[])[0]?.replaceAll(',',''));
 const morale=Number(await page.locator('#command-detail .detail-grid b').nth(2).innerText());
 const operationalSupply=Number.parseInt(await page.locator('#command-detail .detail-grid b').nth(5).innerText(),10);
 const nationalFood=Number(await page.locator('#command-detail .detail-grid b').nth(6).innerText());
 if(adaptiveFront&&(operationalSupply<60||nationalFood<0)){
  await page.locator('#screen-cancel').click();
  actions.push({month,id,from:location,target,threat,action:'hold-for-supply',operationalSupply,nationalFood});
  return;
 }
 if(canReinforce()&&(men<3000||morale<40)&&(!reinforced.has(key)&&men<7000)){
  await page.locator('#screen-reinforce').click();
  if(!await screen.count()){reinforced.add(key);actions.push({month,id,from:location,target,threat,action:'reinforce'});return}
 }
 if(men<3000||morale<40){await page.locator('#screen-cancel').click();actions.push({month,id,from:location,target,threat,action:'hold-for-recovery'});return}
  if(openingTempo&&month<12&&men>=6000&&morale>=65&&operationalSupply>=65){
   await page.locator('#attack-anyway').click();
   actions.push({month,id,from:location,target,threat,action:'attack-opening-tempo',assessment:assessment.slice(0,220)});
   return;
  }
 if(!scouted.has(key)&&await page.locator('#screen-scouts').isEnabled()){
  await page.locator('#screen-scouts').click();scouted.add(key);actions.push({month,id,from:location,target,threat,action:'scouts'});return;
 }
 if(canReinforce()&&!reinforced.has(key)&&men<7000){
  await page.locator('#screen-reinforce').click();
  if(!await screen.count()){reinforced.add(key);actions.push({month,id,from:location,target,threat,action:'reinforce'});return}
 }
 await page.locator('#attack-anyway').click();
 actions.push({month,id,from:location,target,threat,action:'attack',assessment:assessment.slice(0,220)});
};
const advance=async()=>{
 const before=await page.locator('#turn-date').innerText();
 await page.locator('#advance').click();
 await page.waitForFunction(previous=>document.querySelector('#turn-date')?.innerText!==previous,before,{timeout:30000});
};
const resources=async(month)=>{
 const read=async kind=>Number((await page.locator(`#hud-resources [data-help="${kind}"] b`).innerText()).replace(/[^\d.-]/g,''));
 let treasury=await read('treasury'),food=await read('food');
 await page.locator('#resources-help').click();
 if(fiscal){
  const current=await page.locator('#command-detail [data-tax]:disabled').getAttribute('data-tax');
  if(current==='high'&&month>=highTaxUntil){await page.locator('#command-detail [data-tax="normal"]').click();actions.push({month,action:'normal-tax'})}
  else if(current!=='high'&&treasury<40&&month-lastHighTax>=12){
   await page.locator('#command-detail [data-tax="high"]').click();highTaxUntil=month+2;lastHighTax=month;actions.push({month,action:'high-tax'});
  }
 }
 if(treasury<50&&await page.locator('#war-contribution').isEnabled()){
  await page.locator('#war-contribution').click();actions.push({month,action:'war-contribution'});treasury=await read('treasury');
 }
 if(food<20&&await page.locator('#emergency-provisions').isEnabled()){
  await page.locator('#emergency-provisions').click();actions.push({month,action:'emergency-provisions'});food=await read('food');
 }
 if(treasury<65&&await page.locator('#seize-aerarium').isEnabled()){
  await page.locator('#seize-aerarium').click();actions.push({month,action:'aerarium'});
 }
};
const developFood=async month=>{
 if(!foodInvestment&&!cashInvestment)return;
 if(cashInvestment&&!actions.some(item=>item.action==='research-craft-workshops')){
  await page.locator('#development').click();
  await page.locator('[data-dev-page="research"]').click();
  await page.locator('[data-dev-branch="material"]').click();
  const button=page.locator('[data-research="craft-workshops"]');
  if(await button.isEnabled()){await button.click();actions.push({month,action:'research-craft-workshops'})}
 }
 if(foodInvestment&&(!policyIdea||policyAdoptionStarted)&&!actions.some(item=>item.action==='research-water-management')){
  await page.locator('#development').click();
  await page.locator('[data-dev-page="research"]').click();
  await page.locator('[data-dev-branch="material"]').click();
  const button=page.locator('[data-research="water-control"]');
  if(await button.isEnabled()){await button.click();actions.push({month,action:'research-water-management'})}
 }
 if(cashInvestment&&builtWorkshopSites.size<workshopLimit){
  for(const site of foodSites){
   const marker=page.locator(`.grand-site[data-site="${site}"]`);
   if(!await marker.count()||builtWorkshopSites.has(site))continue;
   await marker.evaluate(element=>element.click());
   const button=page.locator('#command-detail [data-build="workshop"]');
   if(await button.count()&&await button.isEnabled()){
    await button.click();builtWorkshopSites.add(site);actions.push({month,site,action:'build-workshop'});
    if(builtWorkshopSites.size>=workshopLimit)break;
   }
  }
 }
 if(!foodInvestment)return;
 if(builtFoodSites.size>=foodBuildingLimit)return;
 for(const site of foodSites){
  const marker=page.locator(`.grand-site[data-site="${site}"]`);
  if(!await marker.count()||builtFoodSites.has(site))continue;
  await marker.evaluate(element=>element.click());
  const button=page.locator('#command-detail [data-build="irrigation"]');
  if(await button.count()&&await button.isEnabled()){
   await button.click();builtFoodSites.add(site);actions.push({month,site,action:'build-irrigation'});
   if(builtFoodSites.size>=foodBuildingLimit)break;
  }
 }
};
const developPolicy=async month=>{
 if(!policyIdea||policyAdoptionStarted)return;
 await page.locator('#development').click();
 if(!policyResearchStarted){
  await page.locator('[data-dev-page="research"]').click();
  await page.locator('[data-dev-branch="idea"]').click();
  const research=page.locator(`[data-research="${policyIdea}"]`);
  if(await research.isEnabled()){
   await research.evaluate(button=>button.click());
   policyResearchStarted=true;actions.push({month,action:'research-idea',idea:policyIdea});
  }
  return;
 }
 await page.locator('[data-dev-page="ideas"]').click();
 await page.locator(`[data-select-idea="${policyIdea}"]`).click();
 const equip=page.locator(`[data-adopt-idea="${policyIdea}"][data-slot="0"]`);
 if(await equip.isEnabled()){
  await equip.click();policyAdoptionStarted=true;actions.push({month,action:'adopt-idea',idea:policyIdea});
 }
};
const recoverIdleFleets=async month=>{
 if(!recoverFleets)return;
 await page.locator('#naval').click();
 await page.locator('[data-naval-tab="fleets"]').click();
 for(const id of [...returningFleets]){
  const reserve=page.locator(`[data-reserve="${id}"]`);
  if(await reserve.count()&&await reserve.isEnabled()){
   await reserve.click();returningFleets.delete(id);actions.push({month,id,action:'lay-up-returned-fleet'});
  }
 }
 const stranded=await page.locator('[data-return-nearest]').evaluateAll(buttons=>buttons.map(button=>({id:button.dataset.returnNearest,port:button.textContent})));
 for(const {id,port} of stranded){
  const button=page.locator(`[data-return-nearest="${id}"]`);
  if(!await button.count())continue;
  await button.click();returningFleets.add(id);actions.push({month,id,port,action:'return-idle-fleet'});
 }
};
const resolveContinuations=async month=>{
 if(await page.locator('#settlement-decline').count()){
  const offer=await page.locator('.settlement-choice').innerText();
  await page.locator('#settlement-decline').click();actions.push({month,action:'decline-settlement',offer:offer.slice(0,260)});
 }
 if(await page.locator('#victory-continue').count()){
  if(endOnVictory){await page.locator('#victory-end').click();actions.push({month,action:'end-after-victory'})}
  else{await page.locator('#victory-continue').click();actions.push({month,action:'continue-after-victory'})}
 }
};
const attemptSettlement=async month=>{
 if(!proposeSettlement||month-lastSettlementMonth<3||await visibleController('roma')!=='Caesar')return;
 await page.locator('#factions').click();
 await page.locator('.faction-directory [data-faction="senate"]').click();
 const button=page.locator('[data-diplomacy="settlement"]');
 if(!await button.count()||!await button.isEnabled())return;
 const advice=await page.locator('#settlement-advice').innerText();
 if(!advice.startsWith('Public strategic, territorial and own political conditions appear met.'))return;
 await button.click();lastSettlementMonth=month;
 const won=await page.locator('#victory-end').count()>0;
 actions.push({month,action:won?'settlement-accepted':'settlement-rejected',advice});
};
try{
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep)){await route.abort();return}
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded'});
 await page.locator('#start-overlay').waitFor({state:'visible'});
 await page.locator('#roman-faction').selectOption('caesar');
 await page.locator('#difficulty').selectOption('standard');
 await page.locator('#start-guide').evaluate(element=>{element.checked=false;element.dispatchEvent(new Event('change',{bubbles:true}))});
 await page.locator('#start-free').click();
 await page.locator('.grand-site').first().waitFor({state:'attached'});
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 assert.ok(await page.locator('.grand-site').count()>=80);
 if(testSeed!==null){
  await page.locator('#save').click();
  await page.evaluate(seed=>{const key='spqr-save-1',saved=JSON.parse(localStorage.getItem(key));saved.seed=seed;localStorage.setItem(key,JSON.stringify(saved))},testSeed);
  await page.locator('#load').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')).seed),testSeed);
  actions.push({month:0,action:'load-test-seed',seed:testSeed});
 }
 if(process.env.SPQR_CAESAR_RESERVE_FLEETS==='1'||reserveAdriatic){
  await page.locator('#naval').click();
  const fleets=await page.locator('[data-reserve]:enabled').evaluateAll((buttons,onlyAdriatic)=>buttons.map(button=>button.dataset.reserve).filter(id=>!onlyAdriatic||id==='caesar-adriatic'),reserveAdriatic&&process.env.SPQR_CAESAR_RESERVE_FLEETS!=='1');
  for(const id of fleets){await page.locator(`[data-reserve="${id}"]`).click();actions.push({month:0,action:'reserve-fleet',id})}
 }
 let actualMonths=0;
 for(let month=0;month<months;month++){
  if(await page.locator('.ending-achievements').count())break;
  await resolveContinuations(month);
  if(await page.locator('.ending-achievements').count())break;
  await resources(month);
  await developFood(month);
  await developPolicy(month);
  await recoverIdleFleets(month);
  for(const id of ['xiii','viii'])await choose(id,month);
  await attemptSettlement(month);
  if(await page.locator('#victory-continue').count())await resolveContinuations(month);
  if(await page.locator('.ending-achievements').count())break;
  if(month===0)await page.screenshot({path:resolve(output,'opening-orders.png')});
  if(await page.locator('#advance').isDisabled())break;
  await advance();
  actualMonths=month+1;
  // A terminal result can appear on this advance. The ending covers the
  // campaign Save control; audit the exported ending after the loop instead.
  if(await page.locator('.ending-achievements').count())break;
  if(month%6===5){
   await page.locator('#save').click();
   const snapshot=await page.evaluate(()=>{const state=JSON.parse(localStorage.getItem('spqr-save-1')),owned=state.regions.filter(region=>region.owner==='caesar'),relations=Object.entries(state.relations).filter(([key])=>key.split(':').includes('caesar'));return {year:state.year,month:state.month,rome:state.regions.find(region=>region.id==='roma')?.owner,caesarTerritories:owned.length,treasury:state.factions.caesar.treasury,food:state.factions.caesar.food,tax:state.factions.caesar.tax,stability:state.factions.caesar.stability,legitimacy:state.factions.caesar.legitimacy,relationAverage:relations.length?Math.round(relations.reduce((sum,[,value])=>sum+value,0)/relations.length):null,relationMin:relations.length?Math.min(...relations.map(([,value])=>value)):null,activeIdeas:Object.values(state.development.caesar.slots).flat().filter(Boolean),knownIdeas:state.development.caesar.knownIdeas,workshops:owned.filter(region=>region.buildings?.includes('workshop')).length,irrigation:owned.filter(region=>region.buildings?.includes('irrigation')).length,battles:state.battles.length,outcome:state.campaignOutcome?.winner||null}});
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1'))),budget=nationalBudget(saved,'caesar');
   if(process.env.SPQR_ACTIVE_SAVE_STATES==='1')await writeFile(resolve(output,`state-month-${month+1}.json`),JSON.stringify(saved));
   snapshot.budget={tax:Math.round(budget.tax*10)/10,taxFarmingIncome:budget.taxFarmingIncome,armyUpkeep:Math.round(budget.armyUpkeep*10)/10,navyUpkeep:budget.navyUpkeep,buildingIncome:budget.buildingIncome,buildingUpkeep:budget.buildingUpkeep,projectedNet:budget.projectedNet,foodNet:budget.foodNet};
   snapshot.settlement=publicSettlementTerms(saved,'caesar','senate');
   snapshot.fleets=saved.naval.fleets.filter(fleet=>fleet.owner==='caesar').map(fleet=>({id:fleet.id,port:fleet.port,reserve:!!fleet.reserve,order:fleet.order?.kind||null,hull:fleet.hull}));
   snapshot.armies=saved.armies.filter(army=>army.owner==='caesar').map(army=>({id:army.id,region:army.region,men:army.men,morale:army.morale,supply:Math.round(armySupply(saved,army)*100),movingTo:army.move?.to||null,siege:army.siege?.region||null}));
   snapshot.front=Object.fromEntries(['narbo','t060','hispaniaN','cisalpine','italiaN','t011','t014','roma'].map(id=>[id,saved.regions.find(region=>region.id===id)?.owner||null]));
   const eventIds=new Set(saved.campaignEvents.map(event=>event.id));
   assert.equal(eventIds.size,saved.campaignEvents.length,'campaign events must have unique identifiers');
   assert.ok(saved.notifications.every(notification=>eventIds.has(notification.eventId)),'notifications must link to surviving reports');
   snapshot.reports={events:saved.campaignEvents.length,notifications:saved.notifications.length,unread:saved.notifications.filter(item=>!item.read).length,latest:saved.campaignEvents[0]?.type||null};
   snapshots.push(snapshot);console.log(JSON.stringify(snapshot));
   if(month===35||month===71){
    await page.locator('#notifications').click();
    const notificationCards=page.locator('.report-list .report-card');
    assert.equal(await notificationCards.count(),saved.notifications.length,'the notification panel must show every retained dispatch');
    await page.screenshot({path:resolve(output,`notifications-month-${month+1}.png`)});
    if(month===71){
     await page.locator('#mark-all-reports-read').click();
     assert.match(await page.locator('#notifications').innerText(),/\(0\)/);
     await page.locator('#save').click();await page.locator('#load').click();
     await page.locator('#notifications').click();
     assert.match(await page.locator('#command-detail').innerText(),/0 unread/);
     actions.push({month,action:'clear-and-reload-notifications'});
    }
    const location=page.locator('.report-card [data-report-region]').first();
    if(await location.count()){
     const regionId=await location.getAttribute('data-report-region');
     await location.click();
     assert.ok(await page.locator('#selection-title').innerText(),'a notification location link must open a place');
     actions.push({month,action:'inspect-report-location',regionId});
    }
    await page.locator('#chronicle').click();
    assert.equal(await page.locator('.report-list .report-card').count(),saved.campaignEvents.length,'the Chronicle must show retained reports');
   }
   if(month===11||month===23){const savedDate=await page.locator('#turn-date').innerText();await page.locator('#load').click();assert.equal(await page.locator('#turn-date').innerText(),savedDate)}
  }
  if(month===11){
   await page.locator('#language').click();assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
   if(await selectSurvivingArmy()){
    assert.equal(await page.locator('#status').isHidden(),true);
    assert.match(await page.locator('#command-detail').innerText(),/军事侦察|军队所属/);
   }
   await page.locator('#language').click();assert.equal(await page.locator('html').getAttribute('lang'),'en');
  }
 }
 if(!await page.locator('.ending-achievements').count())await resolveContinuations(actualMonths);
 await page.screenshot({path:resolve(output,'after-active-play.png')});
 const terminal=await page.locator('.ending-achievements').count()>0;
 await page.setViewportSize({width:390,height:844});
 if(!terminal){await selectSurvivingArmy();assert.equal(await page.locator('#status').isHidden(),true)}
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.screenshot({path:resolve(output,'active-play-mobile.png')});
 await page.locator(terminal?'#ending-language':'#language').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.screenshot({path:resolve(output,'active-play-mobile-zh.png')});
 await page.locator(terminal?'#ending-language':'#language').click();
 await page.setViewportSize({width:1440,height:900});
 await page.locator(terminal?'#ending-language':'#language').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
 if(!terminal)await page.locator('#end-campaign').click();
 await page.locator('.ending-achievements').waitFor({state:'visible'});
 const profileBefore=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
 assert.equal(profileBefore.archive.length,1);
 const download=page.waitForEvent('download');await page.locator('#ending-download').click();
 const finalSave=await readFile(await (await download).path());
 if(process.env.SPQR_ACTIVE_SAVE_STATES==='1')await writeFile(resolve(output,'final-campaign.json'),finalSave);
 const finalState=JSON.parse(finalSave.toString()).campaign;
 const finalSummary={date:`${finalState.year}/${finalState.month}`,result:finalState.achievementState?.result||null,winner:finalState.campaignOutcome?.winner||null,rome:finalState.regions.find(region=>region.id==='roma')?.owner,caesarTerritories:finalState.regions.filter(region=>region.owner==='caesar').length,treasury:finalState.factions.caesar.treasury,food:finalState.factions.caesar.food,battles:finalState.battles.length};
 await writeFile(resolve(output,'campaign-audit.json'),JSON.stringify({requestedMonths:months,actualMonths,finalSummary,snapshots,actions},null,2));
 await page.locator('#upload-save-file').setInputFiles({name:'caesar-active-final.json',mimeType:'application/json',buffer:finalSave});
 const profileReloaded=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
 assert.equal(profileReloaded.coins,profileBefore.coins);
 await page.locator('#ending-overlay a[href="../legacy/"]').click({noWaitAfter:true});
 await page.waitForURL('**/legacy/',{waitUntil:'commit'});
 let debrief=null;
 if(profileReloaded.coins>=300){
  await page.locator('#nav-shop').click();await page.locator('[data-buy="camp"]').click();
  await page.locator('#nav-city').click();await page.locator('[data-building="camp"]').click();
  assert.ok(await page.locator('[data-veteran-debrief]').count()>0);
  await page.locator('[data-veteran-debrief="0"]').click();
  const reviewed=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
  assert.equal(reviewed.veteranDebriefs.length,1);
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-building="camp"]').click();
  const restored=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
  assert.equal(restored.coins,reviewed.coins);assert.equal(await page.locator('[data-veteran-debrief]').count(),0);
  debrief={coins:reviewed.coins,reviews:reviewed.veteranDebriefs.length};
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 if(!openingTempo)assert.ok(actions.some(action=>action.action==='scouts'));
 assert.ok(actions.some(action=>['attack','attack-opening-tempo'].includes(action.action)));
 assert.ok(finalSummary.battles>0,'the route must reach real combat');
 if(process.env.SPQR_CAESAR_RESERVE_FLEETS==='1'||reserveAdriatic)assert.ok(actions.some(action=>action.action==='reserve-fleet'));
 if(italianLinkUp){assert.ok(earlyItalianReinforced,'the Italian link-up route must pay for its planned front-line reinforcement');assert.ok(actions.some(action=>action.action==='hold-for-italian-link-up'),'the Italian link-up route must actually wait for VIII')}
 if(foodInvestment&&!cashInvestment)assert.ok(actions.some(action=>action.action==='build-irrigation'),'food-first path must build a working channel');
 if(cashInvestment)assert.ok(actions.some(action=>action.action==='build-workshop'),'cash-investment path must build a working workshop');
 if(policyIdea){assert.ok(actions.some(action=>action.action==='research-idea'),'the policy path must issue a paid research order');assert.ok(actions.some(action=>action.action==='adopt-idea'),'the policy path must issue an adoption order');assert.ok(snapshots.some(snapshot=>snapshot.activeIdeas.includes(policyIdea)),'the researched policy must actually become active in the saved campaign')}
 const actionCounts=Object.fromEntries([...new Set(actions.map(item=>item.action))].map(kind=>[kind,actions.filter(item=>item.action===kind).length]));
 const summary={requestedMonths:months,actualMonths,terminal,testSeed,policyIdea,foodInvestment,cashInvestment,fiscal,rearBuild,northDefense,westDefense,adaptiveFront,visibleFront,continueItalianFront,recoverFleets,reserveAdriatic,proposeSettlement,endOnVictory,openingTempo,easternCorridor,italianLinkUp,earlyItalianReinforced,foodBuildingLimit:foodInvestment?foodBuildingLimit:0,workshopLimit:cashInvestment?workshopLimit:0,allowReinforcement,reinforcementLimit,garrisonRome:process.env.SPQR_CAESAR_GARRISON_ROME==='1',snapshots,finalSummary,actionCounts,actions:process.env.SPQR_ACTIVE_VERBOSE==='1'?actions:actions.slice(-8),totalActions:actions.length,profileCoins:profileReloaded.coins,debrief,errors,missing};
 await writeFile(resolve(output,'summary.json'),JSON.stringify(summary,null,2));
 console.log(JSON.stringify(summary,null,2));
}catch(error){
 const failure={message:error.message,url:page.url(),snapshots,actions,errors,missing};
 await writeFile(resolve(output,'failure-audit.json'),JSON.stringify(failure,null,2));
 try{await page.screenshot({path:resolve(output,'failure-screen.png')})}catch{}
 throw error;
}finally{await browser.close()}
