import {newGrandGame,tick} from '../engine.js';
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
 const s=pickup?newGrandGame('parthia'):easternRelay(),months=refit?15:harbor?8:pickup?6:build?11:36;
 if(refit){s.factions.senate.treasury=25;s.naval.fleets.find(x=>x.id==='senate-adriatic').reserve=true}
 if(pickup){s.seed=29;for(let i=0;i<24;i++)tick(s)}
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
 const legs=new Set(),reloads=refit?[1,3,7,11]:harbor?[1,3,6]:pickup?[2,4]:build?[1,3,5,9]:[5,9,12,24];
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
 if(!pickup)assert.ok(legs.has('t082')&&legs.has('t087'));
 if(!pickup&&!build&&!harbor)assert.ok(returned&&arrived);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({base,pickup,harbor,refit,...(pickup?{}:{legs:[...legs],build,returned,arrived}),months,reloads:reloads.length,errors,missing}));
}finally{await browser.close()}
