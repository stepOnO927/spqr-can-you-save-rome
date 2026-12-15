import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';
import {drawMap} from '../map.js';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','main-map-control-ink-review');
await mkdir(output,{recursive:true});
const campaign=newGrandGame('caesar');
const options={selectedRegion:'cisalpine',selectedArmy:'xiii',mode:'political',lang:'en',view:[0,0,1200,650]};
const label=state=>drawMap(state,options).match(/<text[^>]*data-macro="cisalpine"[^>]*>[\s\S]*?<\/text>/)?.[0]||'';
assert.match(label(campaign),/--control-ink:#602c24/);
const divided=structuredClone(campaign);
divided.regions.find(region=>region.macro==='cisalpine').owner='senate';
assert.match(label(divided),/--control-ink:#544a3a/);
assert.match(label(divided),/Mixed control/);

const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const [language,width] of [['en',1440],['zh',390]]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')errors.push(`${response.status()} ${response.url()}`)});
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
  await page.locator('#entry-continue').click();
  await page.locator('#map-svg .grand-area').first().waitFor();
  if(language==='zh')await page.locator('#lang').click();
  await page.locator('#close-panel').click().catch(()=>{});
  assert.equal(await page.locator('.grand-place[data-site="roma"] circle').evaluate(el=>getComputedStyle(el).fill),'rgb(115, 134, 140)');
  assert.match(await page.locator('.grand-place[data-site="cisalpine"]').getAttribute('style'),/--site-ink:#a34b3e/);
  const political=width>700?await page.locator('[data-macro="cisalpine"].grand-region-label').evaluate(el=>getComputedStyle(el).fill):null;
  if(width>700)assert.equal(political,'rgb(96, 44, 36)');
  else assert.equal(await page.locator('.grand-region-label').count(),0,'the phone view shows local place names instead of basin labels');
  await page.screenshot({path:resolve(output,`${language}-${width}-political.png`)});
  await page.locator('#terrain-map').click();
  assert.equal(await page.locator('.grand-place[data-site="roma"] circle').evaluate(el=>getComputedStyle(el).fill),'rgb(115, 134, 140)');
  const terrain=width>700?await page.locator('[data-macro="cisalpine"].grand-region-label').evaluate(el=>getComputedStyle(el).fill):null;
  if(width>700)assert.equal(terrain,'rgb(48, 39, 28)');
  if(width>700){
   const changed=structuredClone(campaign);
   changed.regions.find(region=>region.id==='cisalpine').owner='rebels';
   for(const region of changed.regions.filter(region=>region.owner==='bosporus'))region.owner='senate';
   assert.match(drawMap(changed,options),/data-site="cisalpine"[^>]*--site-ink:#887360/);
   await page.addInitScript(raw=>localStorage.setItem('spqr-current-campaign-v1',raw),JSON.stringify(changed));
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#entry-continue').click();
   await page.locator('#map-svg .grand-area').first().waitFor();
   assert.equal(await page.locator('.map-power-key [data-owner="rebels"]').count(),1,'new rebel control must gain a legend entry after save load');
   assert.equal(await page.locator('.map-power-key [data-owner="bosporus"]').count(),0,'a controller without sites must leave the legend');
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({language,width,political,terrain,errors}));
  await page.close();
 }
}finally{await browser.close()}
