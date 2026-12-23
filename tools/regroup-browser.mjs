import {newGrandGame} from '../engine.js';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','regroup');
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
 const s=newGrandGame('parthia');s.seed=503;
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(new URL('map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:90000});
 await el('#upload-save-file').setInputFiles({name:'field.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))});
 await el('#start-overlay').waitFor({state:'hidden'});
 const checks=[];
 for(let i=1;i<=36;i++){
  if(i===7||i===17)await el('#language').click();
  await el('#advance').click();
  await el('#save').click();
  const data=await page.evaluate(()=>{
   const s=JSON.parse(localStorage.getItem('spqr-save-1'));
   const troops=s.armies.filter(a=>['xiii','levy2'].includes(a.id));
   return {cash:s.factions.caesar.treasury,month:s.month,troops:troops.map(a=>[a.region,a.move?.to??a.stance]),men:troops.reduce((n,a)=>n+a.men,0)};
  });
  assert.equal(data.month,i%12+1);
  if(i>=23)assert.ok(data.cash>=0,'postwar payroll in month '+i);
  const expected={8:['t006','hold'],9:['t006','t004'],10:['t004','t049'],11:['t049','t004'],12:['t004','hold']}[i];
  if(expected){
   assert.deepEqual(data.troops,[expected,expected]);
   assert.equal(data.men,3733);
   checks.push(i);
  }
  if([8,11,14,18].includes(i))await el('#load').click();
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({base,checks,months:36,reloads:4,errors,missing}));
}finally{await browser.close()}
