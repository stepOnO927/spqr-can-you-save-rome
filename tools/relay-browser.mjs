import {newGrandGame,tick,upgradeSave} from '../engine.js';
import {easternRelay} from './relay-journey.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','relay');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith(process.env.SPQR_PREVIEW_URL||'http://spqr.test/'))missing.push(response.url())});
try{
 if(!process.env.SPQR_PREVIEW_URL)await page.route('https://**/*',route=>route.abort());
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test/';
 const el=q=>page.locator(q);
 const pickup=process.argv.includes('--pickup'),build=!pickup&&process.argv.includes('--build');
 const harbor=!pickup&&!build&&process.argv.includes('--harbor');
 const refit=process.argv.includes('--refit');
 const coastal=process.argv.includes('--coastal');
 let reliefId;
 const berth=process.argv.includes('--berth');
 const roads=process.argv.includes('--roads');
 const bridgehead=roads||process.argv.includes('--bridgehead');
 let s=bridgehead||berth||pickup||coastal?newGrandGame('parthia'):easternRelay(),months=roads?16:bridgehead?10:berth?12:coastal?10:refit?15:harbor?8:pickup?6:build?11:36;
 if(bridgehead)s.seed=503;
 if(coastal)s.seed=29;
 if(berth){
  s.seed=4109;
  // Keep the pre-bridgehead evacuation fixture. Manpower is committed
  // elsewhere during the one turn when the second levy could be ordered.
  for(let m=1;m<=48;m++){
   if(m===3)s.factions.caesar.manpower-=16000;
   tick(s);
   if(m===3)s.factions.caesar.manpower+=16000;
   if(m%6===0)s=upgradeSave(JSON.parse(JSON.stringify(s)));
  }
 }
 if(refit){s.factions.senate.treasury=25;s.naval.fleets.find(x=>x.id==='senate-adriatic').reserve=true}
 if(pickup){s.seed=29;s.regions.find(r=>r.id==="t072").loyalty=58;for(let i=0;i<24;i++)tick(s)}
 if(harbor){
  const f=s.naval.fleets.find(x=>x.id==='senate-adriatic');
  f.port='italiaS';f.zone='adriatic';
  s.naval.fleets.unshift({...structuredClone(f),id:'unescorted',ships:{transport:2},sailors:140,commanderId:null});
  s.naval.intel.senate={raider:{owner:'egypt',zone:'adriatic',year:s.year,month:s.month,source:'recon',range:[1,2],confidence:'high'}};
 }
 if(build){
  const f=s.naval.fleets.find(x=>x.id==='senate-adriatic');
  f.port='italiaS';f.zone='adriatic';f.ships.transport=1;f.sailors-=70;
 }
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(new URL('map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:75000});
 await el('#upload-save-file').setInputFiles({name:'relay.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))});
 await el('#start-overlay').waitFor({state:'hidden'});
 const legs=new Set(),reloads=roads?[6,12,13,15]:bridgehead?[3,6,8,9]:berth?[6,8,9]:coastal?[6,7,8,9]:refit?[1,3,7,11]:harbor?[1,3,6]:pickup?[2,4]:build?[1,3,5,9]:[5,9,12,24];
 let returned=false,arrived=false;
 for(let i=1;i<=months;i++){
  if(i===7||i===19||pickup&&i===3)await el('#language').click();
  await el('#advance').click();
  await el('#save').click();
  const snapshot=await page.evaluate(()=>{
   const state=JSON.parse(localStorage.getItem('spqr-save-1'));
   const a=state.armies.find(x=>x.id==='italy'),f=state.naval.fleets.find(x=>x.id==='senate-adriatic');
   return {mobilizing:f?.mobilizing,levy:state.armies.find(x=>x.id==='levy4')?.region,supply:f?.supply,transport:f?.ships.transport,assigned:state.naval.queues.find(q=>q.type==='transport'&&q.port==='italiaS')?.aiFleetId,month:state.month,region:a?.region,move:a?.move,ships:f?.id,port:f?.port,order:f?.order};
  });
  assert.equal(snapshot.month,i%12+1,'advance at month '+i);
  if(bridgehead){
   const roman=await page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('spqr-save-1'));
    const a=s.armies.find(x=>x.id==='xiii');
    return {west:s.armies.find(x=>x.id==='viii'),intel:s.militaryRecon?.find(r=>r.armyId==='viii'&&r.regionId==='t053'&&r.source==='scouts'),unit:a,rome:s.regions.find(r=>r.id==='roma').owner,
     contact:s.battles?.find(b=>b.year===s.year&&b.month===s.month&&b.attacker.owner==='senate'&&['italiaN','roma'].includes(b.region))};
   });
   if(i===3){
    assert.equal(roman.unit.men,6002);
    assert.equal(roman.unit.reconPending.kind,'reinforce');
   }
   if(i===4)assert.equal(roman.contact.defender.men,9002);
   if(i>=8&&i<=10){
    assert.equal(roman.rome,'caesar');
    assert.equal(roman.unit.region,'roma');
    assert.equal(roman.unit.stance,'hold');
    assert.ok(!roman.unit.move);
   }
   if(i===10)assert.equal(roman.contact.defender.men,6980);
   if(roads&&i===12){
    assert.equal(roman.west.region,'hispaniaN');
    assert.equal(roman.west.reconPending.kind,'scouts');
    assert.equal(roman.west.reconPending.regionId,'t053');
    assert.ok(!roman.intel);
   }
   if(roads&&i===13){
    assert.equal(roman.intel.observationMonth,1);
    assert.equal(roman.intel.arrivalMonth,2);
    assert.deepEqual([roman.intel.min,roman.intel.max],[0,500]);
    assert.equal(roman.west.move.to,'t053');
   }
   if(roads&&i===15){
    assert.equal(roman.west.region,'t053');
    assert.equal(roman.west.move.to,'t052');
   }
   if(roads&&i===16)assert.equal(roman.west.region,'t052');
   if(reloads.includes(i))await el('#load').click();
   continue;
  }
  if(berth){
   const ship=await page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('spqr-save-1'));
    return s.naval.fleets.find(f=>f.id==='caesar-adriatic');
   });
   if(i===7)assert.equal(ship.port,'narbo');
   if(i===8){
    assert.equal(ship.order?.targetPort,'t055');
    assert.deepEqual(ship.order.path,[]);
   }
   if(i>=9){
    assert.equal(ship.port,'t055');
    assert.ok(ship.reserve);
   }
   if(reloads.includes(i))await el('#load').click();
   continue;
  }
  if(coastal){
   const relief=await page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('spqr-save-1'));
    const a=s.armies.find(x=>x.aiCoastalRelief||x.aiCoastalGuard);
    return {id:a?.id,region:a?.region,move:a?.move,stance:a?.stance,plan:a?.aiCoastalRelief};
   });
   if(i===7){
    reliefId=relief.id;
    assert.ok(reliefId);
    assert.equal(relief.region,'t072');
    assert.equal(relief.plan.to,'italiaN');
    assert.equal(snapshot.order.targetPort,'t072');
   }
   if(i===8||i===9){
    assert.equal(relief.id,reliefId);
    assert.equal(relief.move.transportFleetId,snapshot.ships);
    assert.equal(relief.move.remaining,10-i);
    assert.equal(snapshot.order.armyId,reliefId);
   }
   if(i===10){
    assert.equal(relief.id,reliefId);
    assert.equal(relief.region,'italiaN');
    assert.equal(relief.stance,'hold');
    assert.equal(snapshot.port,'italiaN');
   }
   if(reloads.includes(i))await el('#load').click();
   continue;
  }
  if(pickup){
   if(i===1){assert.equal(snapshot.port,'anatolia');assert.equal(snapshot.supply,37)}
   if(i===2){assert.equal(snapshot.supply,62);assert.equal(snapshot.order.targetPort,'t010');assert.ok(snapshot.order.aiPickup)}
   if(i>=4){assert.notEqual(snapshot.levy,'t010');assert.notEqual(snapshot.order?.targetPort,'t010');assert.ok(snapshot.supply>0)}
   if(reloads.includes(i))await el('#load').click();
   continue;
  }
  if(harbor){
   if(i===1)assert.equal(snapshot.move?.transportFleetId,'senate-adriatic');
   if(i===months){assert.equal(snapshot.region,'t087');arrived=true}
  }else if(build){
   assert.equal(snapshot.transport,i<=3?1:2);
   if(i<=3)assert.equal(snapshot.assigned,snapshot.ships);
   if(i===months){assert.equal(snapshot.region,'t087');arrived=true}
  }else if(refit){
   if(i<=3)assert.equal(snapshot.mobilizing,3-i);
   if(i===3)assert.equal(snapshot.order?.targetPort,'italiaS');
  }else if(i===1)assert.equal(snapshot.order?.targetPort,'italiaS');
  if(snapshot.move?.sea){
   assert.equal(snapshot.move.transportFleetId,snapshot.ships);
   assert.equal(snapshot.order.armyId,'italy');
   if(snapshot.move.returning)returned=true;
   else legs.add(snapshot.move.to);
  }
  if(returned&&snapshot.region==='t082'&&snapshot.port===snapshot.region&&!snapshot.move)arrived=true;
  if(reloads.includes(i))await el('#load').click();
 }
 if(!bridgehead&&!berth&&!coastal&&!pickup)assert.ok(legs.has('t082')&&legs.has('t087'));
 if(!bridgehead&&!berth&&!coastal&&!pickup&&!build&&!harbor)assert.ok(returned&&arrived);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({base,roads,bridgehead,berth,pickup,harbor,refit,coastal,reliefId,...(bridgehead||berth||pickup||coastal?{}:{legs:[...legs],build,returned,arrived}),months,reloads:reloads.length,errors,missing}));
}finally{await browser.close()}
