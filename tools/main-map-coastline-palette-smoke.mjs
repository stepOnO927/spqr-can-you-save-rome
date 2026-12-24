// Inspect the actual campaign map at overview and closer scales in both modes.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {identity} from '../identity.js';
import {FACTIONS} from '../data.js';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..'),base=process.env.SPQR_PREVIEW_URL||'http://spqr.test',output=resolve(root,'outputs',base==='http://spqr.test'?'main-map-coastline-palette':'main-map-coastline-palette-hosted');
const initialOwners=new Set(newGrandGame('caesar').regions.map(region=>region.owner));
const ownerOrder=['caesar','senate',...Object.keys(FACTIONS).filter(id=>!['caesar','senate'].includes(id))].filter(id=>initialOwners.has(id));
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const [language,width] of [['en',1440],['zh',390],['en',320]]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)errors.push(`${response.status()} ${response.url()}`)});
  if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  if(base==='http://spqr.test')await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//,route=>route.abort());
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.locator('#entry-continue').click();
  await page.locator('#map-svg .grand-area').first().waitFor();
  if(language==='zh')await page.locator('#lang').click();
  await page.locator('#close-panel').click().catch(()=>{});
  const check=async mode=>{
   const state=await page.locator('#map-svg').evaluate(svg=>{
    const sea=svg.querySelector('image[href*="mediterranean-sea-main"]'),relief=svg.querySelector('image[href*="mediterranean-relief-"]');
    const land=svg.querySelector('#landclip path'),coast=[...svg.querySelectorAll('path[stroke="#f0dfb8"]')].find(path=>path.getAttribute('d')?.length>100000);
    return {sea:sea?.getAttribute('opacity'),relief:relief?.getAttribute('opacity'),reliefAsset:relief?.getAttribute('href'),reliefFilter:relief?.style.filter,land:land?.getAttribute('d').length,coast:coast?.getAttribute('stroke-width'),areas:svg.querySelectorAll('.grand-area').length,wash:[...svg.querySelectorAll('.grand-area')].map(area=>area.getAttribute('fill-opacity')),view:svg.getAttribute('viewBox'),title:svg.getAttribute('aria-label')};
   });
   assert.equal(state.sea,'.84');assert.ok(state.land>100000);assert.ok(state.areas>=121);assert.equal(state.coast,'1.6');
   assert.match(state.reliefAsset,/mediterranean-relief-ochre/);
   assert.equal(state.relief,mode==='terrain'?'.55':'.22');
   if(mode==='political'){assert.match(state.reliefFilter,/contrast\(1\.05\)/);assert.ok(state.wash.some(value=>Number(value)===.3))}
   assert.match(state.title,language==='zh'?/作战地图/:/Grand campaign operational map/);
   const cartouche=await page.locator('.map-cartouche').evaluate(element=>({label:element.getAttribute('aria-label'),distance:element.querySelector('.map-distance b')?.textContent,width:element.querySelector('.map-distance i')?.getBoundingClientRect().width,declaredWidth:parseFloat(element.querySelector('.map-distance i')?.style.width),sea:!!element.querySelector('.map-key-sea'),land:!!element.querySelector('.map-key-land')}));
   assert.match(cartouche.label,language==='zh'?/北在上.*约\d+公里.*蓝色为海/:/north is up.*Approximate scale \d+ kilometres.*Blue is sea/);
   assert.ok(cartouche.width>=25&&cartouche.width<=120,`map scale bar width ${cartouche.width}`);
   assert.ok(Math.abs(cartouche.width-cartouche.declaredWidth)<1.5,`map scale bar was clipped: ${cartouche.declaredWidth} declared, ${cartouche.width} rendered`);
   assert.ok(cartouche.sea&&cartouche.land);
   const powers=await page.locator('.map-power-key span').allTextContents();
   assert.deepEqual(await page.locator('.map-power-key span').evaluateAll(nodes=>nodes.map(node=>node.dataset.owner)),ownerOrder,'Every current controller must have a faction-key entry');
   assert.deepEqual(powers,ownerOrder.map(id=>FACTIONS[id].short[language==='zh'?1:0]),'Faction key must remain localized in both map modes');
   assert.deepEqual(await page.locator('.map-power-key i').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('style'))),ownerOrder.map(id=>`background:${identity(id).map}`),'Faction key swatches must use the same colors as the city dots');
   assert.match(await page.locator('.map-site-key').innerText(),language==='zh'?/城点：当前控制方/:/City dots: current control/);
   const credit=await page.locator('.map-attribution').innerText();
   for(const source of ['Cliopatria/AWMC','GSHHG','Mapzen/AWS','Natural Earth'])assert.ok(credit.includes(source),`Missing mobile map credit: ${source}`);
   assert.match(credit,language==='zh'?/近似/:/approximate/,'The boundary caveat must remain visible');
   assert.equal(credit.includes(language==='zh'?'现代高程':'modern elevation'),width>700,'Narrow maps should use the compact source credit');
   const overlap=await page.evaluate(()=>{const a=document.querySelector('.map-cartouche').getBoundingClientRect(),b=document.querySelector('.map-tools').getBoundingClientRect();return Math.min(a.right,b.right)-Math.max(a.left,b.left)>0&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>0});
   assert.equal(overlap,false,'map cartouche covers map mode or zoom controls');
   const obscuredCaptions=await page.evaluate(()=>{const card=document.querySelector('.map-cartouche').getBoundingClientRect();return [...document.querySelectorAll('.grand-place text')].filter(text=>getComputedStyle(text).display!=='none').filter(text=>{const box=text.getBoundingClientRect();return Math.min(box.right,card.right)-Math.max(box.left,card.left)>1&&Math.min(box.bottom,card.bottom)-Math.max(box.top,card.top)>1}).map(text=>text.textContent)});
   assert.deepEqual(obscuredCaptions,[],'settlement captions are visible beneath the map cartouche');
   return {...state,cartouche};
  };
  const overview=await check('political');
  await page.screenshot({path:resolve(output,`${language}-${width}-political-overview.png`)});
  await page.locator('#military-map').click();
  const military=await check('military');
  assert.equal(military.view,overview.view);
  assert.ok(military.wash.some(value=>Number(value)===.09));
  assert.equal(await page.locator('#map-svg .strength-count').count(),await page.locator('#map-svg .unit').count());
  assert.match(await page.locator('.military-map-key').innerText(),language==='zh'?/己方人数/:/friendly troops/);
  assert.ok(await page.locator('#map-svg .grand-frontier').count()>0);
  await page.screenshot({path:resolve(output,`${language}-${width}-military-overview.png`)});
  await page.locator('#terrain-map').click();await check('terrain');
  await page.screenshot({path:resolve(output,`${language}-${width}-terrain-overview.png`)});
  await page.locator('#zoom-in').click();await page.locator('#zoom-in').click();
  const closer=await check('terrain');assert.notEqual(closer.view,overview.view);assert.ok(closer.cartouche.distance!==overview.cartouche.distance||closer.cartouche.width>overview.cartouche.width*1.2);
  await page.screenshot({path:resolve(output,`${language}-${width}-terrain-closer.png`)});
  await page.locator('#political').click();await check('political');
  await page.screenshot({path:resolve(output,`${language}-${width}-political-closer.png`)});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({language,width,overview:overview.view,closer:closer.view,areas:closer.areas,errors}));
  await page.close();
 }
}finally{await browser.close()}
