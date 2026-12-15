// Resume an old grand-map campaign with an unresolved missing commander.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..'),s=newGrandGame('senate');
s.regions.find(region=>region.id==='t018').owner='caesar';
s.world.characters.pompey.missing={origin:'t018',remaining:0,year:-49,month:1};
s.world.characters.pompey.location=null;
s.month=2;
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 const context=await browser.newContext({viewport:{width:390,height:844}}),errors=[];
 await context.addInitScript(raw=>{if(location.hostname==='spqr.test'&&!localStorage.getItem('spqr-current-campaign-v1'))localStorage.setItem('spqr-current-campaign-v1',raw)},JSON.stringify(s));
 await context.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
 page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')errors.push(`${response.status()} ${response.url()}`)});
 await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
 await page.locator('#entry-continue').click();
 await page.locator('#step').click();
 await page.locator('[data-tab="chronicle"]').click();
 assert.match(await page.locator('.inspector').innerText(),/re-established contact/);
 await page.locator('#lang').click();
 assert.match(await page.locator('.inspector').innerText(),/重新取得联系/);
 await page.reload({waitUntil:'domcontentloaded'});
 const saved=JSON.parse(await page.evaluate(()=>localStorage.getItem('spqr-current-campaign-v1')));
 assert.equal(saved.world.characters.pompey.missing,undefined);
 assert.equal(saved.regions.find(region=>region.id===saved.world.characters.pompey.location).owner,'senate');
 await page.locator('#entry-continue').click();
 await page.locator('[data-tab="chronicle"]').click();
 assert.match(await page.locator('.inspector').innerText(),/重新取得联系/);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({language:['en','zh'],width:390,returnedTo:saved.world.characters.pompey.location,stability:saved.factions.senate.stability,errors}));
 await context.close();
}finally{await browser.close()}
