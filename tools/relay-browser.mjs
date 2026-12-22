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
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test/';
 const el=q=>page.locator(q);
 const s=easternRelay();
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(new URL('map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:75000});
 await el('#upload-save-file').setInputFiles({name:'relay.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))});
 await el('#start-overlay').waitFor({state:'hidden'});
 const legs=new Set();
 let returned=false,arrived=false;
 for(let i=1;i<=36;i++){
  if(i===7||i===19)await el('#language').click();
  await el('#advance').click();
  await el('#save').click();
  const snapshot=await page.evaluate(()=>{
   const state=JSON.parse(localStorage.getItem('spqr-save-1'));
   const a=state.armies.find(x=>x.id==='italy'),f=state.naval.fleets.find(x=>x.id==='senate-adriatic');
   return {month:state.month,region:a?.region,move:a?.move,ships:f?.id,port:f?.port,order:f?.order};
  });
  assert.equal(snapshot.month,i%12+1,'advance at month '+i);
  if(i===1)assert.equal(snapshot.order?.targetPort,'italiaS');
  if(snapshot.move?.sea){
   assert.equal(snapshot.move.transportFleetId,snapshot.ships);
   assert.equal(snapshot.order.armyId,'italy');
   if(snapshot.move.returning)returned=true;
   else legs.add(snapshot.move.to);
  }
  if(returned&&snapshot.region==='t082'&&snapshot.port===snapshot.region&&!snapshot.move)arrived=true;
  if([5,9,12,24].includes(i))await el('#load').click();
 }
 assert.ok(legs.has('t082')&&legs.has('t087'));
 assert.ok(returned&&arrived);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({base,legs:[...legs],returned,arrived,months:36,reloads:4,errors,missing}));
}finally{await browser.close()}
