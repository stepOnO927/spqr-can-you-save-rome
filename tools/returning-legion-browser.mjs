import {returningLegion} from './returning-legion.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..');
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
 const s=returningLegion();
 await page.goto(new URL('map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:90000});
 await el('#upload-save-file').setInputFiles({name:'diversion.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))});
 await el('#start-overlay').waitFor({state:'hidden'});
 for(const [i,zone] of ['african','western','western'].entries()){
  await el('#advance').click();
  await el('#save').click();
  const run=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  const f=run.naval.fleets.find(f=>f.id==='caesar-adriatic'),a=run.armies.find(a=>a.id==='viii');
  assert.equal(run.month,7+i);
  assert.equal(f.zone,zone);
  if(i<2){
   assert.equal(a.move.transportFleetId,f.id);
   assert.equal(f.order.armyId,a.id);
   assert.equal(a.move.final,'narbo');
   assert.equal(f.order.targetPort,'narbo');
   assert.equal(a.men,5400);
   await el('#load').click();
   await el('#language').click();
  }else{
   assert.equal(f.port,'narbo');
   assert.ok(!a.move?.returning);
   const battle=run.battles.find(b=>b.region==='narbo'&&b.month===run.month);
   assert.equal(battle.defender.owner,'caesar');
   assert.equal(battle.defender.men,5400);
   assert.equal(a.men,5400-battle.lossD);
   assert.equal(a.region,'t048');
   console.log({zone,port:f.port,losses:battle.lossD,retreat:a.region});
  }
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
}finally{await browser.close()}
