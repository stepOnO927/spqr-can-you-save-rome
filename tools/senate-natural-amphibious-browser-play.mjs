// Start from ordinary Senate resources and direct a naval invasion through the player UI.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {portZone,seaRoute,isPortBlockaded} from '../naval.js';
import {nationalBudget} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const output=resolve(root,'outputs/senate-natural-amphibious');
const months=Number(process.env.SPQR_AMPHIBIOUS_MONTHS||36);
const blockade=process.env.SPQR_AMPHIBIOUS_BLOCKADE==='1';
assert.ok(Number.isInteger(months)&&months>=36&&months<=144);
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[],actions=[],snapshots=[];
let deliveredLoads=0,blockadedMonths=0,enemyReserveMonths=0,enemyActiveMonths=0;
page.setDefaultTimeout(30000);
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')));
const saved=async()=>{await page.locator('#save').click();return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')))};
const advance=async()=>{
 if(await page.locator('#settlement-decline').isVisible())await page.locator('#settlement-decline').click();
 if(await page.locator('#victory-continue').isVisible())await page.locator('#victory-continue').click();
 const before=await page.locator('#turn-date').innerText();
 await page.locator('#advance').click();
 await page.waitForFunction(previous=>document.querySelector('#turn-date')?.innerText!==previous,before);
 if(await page.locator('#settlement-decline').isVisible())await page.locator('#settlement-decline').click();
 if(await page.locator('#victory-continue').isVisible())await page.locator('#victory-continue').click();
 const current=await state();
 for(const route of current.naval.routes)if(route.last?.year===current.year&&route.last?.month===current.month&&route.last.reason==='delivered')deliveredLoads+=route.last.amount||0;
 return current;
};
const fleetOrder=async(id,kind,target,turn)=>{
 await page.locator('#naval').click();
 const kinds=page.locator(`[data-order-kind="${id}"]`);
 if(!await kinds.count()||!await kinds.locator(`option[value="${kind}"]`).count()){actions.push({turn,kind,target,accepted:false,reason:'unavailable kind'});return false}
 await kinds.selectOption(kind);
 const targets=page.locator(`[data-order-target="${id}"]`);
 if(!await targets.locator(`option[value="${target}"]`).count()){actions.push({turn,kind,target,accepted:false,reason:'unavailable target'});return false}
 await targets.selectOption(target);
 await page.locator(`[data-order="${id}"]`).click();
 const feedback=await page.locator('#naval-feedback').innerText();
 actions.push({turn,kind,target,accepted:!feedback,feedback});
 return !feedback;
};
const march=async(destination)=>{
 await page.locator('[data-army="italy"]').first().evaluate(element=>element.click());
 const choice=page.locator('#lab-orders select');
 assert.equal(await choice.locator(`option[value="${destination}"]`).count(),1,`destination ${destination} must be available`);
 await choice.selectOption(destination);
 await page.locator('#lab-orders button').click();
};
const fleet=s=>s.naval.fleets.find(f=>f.id==='senate-adriatic');
const army=s=>s.armies.find(a=>a.id==='italy');
try{
 await page.route('http://spqr.test/**',async route=>{
  const path=new URL(route.request().url()).pathname,file=resolve(root,'.'+(path.endsWith('/')?path+'index.html':path));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-overlay').waitFor({state:'visible'});
 await page.locator('#roman-faction').selectOption('senate');
 await page.locator('#difficulty').selectOption('standard');
 await page.locator('#start-guide').evaluate(element=>{element.checked=false;element.dispatchEvent(new Event('change',{bubbles:true}))});
 await page.locator('#start-free').click();
 await page.locator('.grand-site').first().waitFor({state:'attached'});
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 let s=await saved();
 assert.equal(s.player,'senate');assert.equal(s.difficulty,'standard');
 assert.equal(s.factions.caesar.treasury,180);assert.equal(s.factions.senate.treasury,135);
 assert.equal(army(s).men,5200);assert.equal(army(s).region,'italiaN');
 assert.equal(fleet(s).port,'italiaS');assert.equal(fleet(s).ships.transport,2);
 assert.equal(await fleetOrder('senate-adriatic','return','italiaN',0),true);
 assert.equal(await fleetOrder('market-africa','freight','aegean-textiles',0),true);
 s=await advance();assert.equal(fleet(s).port,'italiaN');
 await march('t072');
 assert.equal(await page.locator('.prebattle-screen').count(),0,'Iader is friendly');
 s=await saved();assert.equal(army(s).move?.transportFleetId,'senate-adriatic');
 actions.push({turn:1,kind:'embark',destination:'Iader',men:army(s).men});
 for(let turn=2;turn<=4;turn++)s=await advance();
 assert.equal(army(s).region,'t072');assert.equal(army(s).move,null);assert.equal(fleet(s).port,'t072');
 await march('t003');
 assert.equal(await page.locator('.prebattle-screen').count(),1,'Aquileia is Caesar-held');
 assert.match(await page.locator('.prebattle-screen').innerText(),/convoy stores at sea/i);
 await page.locator('#screen-scouts').click();
 actions.push({turn:4,kind:'scout Aquileia before sea attack'});
 s=await advance();
 assert.ok(s.militaryRecon.some(r=>r.owner==='senate'&&r.regionId==='t003'),'a dated Aquileia report should arrive');
 await march('t003');
 assert.equal(await page.locator('.prebattle-screen').count(),1);
 assert.match(await page.locator('.prebattle-screen').innerText(),/Latest report observed/);
 await page.locator('#attack-anyway').click();
 s=await saved();assert.equal(army(s).move?.transportFleetId,'senate-adriatic');
 actions.push({turn:5,kind:'sea attack after scouting',destination:'Aquileia'});
 let reached=5;
 for(let turn=6;turn<=months;turn++){
  s=await advance();reached=turn;
  const own=fleet(s),unit=army(s);
  const opponent=s.naval.fleets.find(f=>f.id==='caesar-adriatic');
  if(isPortBlockaded(s,'cisalpine'))blockadedMonths++;
  if(opponent?.reserve)enemyReserveMonths++;else if(opponent)enemyActiveMonths++;
  assert.ok(own.hull>=0&&own.hull<=100&&own.supply>=0&&own.supply<=100);
  assert.equal(new Set(s.naval.reports.map(r=>r.id)).size,s.naval.reports.length,'report IDs remain unique');
  if(unit?.move?.sea&&unit.move.transportFleetId===own.id)assert.ok(own.order?.armyId===unit.id||own.order?.kind==='return','embarked army must retain its fleet link');
  if(turn===8||turn===18||turn===36||turn%24===0)snapshots.push({turn,date:[s.year,s.month],army:[unit?.region,unit?.men,unit?.move?.to],fleet:[own.port,own.zone,own.hull,own.supply,own.order?.kind],aquileia:s.regions.find(r=>r.id==='t003').owner,blockadeActive:isPortBlockaded(s,'cisalpine'),opponentFleet:[opponent?.port,opponent?.reserve,opponent?.mobilizing,opponent?.order?.kind],opponentTreasury:s.factions.caesar.treasury,opponentProjectedNet:nationalBudget(s,'caesar').projectedNet,navalBattles:s.naval.reports.filter(r=>r.kind==='battle').length,landBattles:s.battles?.length||0,deliveredLoads,treasury:s.factions.senate.treasury});
  if(turn===12)await page.locator('#language').click();
  if(turn===24)await page.locator('#language').click();
  if(blockade&&(turn===9||turn===12)){
   await page.locator('#naval').click();
   await page.locator('[data-order-kind="senate-adriatic"]').selectOption('blockade');
   await page.locator('[data-order-target="senate-adriatic"]').selectOption('cisalpine');
   const assessment=await page.locator('[data-sea-risk="senate-adriatic"]').innerText();
   assert.match(assessment,turn===9?/No modeled merchant corridor/:/目前没有游戏商路/);
   assert.match(assessment,turn===9?/about 30%/:/约降30%/);
  }
  if(turn===18||turn===60){const checkpoint=await saved();await page.locator('#advance').click();await page.locator('#load').click();const restored=await state();assert.deepEqual([restored.year,restored.month],[checkpoint.year,checkpoint.month]);assert.equal(restored.naval.reports.length,checkpoint.naval.reports.length)}
  if(turn===9)assert.equal(await fleetOrder(own.id,blockade?'blockade':'patrol',blockade?'cisalpine':'adriatic',turn),true,'a captured port must permit a naval operation');
  if(turn===16&&!blockade)await fleetOrder(own.id,'escort','egypt-italy',turn);
  if(turn===28)await fleetOrder(own.id,'return','italiaS',turn);
  if(turn===40)await fleetOrder(own.id,blockade?'blockade':'patrol',blockade?'cisalpine':'adriatic',turn);
  if(turn===52)await fleetOrder(own.id,'return','italiaS',turn);
  if(turn===64)await fleetOrder(own.id,'escort','levant-luxury',turn);
  if(turn===76)await fleetOrder(own.id,'return','t114',turn);
  if(turn===88)await fleetOrder(own.id,'patrol','eastern',turn);
  if(turn===100)await fleetOrder(own.id,'patrol','adriatic',turn);
  if(!own.port&&!own.order?.armyId&&own.order?.kind!=='return'&&(own.supply<35||own.hull<50)){
   const nearest=s.regions.filter(r=>r.owner==='senate'&&r.port).map(r=>({id:r.id,path:seaRoute(own.zone,portZone(r.id))})).filter(x=>x.path).sort((a,b)=>a.path.length-b.path.length)[0];
   if(nearest)await fleetOrder(own.id,'return',nearest.id,turn);
  }
  if(await page.locator('.ending-achievements').count())break;
 }
 assert.ok(reached>=36,'the natural Senate route must continue at least 36 months');
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 const record={months:reached,policy:blockade?'ravenna-blockade':'patrol-and-escort',actions,snapshots,final:{date:[s.year,s.month],ownerAquileia:s.regions.find(r=>r.id==='t003').owner,armyMen:army(s)?.men,fleetHull:fleet(s)?.hull,navalBattles:s.naval.reports.filter(r=>r.kind==='battle').length,landBattles:s.battles?.length||0,deliveredLoads,blockadedMonths,enemyReserveMonths,enemyActiveMonths,treasury:s.factions.senate.treasury},errors,missing};
 await writeFile(resolve(output,`natural-senate-${months}-month-${record.policy}.json`),JSON.stringify(record,null,2));
 console.log(JSON.stringify(record));
}finally{await browser.close()}
