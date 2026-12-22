// A normal Standard Senate opening, commanded through the actual atlas.
// Decisions inspect only the player's fleets and public campaign controls;
// complete save states are read afterward to audit the simulation.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {portZone,seaRoute,reportedHostileFleets,isPortBlockaded,fleetUpkeepDue} from '../naval.js';
import {nationalBudget} from '../engine.js';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs/natural-multitheater-naval');
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const months=Number(process.env.SPQR_NAVAL_MONTHS||120);
const policy=process.env.SPQR_NAVAL_POLICY||'merchant-route';
const contest=['contest-adriatic','contest-cautious','contest-late'].includes(policy);
const testSeed=process.env.SPQR_NAVAL_TEST_SEED?Number(process.env.SPQR_NAVAL_TEST_SEED):null;
// Contest the opening after recon instead of automatically docking.
// The late-only comparison retains the previous first three turns.
const expectBattle=process.env.SPQR_NAVAL_EXPECT_BATTLE==='1'||policy==='contest-adriatic'&&testSeed===211&&months>=120;
assert.ok(Number.isInteger(months)&&months>=36&&months<=144);
assert.ok(['merchant-route','defend-adriatic','contest-adriatic','contest-cautious','contest-late'].includes(policy));
assert.ok(testSeed===null||Number.isInteger(testSeed)&&testSeed>0&&testSeed<=0xffffffff);
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[],actions=[],snapshots=[],tradeEvents=[],decisionTrace=[];
page.setDefaultTimeout(30000);
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
const saved=async()=>{await page.locator('#save').click();return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')))};
const order=async(fleet,kind,target,month)=>{
 await page.locator('#naval').click();
 const kinds=page.locator(`[data-order-kind="${fleet}"]`);
 if(!await kinds.count()){actions.push({month,fleet,kind,target,accepted:false,feedback:'fleet order control unavailable'});return false}
 if(!await kinds.locator(`option[value="${kind}"]`).count()){actions.push({month,fleet,kind,target,accepted:false,feedback:'order kind unavailable'});return false}
 await kinds.selectOption(kind);
 const targets=page.locator(`[data-order-target="${fleet}"]`);
 if(!await targets.locator(`option[value="${target}"]`).count()){actions.push({month,fleet,kind,target,accepted:false,feedback:'target unavailable'});return false}
 await targets.selectOption(target);
 await page.locator(`[data-order="${fleet}"]`).click();
 const feedback=await page.locator('#naval-feedback').innerText();
 actions.push({month,fleet,kind,target,accepted:!feedback,feedback});
 return !feedback;
};
const continueVictory=async()=>{if(await page.locator('#victory-continue').isVisible())await page.locator('#victory-continue').click()};
try{
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded'});
 await page.locator('#start-overlay').waitFor({state:'visible'});
 await page.locator('#roman-faction').selectOption('senate');
 await page.locator('#difficulty').selectOption('standard');
 await page.locator('#start-guide').evaluate(element=>{element.checked=false;element.dispatchEvent(new Event('change',{bubbles:true}))});
 await page.locator('#start-free').click();
 await page.locator('.grand-site').first().waitFor();
 let state=await saved();
 assert.equal(state.player,'senate');assert.equal(state.difficulty,'standard');
 assert.equal(state.factions.caesar.treasury,180,'the historical opening must retain its ordinary resources');
 if(testSeed!==null){
  await page.evaluate(seed=>{const slot=JSON.parse(localStorage.getItem('spqr-save-1'));slot.seed=seed;localStorage.setItem('spqr-save-1',JSON.stringify(slot))},testSeed);
  await page.locator('#load').click();
  state=await saved();
  assert.equal(state.seed,testSeed,'the alternate future roll must survive the start-of-run load');
 }
 const openingSeed=state.seed;
 assert.equal(await order('senate-adriatic','recon','adriatic',0),true);
 assert.equal(await order('market-africa','freight','aegean-textiles',0),true);
 let reached=0,terminal=false;
 for(let turn=1;turn<=months;turn++){
  if(await page.locator('#settlement-decline').isVisible())await page.locator('#settlement-decline').click();
  await continueVictory();
  if(await page.locator('.ending-achievements').count()){terminal=true;break}
  // A real fleet is reassigned from Italian reconnaissance to protection of
  // the Egyptian grain route, then rotates through eastern and Adriatic seas.
  if(policy==='contest-adriatic'&&turn===2)assert.ok(await order('senate-adriatic','patrol','adriatic',turn));
  if(turn===4)await order('senate-adriatic','escort','egypt-italy',turn);
  if(turn===16)await order('senate-adriatic','return','t114',turn);
  if(turn===24)await order('senate-adriatic','patrol','eastern',turn);
  if(turn===32)await order('senate-adriatic','return','italiaS',turn);
  if(turn===40)await order('senate-adriatic','patrol','adriatic',turn);
  if(turn===52)await order('senate-adriatic','return','italiaS',turn);
  if(turn===64)await order('senate-adriatic','escort','levant-luxury',turn);
  if(turn===76)await order('senate-adriatic','return','t114',turn);
  if(turn===88)await order('senate-adriatic','patrol','eastern',turn);
  if(turn===100){
   if(policy==='defend-adriatic'||contest)await order('senate-adriatic','patrol','adriatic',turn);
   else{
    const visible=await saved(),squadron=visible.naval.fleets.find(f=>f.id==='senate-adriatic');
    if(squadron&&!squadron.port){
     const nearest=visible.regions.filter(r=>r.owner==='senate'&&r.port)
      .map(r=>({id:r.id,path:seaRoute(squadron.zone,portZone(r.id))}))
      .filter(r=>r.path).sort((a,b)=>a.path.length-b.path.length||a.id.localeCompare(b.id))[0];
     if(nearest)await order('senate-adriatic','return',nearest.id,turn);
    }
   }
  }
  const visibleFleetState=await saved();
  if(policy==='contest-adriatic'&&turn>120){
   const yardPort=visibleFleetState.regions.find(r=>r.id==='epirus');
   let project=null;
   if(yardPort?.owner==='senate'&&!yardPort.construction){
    if(!yardPort.buildings?.includes('port'))project='port';
    else if(!yardPort.buildings.includes('shipyard'))project='shipyard';
   }
   if(project){
    await page.locator('.grand-site[data-site="epirus"]').evaluate(element=>element.click());
    const build=page.locator('[data-build="'+project+'"]');
    const available=Boolean(await build.count())&&await build.isEnabled();
    if(available)await build.click();
    actions.push({month:turn,event:'build '+project,success:!!available,port:'epirus'});
   }
  }
  if(contest&&turn>100){
   const contestFleet=visibleFleetState.naval.fleets.find(f=>f.id==='senate-adriatic');
   // Return to the contested sea only after ordinary harbor resupply. This
   // leaves ship damage, crew losses and treasury constraints in force.
   if(contestFleet?.port&&contestFleet.zone==='adriatic'&&!contestFleet.reserve&&!contestFleet.mobilizing&&contestFleet.hull>=60&&contestFleet.supply>=70)
    await order(contestFleet.id,'patrol','adriatic',turn);
  }
  for(const own of visibleFleetState.naval.fleets.filter(f=>f.owner==='senate'&&!f.port&&Object.values(f.ships).some(Boolean))){
   if(own.order?.kind==='return'||own.order?.kind==='freight')continue;
   // The aggressive route keeps contact through month 120, then brings a
   // battered squadron home during a longer continuation.
   const refitThreshold=own.id==='senate-adriatic'&&(policy==='contest-cautious'||policy==='contest-adriatic'&&turn>120);
   const patrolHull=refitThreshold?60:40;
   const patrolSupply=refitThreshold?70:35;
   if(own.order&&own.supply>=patrolSupply&&own.hull>=patrolHull)continue;
   const seekShipyard=refitThreshold&&own.hull<60;
   const nearest=visibleFleetState.regions.filter(r=>r.owner==='senate'&&r.port)
    .map(r=>({id:r.id,shipyard:r.buildings?.includes('shipyard')||false,path:seaRoute(own.zone,portZone(r.id))}))
    .filter(r=>r.path).sort((a,b)=>(seekShipyard?Number(b.shipyard)-Number(a.shipyard):0)||a.path.length-b.path.length||a.id.localeCompare(b.id))[0];
   if(nearest)await order(own.id,'return',nearest.id,turn);
  }
  if(!await page.locator('#advance').isEnabled()){terminal=true;break}
  const before=await page.locator('#turn-date').innerText();
  await page.locator('#advance').click();
  await page.waitForFunction(value=>document.querySelector('#turn-date')?.innerText!==value,before);
  if(await page.locator('#settlement-decline').isVisible())await page.locator('#settlement-decline').click();
  await continueVictory();
  if(await page.locator('.ending-achievements').count()){terminal=true;break}
  state=await saved();reached=turn;
  // Audit the AI after its monthly decision. These private facts never guide
  // player orders or appear in the playable UI.
  const opposing=state.naval.fleets.find(f=>f.id==='caesar-adriatic');
  if(opposing){
   const cashflow=nationalBudget(state,'caesar').projectedNet;
   const activeCashflow=cashflow-fleetUpkeepDue({...opposing,reserve:false})+fleetUpkeepDue(opposing);
   const outnumbered=state.wars.some(w=>w.includes('caesar')&&state.regions.filter(r=>r.owner===w.find(id=>id!=='caesar')).length>state.regions.filter(r=>r.owner==='caesar').length*1.5);
   const nearbyThreat=!!opposing.port&&isPortBlockaded(state,opposing.port)||reportedHostileFleets(state,'caesar').some(report=>state.wars.some(w=>w.includes('caesar')&&w.includes(report.owner))&&seaRoute(opposing.zone,report.zone)?.length<=1);
   const sustainFloor=Math.max(35,26+(outnumbered?6:3)*Math.max(0,-activeCashflow),cashflow< -6&&(!nearbyThreat||outnumbered)?116:0);
   const friendly=state.naval.fleets.find(f=>f.id==='senate-adriatic');
   decisionTrace.push({turn,date:[state.year,state.month],treasury:state.factions.caesar.treasury,cashflow,activeCashflow,sustainFloor,outnumbered,nearbyThreat,reserve:!!opposing.reserve,mobilizing:opposing.mobilizing||0,port:opposing.port,zone:opposing.zone,order:opposing.order?.kind||null,hull:opposing.hull,supply:opposing.supply,friendly:friendly?{port:friendly.port,zone:friendly.zone,order:friendly.order?.kind||null,hull:friendly.hull,supply:friendly.supply}:null});
  }
  assert.ok(state.naval.fleets.every(f=>Number.isFinite(f.hull)&&f.hull>=0&&Number.isFinite(f.supply)&&f.supply>=0));
  assert.equal(new Set(state.naval.reports.map(r=>r.id)).size,state.naval.reports.length,'naval report IDs must remain unique');
  const africanMerchant=state.naval.fleets.find(f=>f.id==='market-africa');
  if(africanMerchant?.order?.kind==='freight')assert.ok((africanMerchant.ships.merchant||0)>0,'an unrelated contract must not consume the staging merchant hull');
  for(const route of state.naval.routes)if(route.last?.year===state.year&&route.last?.month===state.month&&['delivered','enroute'].includes(route.last.reason))tradeEvents.push({turn,route:route.id,reason:route.last.reason,amount:route.last.amount||0});
  if(turn%6===0){
   const own=state.naval.fleets.filter(f=>f.owner==='senate').map(f=>({id:f.id,port:f.port,zone:f.zone,order:f.order?.kind||null,hull:f.hull,supply:f.supply,ships:f.ships}));
   const opposition=state.naval.fleets.filter(f=>f.owner==='caesar').map(f=>({id:f.id,port:f.port,zone:f.zone,order:f.order?.kind||null,reserve:!!f.reserve,hull:f.hull,supply:f.supply,ships:f.ships}));
   const caesarBudget=nationalBudget(state,'caesar');
   snapshots.push({turn,date:`${state.month}/${Math.abs(state.year)} BCE`,treasury:state.factions.senate.treasury,food:state.factions.senate.food,territories:state.regions.filter(r=>r.owner==='senate').length,caesarTerritories:state.regions.filter(r=>r.owner==='caesar').length,opponentFinance:{treasury:state.factions.caesar.treasury,food:state.factions.caesar.food,projectedNet:caesarBudget.projectedNet,navyUpkeep:caesarBudget.navyUpkeep,armyUpkeep:caesarBudget.armyUpkeep},own,opposition,reportKinds:Object.fromEntries([...new Set(state.naval.reports.map(r=>r.kind))].map(kind=>[kind,state.naval.reports.filter(r=>r.kind===kind).length])),deliveredRoutes:state.naval.routes.filter(r=>r.last?.reason==='delivered').map(r=>r.id)});
   await writeFile(resolve(output,`progress-seed-${openingSeed}.json`),JSON.stringify({reached:turn,snapshots,actions},null,2));
   snapshots.at(-1).repairPorts=state.regions.filter(r=>r.owner==='senate'&&r.port&&r.buildings?.includes('shipyard')).map(r=>r.id);
   snapshots.at(-1).timber=state.development?.senate?.materials?.timber??0;
   if(turn===24||turn===60||policy==='defend-adriatic'&&turn===108){
    const reportIds=state.naval.reports.map(r=>r.id),fleetStates=own;
    await page.locator('#load').click();
    const restored=await saved();
    assert.deepEqual(restored.naval.reports.map(r=>r.id),reportIds);
    assert.deepEqual(restored.naval.fleets.filter(f=>f.owner==='senate').map(f=>({id:f.id,port:f.port,zone:f.zone,order:f.order?.kind||null,hull:f.hull,supply:f.supply,ships:f.ships})),fleetStates);
    actions.push({turn,event:'manual save loaded',reportCount:reportIds.length});
   }
   console.error(`Normal Senate naval campaign ${turn}/${months} months; ${own.length} friendly fleets, ${state.naval.reports.length} reports`);
  }
 }
 const visited=new Set(snapshots.flatMap(row=>row.own.map(f=>f.zone)));
 const result={openingSeed,policy,requestedMonths:months,reached,terminal,visitedZones:[...visited],actions,snapshots,decisionTrace,tradeEvents,navalReports:state.naval.reports.map(r=>({id:r.id,kind:r.kind,zone:r.zone,owner:r.owner,year:r.year,month:r.month})),navalBattles:state.naval.reports.filter(r=>r.kind==='battle').map(r=>({id:r.id,zone:r.zone,year:r.year,month:r.month,participants:r.participants,winner:r.winner,damage:r.damage,losses:r.losses,withdrawals:r.withdrawals})),tradeRoutes:state.naval.routes.map(r=>({id:r.id,last:r.last?.reason||null,amount:r.last?.amount||0})),errors,missing};
 await writeFile(resolve(output,`normal-senate-${months}-month${policy==='merchant-route'?'':'-'+policy}${testSeed===null?'':'-seed-'+testSeed}-audit.json`),JSON.stringify(result,null,2));
 assert.ok(actions.some(a=>a.kind==='recon'&&a.accepted)&&actions.some(a=>a.kind==='freight'&&a.accepted));
 if(expectBattle)assert.ok(result.navalBattles.some(b=>b.participants.includes('senate-adriatic')&&b.participants.includes('caesar-adriatic')),'the known combat future must produce a genuine fleet battle');
 if(policy==='contest-adriatic'&&testSeed===211&&months>=132){
  const battleHull=snapshots.find(row=>row.turn===120)?.own.find(f=>f.id==='senate-adriatic')?.hull;
  assert.ok(actions.some(action=>action.event==='build port'&&action.success&&action.month===121));
  assert.ok(actions.some(action=>action.event==='build shipyard'&&action.success&&action.month>=126));
  assert.ok(snapshots.some(row=>row.turn>=132&&row.repairPorts.includes('epirus')&&row.own.find(f=>f.id==='senate-adriatic')?.hull>battleHull),'a completed replacement yard must repair the battle-damaged fleet');
 }
 assert.ok(visited.size>=3,`the commanded fleets must actually visit several sea zones: ${[...visited]}`);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({openingSeed,policy,requestedMonths:months,reached,terminal,visitedZones:[...visited],acceptedOrders:actions.filter(a=>a.accepted).length,rejectedOrders:actions.filter(a=>a.accepted===false),reports:result.navalReports.length,reportKinds:snapshots.at(-1)?.reportKinds,deliveries:tradeEvents.filter(e=>e.reason==='delivered').length,errors,missing}));
}catch(error){
 const failure={message:error.message,url:page.url(),snapshots,actions,errors,missing};
 try{failure.layout=await page.evaluate(()=>{const rect=selector=>document.querySelector(selector)?.getBoundingClientRect().toJSON(),button=document.querySelector('#save'),box=button?.getBoundingClientRect(),style=button&&getComputedStyle(button),under=box&&document.elementsFromPoint(box.x+box.width/2,box.y+box.height/2).slice(0,5).map(el=>({tag:el.tagName,id:el.id,classes:el.className?.toString().slice(0,80)}));return {save:rect('#save'),saveStyle:style&&{display:style.display,visibility:style.visibility,pointerEvents:style.pointerEvents,opacity:style.opacity},saveHitStack:under,mobileActions:rect('#mobile-actions'),status:rect('#status'),overlay:rect('#ending-overlay'),viewport:[innerWidth,innerHeight],document:[document.documentElement.scrollWidth,document.documentElement.scrollHeight]}})}catch{}
 await writeFile(resolve(output,`failure-seed-${testSeed??'opening'}.json`),JSON.stringify(failure,null,2));
 try{await page.screenshot({path:resolve(output,`failure-seed-${testSeed??'opening'}.png`),timeout:10000})}catch{}
 throw error;
}finally{await browser.close()}
