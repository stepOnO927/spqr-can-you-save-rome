// A Senate opening with an extra Caesarian war reserve is imported through
// the player's JSON control. Every fleet command and turn uses the actual UI.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {newGrandGame} from '../engine.js';
import {BUILDINGS} from '../development.js';

const root=resolve(import.meta.dirname,'..');
const output=resolve(root,'outputs/senate-naval-battle-browser');
await mkdir(output,{recursive:true});
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.setDefaultTimeout(30000);
const errors=[],missing=[],timeline=[];
const extended=process.env.SPQR_NAVAL_EXTENDED==='1';
const pressure=process.env.SPQR_NAVAL_PRESSURE==='1';
const campaignMonths=Number(process.env.SPQR_NAVAL_MONTHS||36);
assert.ok(Number.isInteger(campaignMonths)&&campaignMonths>=36&&campaignMonths<=144,'extended campaign months must be between 36 and 144');
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
const fleet='senate-adriatic';
const order=async(kind,target)=>{
 await page.locator('#naval').click();
 await page.locator(`[data-order-kind="${fleet}"]`).selectOption(kind);
 const choices=page.locator(`[data-order-target="${fleet}"]`);
 assert.ok(await choices.locator(`option[value="${target}"]`).count(),`${kind} must offer ${target}`);
 await choices.selectOption(target);
 await page.locator(`[data-order="${fleet}"]`).click();
 assert.equal(await page.locator('#naval-feedback').innerText(),'');
};
const snapshot=async()=>page.evaluate(()=>{
 const s=JSON.parse(localStorage.getItem('spqr-save-1'));
 const f=s.naval.fleets.find(item=>item.id==='senate-adriatic');
 const battle=s.naval.reports.find(item=>item.kind==='battle'&&item.participants?.includes('senate-adriatic'));
 return {date:`${s.month}/${Math.abs(s.year)} BCE`,port:f?.port,zone:f?.zone,hull:f?.hull,supply:f?.supply,order:f?.order?.kind||null,battle:battle?{id:battle.id,zone:battle.zone,winner:battle.winner,ownLoss:battle.losses?.['senate-adriatic'],withdrawal:battle.withdrawals?.['senate-adriatic']}:null};
});
try{
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep)){await route.abort();return}
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded'});
 await page.locator('#start-overlay').waitFor({state:'visible'});
 const state=newGrandGame('senate');state.seed=14;state.difficulty='standard';state.factions.caesar.treasury=250;
 await page.locator('#upload-save-file').setInputFiles({name:'senate-seed-14.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(state))});
 await page.locator('#start-overlay').waitFor({state:'hidden'});
 assert.equal(await page.locator('#turn-date').innerText().then(text=>text.includes('49')),true);
 await order('intercept','adriatic');
 timeline.push({turn:0,event:'intercept ordered'});
 let battleSeen=false,returnOrdered=false,returned=false;
 for(let turn=1;turn<=60;turn++){
  if(await page.locator('#victory-continue').isVisible())await page.locator('#victory-continue').click();
  const before=await page.locator('#turn-date').innerText();
  await page.locator('#advance').click();
  await page.waitForFunction(value=>document.querySelector('#turn-date')?.innerText!==value,before,{timeout:30000});
  if(await page.locator('#victory-continue').isVisible())await page.locator('#victory-continue').click();
  await page.locator('#save').click();
  const audit=await snapshot();
  if(audit.battle&&!battleSeen){
   battleSeen=true;
   await page.locator('#naval').click();
   await page.locator('[data-naval-tab="reports"]').click();
   const report=await page.locator('.naval-content').innerText();
   assert.match(report,/NAVAL BATTLE|COORDINATED NAVAL BATTLE/);
   assert.match(report,/Friendly sailor casualties/);
   assert.match(report,/power factor.*Crew experience.*Hull damage: .*% → .*%/s);
   assert.match(report,/sailing back to a friendly harbor/);
   await page.screenshot({path:resolve(output,'naval-battle-en.png')});
   await page.locator('#language').click();
   assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
   assert.match(await page.locator('.naval-content').innerText(),/海战|协同海战/);
   assert.match(await page.locator('.naval-content').innerText(),/返往友方港口/);
   assert.match(await page.locator('.fleet-action').first().innerText(),/战力系数.*船员经验.*船体损伤: .*% → .*%/s);
   await page.screenshot({path:resolve(output,'naval-battle-zh.png')});
   await page.setViewportSize({width:390,height:844});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'the mobile battle report must fit the screen width');
   const damageLine=page.locator('.fleet-action p').filter({hasText:'船体损伤'}).first();
   await damageLine.scrollIntoViewIfNeeded();
   assert.ok(await damageLine.evaluate(el=>{
    const box=el.getBoundingClientRect();
    return box.left>=0&&box.right<=innerWidth+1&&box.top>=0&&box.bottom<=innerHeight+1&&el.contains(document.elementFromPoint(box.left+8,box.top+6));
   }),'a player can scroll to the friendly hull damage without obstruction');
   await page.screenshot({path:resolve(output,'naval-battle-zh-mobile.png')});
   await page.setViewportSize({width:1440,height:900});
   await page.locator('#language').click();
   timeline.push({turn,event:'battle report',...audit});
  }
  if(battleSeen&&!returnOrdered&&audit.hull>0){
   assert.equal(audit.order,'return','the defeated surviving fleet must leave its intercept automatically');
   assert.equal(audit.battle.withdrawal,'returning');
   returnOrdered=true;timeline.push({turn,event:'automatic retreat'});
  }
  if(returnOrdered&&audit.port){
   returned=true;timeline.push({turn,event:'docked',...audit});break;
  }
  if(turn%12===0)timeline.push({turn,event:'annual snapshot',...audit});
 }
 assert.ok(battleSeen&&returnOrdered&&returned,'intercept, actual battle, report, retreat and docking must complete');
 await page.locator('#load').click();
 const restored=await snapshot();
 assert.equal(restored.port,timeline.find(item=>item.event==='docked').port);
 const battleIds=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')).naval.reports.filter(r=>r.kind==='battle'&&r.participants?.includes('senate-adriatic')).map(r=>r.id));
 assert.equal(battleIds.filter(id=>id===timeline.find(item=>item.event==='battle report').battle.id).length,1,'the original battle evidence must survive reload exactly once');
 if(extended){
  if(restored.port!=='italiaS'){
   await order('return','italiaS');
   for(let turn=0;turn<6;turn++){
    const before=await page.locator('#turn-date').innerText();
    await page.locator('#advance').click();
    await page.waitForFunction(value=>document.querySelector('#turn-date')?.innerText!==value,before,{timeout:30000});
    await page.locator('#save').click();
    if((await snapshot()).port==='italiaS')break;
   }
   assert.equal((await snapshot()).port,'italiaS','the player can choose a safer harbor after automatic withdrawal');
   timeline.push({event:'player moved to Brundisium after automatic withdrawal'});
  }
  // Continue the same battle-damaged campaign through actual harbor, trade,
  // supply and troop-transport controls; inspect the save only after turns.
  const saved=async()=>{await page.locator('#save').click();return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')))};
  const buildHarborFacility=async(kind,current)=>{
   const site=page.locator('.grand-site[data-site="t075"]');
   await site.evaluate(element=>element.click());
   const building=BUILDINGS.find(item=>item.id===kind);
   assert.ok(building,`known building ${kind}`);
   for(const [material,amount] of Object.entries(building.materials)){
    let held=current.development.senate.materials[material]||0;
    while(held<amount){
     await page.locator(`[data-buy-material="${material}"]`).click();
     held=(await saved()).development.senate.materials[material];
    }
   }
   assert.equal(await page.locator(`[data-build="${kind}"]`).isEnabled(),true,`${kind} must be available at the player-held eastern harbor`);
   await page.locator(`[data-build="${kind}"]`).click();
   const updated=await saved();
   assert.equal(updated.regions.find(r=>r.id==='t075').construction?.buildingId,kind);
   timeline.push({event:`player began ${kind} at eastern harbor`,date:`${updated.year}/${updated.month}`,treasury:updated.factions.senate.treasury});
  };
  const merchantBefore=(await saved()).naval.fleets.filter(f=>f.owner==='senate').reduce((total,f)=>total+(f.ships.merchant||0),0);
  await page.locator('#naval').click();
  await page.locator('[data-naval-tab="yards"]').click();
  await page.locator('[data-ship-type="italiaS"]').selectOption('merchant');
  await page.locator('[data-build-ship="italiaS"]').click();
  assert.equal(await page.locator('[data-cancel-build="italiaS"]').count(),1,'the paid merchant hull must enter the Brundisium yard');
  timeline.push({event:'merchant keel laid',treasury:(await saved()).factions.senate.treasury});
  await page.locator('[data-naval-tab="fleets"]').click();
  const commander=await page.locator(`[data-commander="${fleet}"] option[value]:not([value=""])`).first().getAttribute('value');
  assert.ok(commander,'a free Senate naval commander must be available');
  assert.match(await page.locator(`[data-commander="${fleet}"] option[value="${commander}"]`).innerText(),/Naval skill \d+\/100/,'the appointment shows the game rating before paying');
  await page.locator('#language').click();
  assert.match(await page.locator(`[data-commander="${fleet}"] option[value="${commander}"]`).innerText(),/海军能力 \d+\/100/);
  await page.locator('#language').click();
  await page.locator(`[data-commander="${fleet}"]`).selectOption(commander);
  await page.locator(`[data-appoint="${fleet}"]`).click();
  assert.equal(await page.locator(`[data-appoint="${fleet}"]`).isDisabled(),true);
  timeline.push({event:'commander appointed',commander});
  const easternPort=page.locator('.grand-site[data-site="t075"]');
  await easternPort.evaluate(element=>element.click());
  assert.equal(await page.locator('#recruit-region').isEnabled(),true);
  await page.locator('#recruit-region').click();
  assert.match(await page.locator('#recruit-feedback').innerText(),/Recruited/);
  const afterRecruit=await saved(),newArmy=afterRecruit.armies.find(a=>a.owner==='senate'&&a.region==='t075'&&!['italy','pompey','spain'].includes(a.id));
  assert.ok(newArmy&&newArmy.men>=3000,'the actual port recruitment must form a transportable army');
  timeline.push({event:'eastern garrison recruited',army:newArmy.id,treasury:afterRecruit.factions.senate.treasury});
  await page.locator('#naval').click();
  await page.locator(`[data-order-kind="${fleet}"]`).selectOption('supply');
  await page.locator(`[data-order-target="${fleet}"]`).selectOption('t075');
  assert.match(await page.locator(`[data-sea-risk="${fleet}"]`).innerText(),/3\/49 BCE.*estimated ships.*low confidence/);
  const hiddenCountCheck=await page.evaluate(async()=>{
   const {renderNavalPanel}=await import('./naval-ui.js?v=135');
   const campaign=JSON.parse(localStorage.getItem('spqr-save-1')),root=document.createElement('div');
   const warning=()=>{
    renderNavalPanel({state:campaign,lang:'en',root,section:'fleets',onAction:()=>{},onZone:()=>{},onPort:()=>{}});
    const kind=root.querySelector('[data-order-kind="senate-adriatic"]');kind.value='supply';kind.dispatchEvent(new Event('change'));
    const target=root.querySelector('[data-order-target="senate-adriatic"]');target.value='t075';target.dispatchEvent(new Event('change'));
    return root.querySelector('[data-sea-risk="senate-adriatic"]').textContent;
   };
   const before=warning(),enemy=campaign.naval.fleets.find(f=>f.id==='caesar-adriatic');
   enemy.ships={quinquereme:99};enemy.sailors=30000;
   return {before,after:warning()};
  });
  assert.equal(hiddenCountCheck.before,hiddenCountCheck.after,'changing hidden actual enemy ships must not change the player warning');
  await page.locator('#language').click();
  await page.locator(`[data-order-kind="${fleet}"]`).selectOption('supply');
  await page.locator(`[data-order-target="${fleet}"]`).selectOption('t075');
  assert.match(await page.locator(`[data-sea-risk="${fleet}"]`).innerText(),/前49年3月.*估计.*可信度低/);
  await page.locator('#language').click();
  // After the defeat, keep the squadron in harbor until the visible hull and
  // crew have recovered. Sailing immediately is a real, costly second defeat.
  let shipBuilt=false,refitted=false,elapsed=0;
  for(;elapsed<12;elapsed++){
   const before=await page.locator('#turn-date').innerText();await page.locator('#advance').click();
   await page.waitForFunction(value=>document.querySelector('#turn-date')?.innerText!==value,before);
   if(await page.locator('#victory-continue').isVisible())await page.locator('#victory-continue').click();
   const state=await saved();
   shipBuilt||=!state.naval.queues.some(q=>q.owner==='senate'&&q.port==='italiaS')&&state.naval.fleets.filter(f=>f.owner==='senate').reduce((total,f)=>total+(f.ships.merchant||0),0)>merchantBefore;
   const squadron=state.naval.fleets.find(f=>f.id===fleet),required=Object.entries(squadron.ships).reduce((total,[type,count])=>total+({trireme:180,transport:70,merchant:45,light:65,quadrireme:250,quinquereme:310}[type]||0)*count,0);
   refitted=squadron.port==='italiaS'&&squadron.hull===100&&squadron.sailors>=required*.9;
   if(refitted&&shipBuilt)break;
  }
  assert.ok(refitted,'the battered squadron must recover in harbor before another sortie');
  assert.ok(shipBuilt,'the yard must finish a real merchant vessel');
  let state=await saved();
  timeline.push({event:'refitted and merchant completed',date:`${state.year}/${state.month}`,hull:state.naval.fleets.find(f=>f.id===fleet)?.hull,crew:state.naval.fleets.find(f=>f.id===fleet)?.sailors});
  await order('supply','t075');
  let supplied=false;
  for(let turn=0;turn<6;turn++){
   const before=await page.locator('#turn-date').innerText();await page.locator('#advance').click();
   await page.waitForFunction(value=>document.querySelector('#turn-date')?.innerText!==value,before);
   if(await page.locator('#victory-continue').isVisible())await page.locator('#victory-continue').click();
   state=await saved();
   supplied=(state.naval.reports||[]).some(r=>r.kind==='supply-delivery'&&r.port==='t075'&&r.fleetId===fleet);
   if(supplied)break;
  }
  assert.ok(supplied,'the refitted fleet must deliver real food to the eastern port');
  timeline.push({event:'supply delivered',date:`${state.year}/${state.month}`,portFood:state.naval.provisions.t075?.food||0,fleetPort:state.naval.fleets.find(f=>f.id===fleet)?.port});
  await page.locator('#naval').click();
  await page.locator('[data-naval-tab="fleets"]').click();
  const embark=page.locator(`[data-transport-target="${newArmy.id}"]`);
  assert.ok(await embark.count(),'the eastern garrison must have a transport control');
  assert.ok(await embark.locator('option[value="italiaS"]').count(),'Brundisium must be a legal sea destination');
  await embark.selectOption('italiaS');
  assert.match(await page.locator(`[data-transport-risk="${newArmy.id}"]`).innerText(),/9\/49 BCE.*estimated ships.*low confidence/);
  assert.equal(await page.locator(`[data-transport="${newArmy.id}"]`).isEnabled(),true);
  await page.locator(`[data-transport="${newArmy.id}"]`).click();
  assert.equal(await page.locator('#naval-feedback').innerText(),'');
  state=await saved();
  assert.equal(state.armies.find(a=>a.id===newArmy.id)?.move?.sea,true);
  timeline.push({event:'army embarked',army:newArmy.id,fleet:state.armies.find(a=>a.id===newArmy.id)?.move?.transportFleetId});
  let landed=false;
  for(let turn=0;turn<8;turn++){
   const before=await page.locator('#turn-date').innerText();await page.locator('#advance').click();
   await page.waitForFunction(value=>document.querySelector('#turn-date')?.innerText!==value,before);
   if(await page.locator('#victory-continue').isVisible())await page.locator('#victory-continue').click();
   state=await saved();
   if(state.armies.find(a=>a.id===newArmy.id)?.region==='italiaS'){landed=true;break}
  }
  assert.ok(landed,'the recruited army must actually cross and disembark');
  timeline.push({event:'army landed at Brundisium',date:`${state.year}/${state.month}`,army:newArmy.id,treasury:state.factions.senate.treasury});
  await page.locator('#naval').click();await page.locator('[data-naval-tab="trade"]').click();
  const englishTrade=await page.locator('.naval-content').innerText();
  assert.match(englishTrade,/Grain|Merchant|Cargo/);
  await page.locator('#language').click();
  assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
  assert.match(await page.locator('.naval-content').innerText(),/谷物|商船|货物/);
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.setViewportSize({width:1440,height:900});
  await page.locator('#language').click();
  const snapshots=[];
  const startMonth=-49*12+1;
  let patrols=0,blockades=0,returns=0,repairDiversion=false,repairProof=false,damagedHull=0,deliveredCargo=0,tradeMonths=0;
  let lateRepairBought=false,lateRepairRecovered=false,lateRepairStartHull=0,lateRepairNote='';
  while(state.year*12+state.month-startMonth<campaignMonths){
   if(await page.locator('.ending-achievements').count())break;
   if(await page.locator('#victory-continue').isVisible())await page.locator('#victory-continue').click();
   const squadron=state.naval.fleets.find(f=>f.id===fleet);
   if(squadron?.hull>0&&Object.values(squadron.ships).some(count=>count>0)){
    const elapsedMonths=state.year*12+state.month-startMonth;
    const harbor=state.regions.find(r=>r.id===squadron.port);
    const repairHarbor=state.regions.find(r=>r.id===repairDiversion);
    if(campaignMonths>120&&elapsedMonths>=120&&squadron.port&&harbor?.buildings?.includes('shipyard')&&squadron.hull<90&&(state.development.senate.materials.timber||0)<1&&!lateRepairBought){
     await page.locator('#naval').click();await page.locator('[data-naval-tab="fleets"]').click();
     lateRepairNote=await page.locator(`[data-hull-repair="${fleet}"]`).innerText();
     assert.match(lateRepairNote,/repairs are paused.*timber/);
     const purchaseSite=state.regions.find(r=>r.id==='t075'&&r.owner==='senate');
     assert.ok(purchaseSite,'an owned eastern port must remain available for the material purchase');
     await page.locator('.grand-site[data-site="t075"]').evaluate(element=>element.click());
     await page.locator('[data-buy-material="timber"]').click();
     const paid=await saved();
     assert.ok(paid.development.senate.materials.timber>=1,'a paid purchase must reach the national stores');
     lateRepairBought=true;lateRepairStartHull=squadron.hull;
     timeline.push({event:'player bought timber after late naval battle',date:`${state.year}/${state.month}`,hull:squadron.hull,repairNote:lateRepairNote,timber:paid.development.senate.materials.timber});
    }else if(campaignMonths>=68&&elapsedMonths>=36&&!repairDiversion&&squadron.port&&!harbor?.buildings?.includes('shipyard')&&squadron.hull<90){
     await page.locator('#naval').click();await page.locator('[data-naval-tab="fleets"]').click();
     assert.match(await page.locator(`[data-hull-repair="${fleet}"]`).innerText(),/no shipyard.*will not repair/);
     await page.locator('#language').click();
     assert.match(await page.locator(`[data-hull-repair="${fleet}"]`).innerText(),/没有造船厂.*不会在这里修复/);
     await page.locator('#language').click();
     damagedHull=squadron.hull;
     await page.locator(`[data-order-kind="${fleet}"]`).selectOption('return');
     const legal=await page.locator(`[data-order-target="${fleet}"] option`).evaluateAll(options=>options.map(option=>option.value));
     const yard=state.regions.find(region=>region.owner==='senate'&&region.buildings?.includes('shipyard')&&legal.includes(region.id));
     if(yard){
      await order('return',yard.id);repairDiversion=yard.id;returns++;
      timeline.push({event:'player redirected damaged fleet to shipyard',date:`${state.year}/${state.month}`,from:squadron.port,to:yard.id,hull:damagedHull});
     }else{
      assert.match(await page.locator(`[data-hull-repair="${fleet}"]`).innerText(),/No friendly shipyard remains.*build port facilities first if needed, then a shipyard/);
      await page.locator('#language').click();
      assert.match(await page.locator(`[data-hull-repair="${fleet}"]`).innerText(),/己方已无造船厂.*先建港口设施.*再建造船厂/);
      await page.locator('#language').click();
      await buildHarborFacility('port',state);
      repairDiversion='t075';
      timeline.push({event:'player informed that all friendly shipyards were lost',date:`${state.year}/${state.month}`,port:squadron.port,hull:damagedHull});
     }
    }else if(repairDiversion==='t075'&&!repairProof&&repairHarbor?.buildings?.includes('port')&&!repairHarbor?.buildings?.includes('shipyard')&&!repairHarbor?.construction){
     await buildHarborFacility('shipyard',state);
    }else if(repairDiversion==='t075'&&repairHarbor?.buildings?.includes('shipyard')&&squadron.hull<90&&squadron.port!=='t075'&&squadron.order?.kind!=='return'){
     await order('return','t075');returns++;
     timeline.push({event:'player sent damaged fleet to rebuilt shipyard',date:`${state.year}/${state.month}`,from:squadron.port,to:'t075',hull:squadron.hull});
    }else if(repairDiversion==='t075'&&squadron.port==='t075'&&repairHarbor?.buildings?.includes('shipyard')&&squadron.hull<(pressure?90:100)&&(state.development.senate.materials.timber||0)<1){
     await page.locator('.grand-site[data-site="t075"]').evaluate(element=>element.click());
     await page.locator('[data-buy-material="timber"]').click();
     timeline.push({event:'player bought timber for fleet repairs',date:`${state.year}/${state.month}`,hull:squadron.hull});
    }else if(repairDiversion&&!repairProof&&squadron.port===repairDiversion&&squadron.hull>damagedHull){
     repairProof=true;
    }else if(!squadron.port&&(squadron.supply<35||squadron.hull<45)&&squadron.order?.kind!=='return'){
     const safePort=state.regions.find(r=>r.id==='italiaS'&&r.owner==='senate')?'italiaS':'t075';
     await order('return',safePort);returns++;
    }else if(squadron.port&&!squadron.order&&squadron.supply>=75&&squadron.hull>=(pressure?90:70)&&state.factions.senate.treasury>=50&&!(repairDiversion==='t075'&&!repairProof)){
     if(pressure&&elapsedMonths>=36&&state.regions.find(r=>r.id==='cisalpine')?.owner==='caesar'){
      await order('blockade','cisalpine');blockades++;
     }else{await order('patrol','adriatic');patrols++}
    }
   }
   if(await page.locator('#advance').isDisabled())break;
   const before=await page.locator('#turn-date').innerText();await page.locator('#advance').click();
   await page.waitForFunction(value=>document.querySelector('#turn-date')?.innerText!==value,before);
   if(await page.locator('#settlement-decline').isVisible()){
    await page.locator('#settlement-decline').click();
    timeline.push({event:'player declined civil settlement to continue naval campaign',date:await page.locator('#turn-date').innerText()});
   }
   if(await page.locator('#victory-continue').isVisible())await page.locator('#victory-continue').click();
   state=await saved();
   if(lateRepairBought&&state.naval.fleets.find(f=>f.id===fleet)?.hull>lateRepairStartHull)lateRepairRecovered=true;
   const elapsedMonths=state.year*12+state.month-startMonth;
   if(elapsedMonths%12===0)console.error(`Naval campaign: ${elapsedMonths}/${campaignMonths} months; fleet hull ${state.naval.fleets.find(f=>f.id===fleet)?.hull ?? 'lost'}`);
   const delivered=state.naval.routes.filter(route=>route.last?.year===state.year&&route.last?.month===state.month&&route.last.reason==='delivered');
   deliveredCargo+=delivered.reduce((total,route)=>total+route.last.amount,0);
   if(delivered.length)tradeMonths++;
   if(elapsedMonths%6===0){
    const ownFleet=state.naval.fleets.find(f=>f.id===fleet),route=state.naval.routes.find(r=>r.id==='egypt-italy');
    snapshots.push({elapsedMonths,date:`${state.year}/${state.month}`,treasury:state.factions.senate.treasury,food:state.factions.senate.food,territories:state.regions.filter(r=>r.owner==='senate').length,civilWar:state.wars.some(w=>w.includes('senate')&&w.includes('caesar')),factions:Object.fromEntries(['senate','caesar'].map(owner=>[owner,{territories:state.regions.filter(r=>r.owner===owner).length,treasury:state.factions[owner].treasury,food:state.factions[owner].food,armies:state.armies.filter(a=>a.owner===owner&&a.men>0).map(a=>({region:a.region,men:a.men,move:a.move?.target||null}))}])),fleet:{port:ownFleet?.port,zone:ownFleet?.zone,hull:ownFleet?.hull,supply:ownFleet?.supply,sailors:ownFleet?.sailors,order:ownFleet?.order?.kind},grainTrade:route?.last?.reason,tradeRoutes:state.naval.routes.map(route=>({id:route.id,reason:route.last?.reason,amount:route.last?.amount,origin:route.from,destination:route.to})),deliveredCargo,tradeMonths,navalBattles:state.naval.reports.filter(r=>r.kind==='battle').length,pirateClashes:state.naval.reports.filter(r=>r.kind==='pirate-clash').length});
    if([24,60].includes(elapsedMonths)){
     const date=await page.locator('#turn-date').innerText(),reports=state.naval.reports.map(r=>r.id);
     const beforeReload={treasury:state.factions.senate.treasury,harbor:[...state.regions.find(r=>r.id==='t075').buildings],hull:ownFleet.hull};
     await page.locator('#load').click();
     assert.equal(await page.locator('#turn-date').innerText(),date);
     const restored=await saved();assert.deepEqual(restored.naval.reports.map(r=>r.id),reports);
     assert.deepEqual({treasury:restored.factions.senate.treasury,harbor:restored.regions.find(r=>r.id==='t075').buildings,hull:restored.naval.fleets.find(f=>f.id===fleet).hull},beforeReload);
     if(elapsedMonths===60&&repairProof)assert.ok(beforeReload.harbor.includes('shipyard'),'the rebuilt shipyard must survive the five-year reload once repairs occur');
     timeline.push({event:elapsedMonths===24?'two-year naval save reloaded':'five-year naval save reloaded',date,repairDiversion,repairProof,harbor:beforeReload.harbor,hull:beforeReload.hull});
    }
   }
  }
  const finalAudit={campaignMonths,reachedMonths:state.year*12+state.month-startMonth,patrols,blockades,returns,repairDiversion,repairProof,lateRepairBought,lateRepairRecovered,lateRepairNote,deliveredCargo,tradeMonths,snapshots,timeline,
   fleets:state.naval.fleets.filter(f=>['senate','caesar'].includes(f.owner)).map(f=>({id:f.id,owner:f.owner,port:f.port,zone:f.zone,ships:f.ships,hull:f.hull,supply:f.supply,reserve:f.reserve,order:f.order?.kind||null})),
   reportKinds:Object.fromEntries([...new Set(state.naval.reports.map(r=>r.kind))].map(kind=>[kind,state.naval.reports.filter(r=>r.kind===kind).length])),errors,missing};
  await writeFile(resolve(output,`extended-${campaignMonths}-month-audit.json`),JSON.stringify(finalAudit,null,2));
  assert.equal(finalAudit.reachedMonths,campaignMonths,`the continued naval campaign must reach ${campaignMonths} real months`);
  assert.ok(patrols>0&&returns>0,'the player must rotate a fleet between station and port');
  if(pressure)assert.ok(blockades>0,'the player must issue a real blockade against the hostile port');
  if(repairDiversion)assert.ok(repairProof,`a triggered repair diversion must restore hull through actual controls: ${JSON.stringify({repairDiversion,repairProof,patrols,returns,lastFleet:snapshots.at(-1)?.fleet})}`);
  if(lateRepairBought)assert.ok(lateRepairRecovered,'a paid timber purchase must resume late-war hull repairs');
  assert.ok(snapshots.some(row=>row.navalBattles>0),'the long campaign must retain the naval battle');
  timeline.push({event:`${campaignMonths}-month campaign complete`,patrols,blockades,returns,repairDiversion,repairProof,deliveredCargo,tradeMonths,snapshots,
   fleets:state.naval.fleets.filter(f=>['senate','caesar'].includes(f.owner)).map(f=>({id:f.id,owner:f.owner,port:f.port,zone:f.zone,ships:f.ships,hull:f.hull,supply:f.supply,reserve:f.reserve,order:f.order?.kind||null})),
   reportKinds:Object.fromEntries([...new Set(state.naval.reports.map(r=>r.kind))].map(kind=>[kind,state.naval.reports.filter(r=>r.kind===kind).length]))});
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({extended,timeline,restored,battleIds,errors,missing},null,2));
}finally{await browser.close()}
