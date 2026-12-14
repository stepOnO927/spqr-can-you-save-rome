// Drive the real hosted command UI using only what an English-language player
// can read there. Save contents are opened only for post-turn audit snapshots.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const months=Number(process.env.SPQR_ACTIVE_MONTHS||36);
const commandNavy=process.env.SPQR_ACTIVE_NAVY==='1';
const difficulty=process.env.SPQR_ACTIVE_DIFFICULTY||'standard';
assert.ok(Number.isInteger(months)&&months>=12&&months<=120);
assert.ok(['beginner','standard','veteran'].includes(difficulty));
const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs/senate-active-browser');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.setDefaultTimeout(30000);
const errors=[],missing=[],actions=[],snapshots=[],navalActions=[],victories=[],scouted=new Set(),reinforced=new Set();
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
const routes={
 italy:[['cisalpine','Ravenna'],['t005','Bononia'],['t006','Mutina'],['t004','Placentia'],['t002','Mediolanum']],
 spain:[['t060','Emporiae'],['narbo','Narbo'],['t045','Nemausus'],['t046','Arelate'],['t044','Massilia']],
 pompey:[['t014','Spoletium'],['t011','Arretium'],['italiaN','Ariminum'],['cisalpine','Ravenna'],['t005','Bononia'],['t006','Mutina']]
};
const choose=async(id,month)=>{
 const marker=page.locator(`[data-army="${id}"]`).first();
 if(!await marker.count())return;
 await marker.evaluate(element=>element.click());
 assert.equal(await page.locator('#status').isHidden(),true,'opening a command must dismiss the prior month headline');
 const select=page.locator('#lab-orders select');
 if(!await select.count())return;
 const location=await page.locator('#command-detail .detail-grid b').nth(1).innerText();
 const path=routes[id],index=path.findIndex(([,name])=>name===location);
 const legal=await select.locator('option').evaluateAll(options=>options.filter(option=>option.value&&!option.disabled).map(option=>({target:option.value,name:option.textContent.trim(),owner:[...document.querySelectorAll('.grand-site')].find(site=>site.dataset.site===option.value)?.title?.split(' · ').at(-1)})));
 const planned=index>=0?path[index+1]:null;
 const next=planned&&legal.some(option=>option.target===planned[0])?planned:legal.filter(option=>option.owner==='Caesar').map(option=>[option.target,option.name])[0];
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
 if((men<3000||morale<40)&&(!reinforced.has(key)&&men<7000)){
  await page.locator('#screen-reinforce').click();
  if(!await screen.count()){reinforced.add(key);actions.push({month,id,from:location,target,threat,action:'reinforce'});return}
 }
 if(men<3000||morale<40){await page.locator('#screen-cancel').click();actions.push({month,id,from:location,target,threat,action:'hold-for-recovery'});return}
 if(!scouted.has(key)&&await page.locator('#screen-scouts').isEnabled()){
  await page.locator('#screen-scouts').click();scouted.add(key);actions.push({month,id,from:location,target,threat,action:'scouts'});return;
 }
 if(!reinforced.has(key)&&men<7000){
  await page.locator('#screen-reinforce').click();
  if(!await screen.count()){reinforced.add(key);actions.push({month,id,from:location,target,threat,action:'reinforce'});return}
 }
 await page.locator('#attack-anyway').click();
 actions.push({month,id,from:location,target,threat,action:'attack',assessment:assessment.slice(0,220)});
};
const advance=async()=>{
 if(await page.locator('#victory-continue').isVisible()){
  victories.push(await page.locator('.victory-choice').innerText());
  await page.locator('#victory-continue').click();
 }
 const before=await page.locator('#turn-date').innerText();
 await page.locator('#advance').click();
 await page.waitForFunction(previous=>document.querySelector('#turn-date')?.innerText!==previous,before,{timeout:30000});
 if(await page.locator('#victory-continue').isVisible()){
  victories.push(await page.locator('.victory-choice').innerText());
  await page.locator('#victory-continue').click();
 }
};
const orderNavy=async(month,kind,target)=>{
 await page.locator('#naval').click();
 const fleet='senate-adriatic',kindField=page.locator(`[data-order-kind="${fleet}"]`);
 if(!await kindField.count())return false;
 await kindField.selectOption(kind);
 const targetField=page.locator(`[data-order-target="${fleet}"]`);
 if(!await targetField.locator(`option[value="${target}"]`).count())return false;
 await targetField.selectOption(target);
 await page.locator(`[data-order="${fleet}"]`).click();
 const feedback=await page.locator('#naval-feedback').innerText();
 navalActions.push({month,kind,target,feedback});
 return !feedback;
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
 await page.locator('#roman-faction').selectOption('senate');
 await page.locator('#difficulty').selectOption(difficulty);
 await page.locator('#start-guide').evaluate(element=>{element.checked=false;element.dispatchEvent(new Event('change',{bubbles:true}))});
 await page.locator('#start-free').click();
 await page.locator('.grand-site').first().waitFor({state:'attached'});
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 assert.ok(await page.locator('.grand-site').count()>=80);
 for(let month=0;month<months;month++){
  if(commandNavy&&month===0)assert.equal(await orderNavy(month,'recon','adriatic'),true,'a Senate player must be able to scout the Adriatic from the opening fleet');
  if(commandNavy&&month===2)assert.equal(await orderNavy(month,'return','italiaS'),true,'the scouting fleet must be able to return to Brundisium');
  if(commandNavy&&month===6)await orderNavy(month,'supply','t016');
  for(const id of ['pompey','spain','italy'])await choose(id,month);
  if(month===0)await page.screenshot({path:resolve(output,'opening-orders.png')});
  if(await page.locator('#advance').isDisabled())break;
  await advance();
  if(month%6===5){
   await page.locator('#save').click();
   const snapshot=await page.evaluate(()=>{const state=JSON.parse(localStorage.getItem('spqr-save-1'));return {year:state.year,month:state.month,rome:state.regions.find(region=>region.id==='roma')?.owner,senateTerritories:state.regions.filter(region=>region.owner==='senate').length,treasury:state.factions.senate.treasury,food:state.factions.senate.food,battles:state.battles.length,navalReportKinds:state.naval.reports.filter(report=>report.owner==='senate').map(report=>report.kind),navalOrder:state.naval.fleets.find(fleet=>fleet.id==='senate-adriatic')?.order?.kind||null,outcome:state.campaignOutcome?.winner||null}});
   snapshots.push(snapshot);console.log(JSON.stringify(snapshot));
   if(snapshot.outcome){assert.equal(await page.locator('#situation .situation-title').innerText(),'POSTWAR SITUATION');assert.equal(await page.locator('.identity small').innerText(),'POSTWAR CAMPAIGN');assert.match(await page.locator('.brief h1 + p').innerText(),/The civil war has ended/)}
   if(month===11||month===23){const savedDate=await page.locator('#turn-date').innerText();await page.locator('#load').click();assert.equal(await page.locator('#turn-date').innerText(),savedDate)}
  }
  if(month===11){
   await page.locator('#language').click();assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
   if(snapshots.at(-1)?.outcome){assert.equal(await page.locator('#situation .situation-title').innerText(),'战后态势');assert.equal(await page.locator('.identity small').innerText(),'战后战役')}
   await page.locator('[data-army="pompey"]').first().evaluate(element=>element.click());
   assert.equal(await page.locator('#status').isHidden(),true);
   assert.match(await page.locator('#command-detail').innerText(),/军事侦察|军队所属/);
   await page.locator('#language').click();assert.equal(await page.locator('html').getAttribute('lang'),'en');
  }
 }
 if(process.env.SPQR_ACTIVE_EXPORT_SAVE==='1'){
  await page.locator('#save').click();
  const raw=await page.evaluate(()=>localStorage.getItem('spqr-save-1'));
  assert.ok(raw,'the continuing campaign must save before finalization');
  await writeFile(resolve(output,'postwar-unfinalized.json'),raw);
 }
 await page.screenshot({path:resolve(output,'after-active-play.png')});
 assert.equal(await page.locator('.ending-achievements').count(),0);
 await page.setViewportSize({width:390,height:844});
 await page.locator('[data-army="pompey"]').first().evaluate(element=>element.click());
 assert.equal(await page.locator('#status').isHidden(),true);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.screenshot({path:resolve(output,'active-play-mobile.png')});
 await page.locator('#language').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.screenshot({path:resolve(output,'active-play-mobile-zh.png')});
 await page.locator('#language').click();
 await page.setViewportSize({width:1440,height:900});
 await page.locator('#language').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
 await page.locator('#end-campaign').click();
 await page.locator('.ending-achievements').waitFor({state:'visible'});
 const profileBefore=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
 assert.equal(profileBefore.archive.length,1);
 const download=page.waitForEvent('download');await page.locator('#ending-download').click();
 const finalSave=await readFile(await (await download).path());
 await page.locator('#upload-save-file').setInputFiles({name:'senate-active-final.json',mimeType:'application/json',buffer:finalSave});
 const profileReloaded=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
 assert.equal(profileReloaded.coins,profileBefore.coins);
 if(process.env.SPQR_ACTIVE_REQUIRE_VICTORY==='1')assert.ok(profileReloaded.triumphs?.length,'the requested run must finish with a completed campaign victory');
 await page.locator('#ending-overlay a[href="../legacy/"]').click({noWaitAfter:true});
 await page.waitForURL('**/legacy/',{waitUntil:'commit'});
 let memorial=null;
 if(profileReloaded.triumphs?.length){
  const chosen=profileReloaded.triumphs[0],coins=profileReloaded.coins,rewards=profileReloaded.rewards.length;
  await page.locator('[data-building="arch"]').click();
  await page.locator('#arch-memorial-choice').selectOption(chosen.id);
  await page.locator('#arch-dedicate').click();
  let dedicated=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
  assert.equal(dedicated.memorialRunId,chosen.id);
  assert.equal(dedicated.coins,coins);assert.equal(dedicated.rewards.length,rewards);
  assert.match(await page.locator('.arch-memorial').innerText(),/自选战役纪念/);
  await page.screenshot({path:resolve(output,'earned-victory-arch-zh.png')});
  await page.locator('#nav-lang').click();
  assert.match(await page.locator('.arch-memorial').innerText(),/Chosen campaign memorial/);
  await page.screenshot({path:resolve(output,'earned-victory-arch-en.png')});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('[data-building="arch"]').click();
  dedicated=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
  assert.equal(dedicated.memorialRunId,chosen.id);
  assert.equal(dedicated.coins,coins);assert.equal(dedicated.rewards.length,rewards);
  await page.locator('#back-city').click();
  memorial={runId:chosen.id,coins,rewards};
 }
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
 assert.ok(actions.some(action=>action.action==='scouts'));
 assert.ok(actions.some(action=>action.action==='attack'));
 if(process.env.SPQR_ACTIVE_REQUIRE_VICTORY==='1')assert.ok(actions.some(action=>action.month>=14),'a long player route must keep issuing orders beyond the fixed opening');
 if(commandNavy){
  assert.ok(navalActions.some(action=>action.kind==='recon'&&!action.feedback)&&navalActions.some(action=>action.kind==='return'&&!action.feedback));
  assert.ok(navalActions.some(action=>action.kind==='supply'&&!action.feedback),'the player must be able to send a supply convoy');
  assert.ok(snapshots.some(snapshot=>snapshot.navalReportKinds.includes('supply-delivery')),'the convoy must deliver supplies in the simulation');
 }
 const actionCounts=Object.fromEntries([...new Set(actions.map(item=>item.action))].map(kind=>[kind,actions.filter(item=>item.action===kind).length]));
 console.log(JSON.stringify({months,difficulty,snapshots,actionCounts,navalActions,victoryContinuations:victories.length,actions:process.env.SPQR_ACTIVE_VERBOSE==='1'?actions:actions.slice(-8),totalActions:actions.length,lastActionMonth:Math.max(...actions.map(action=>action.month)),profileCoins:profileReloaded.coins,memorial,debrief,errors,missing},null,2));
}finally{await browser.close()}
