// Import an older settlement save whose later landless loser still has ships.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..'),base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
try{
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:60000});
 const state=newGrandGame('egypt');
 state.civilWarOutcome={kind:'settlement',winner:'senate',loser:'caesar',year:-47,month:6,territory:'t003',playerAccepted:false};
 state.regions.filter(site=>site.owner==='caesar').forEach(site=>{site.owner='rebels'});
 state.armies=state.armies.filter(unit=>unit.owner!=='caesar');state.wars=[['rebels','caesar']];
 state.naval.fleets.find(fleet=>fleet.id==='caesar-adriatic').port=null;
 assert.ok(state.naval.fleets.some(fleet=>fleet.owner==='caesar'));
 await page.locator('#upload-save-file').setInputFiles({name:'settled-extinct-old-save.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(state))});
 await page.locator('#start-overlay').waitFor({state:'hidden'});
 await page.locator('#save').click();
 const imported=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(imported.naval.fleets.some(fleet=>fleet.owner==='caesar'),false);
 assert.equal(imported.wars.some(war=>war.includes('caesar')),false);
 assert.equal(imported.civilWarOutcome.kind,'settlement');
 assert.equal(imported.civilWarOutcome.winner,'senate');
 const date=await page.locator('#turn-date').innerText();
 await page.locator('#advance').click();
 await page.waitForFunction(previous=>document.querySelector('#turn-date')?.innerText!==previous,date,{timeout:30000});
 await page.locator('#load').click();
 assert.equal(await page.locator('#turn-date').innerText(),date);
 const firstLanguage=await page.locator('html').getAttribute('lang');
 await page.locator('#language').click();
 assert.deepEqual(new Set([firstLanguage,await page.locator('html').getAttribute('lang')]),new Set(['en','zh-CN']));
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({winner:imported.civilWarOutcome.winner,loserFleets:imported.naval.fleets.filter(fleet=>fleet.owner==='caesar').length,errors,missing}));
}finally{await browser.close()}
