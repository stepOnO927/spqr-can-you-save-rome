// Inspect the actual campaign map at overview and closer scales in both modes.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','main-map-coastline-palette');
await mkdir(output,{recursive:true});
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
  const check=async mode=>{
   const state=await page.locator('#map-svg').evaluate(svg=>{
    const sea=svg.querySelector('image[href*="mediterranean-sea-main"]'),relief=svg.querySelector('image[href*="mediterranean-relief-"]');
    const land=svg.querySelector('#landclip path'),coast=[...svg.querySelectorAll('path[stroke="#f0dfb8"]')].find(path=>path.getAttribute('d')?.length>100000);
    return {sea:sea?.getAttribute('opacity'),relief:relief?.getAttribute('opacity'),reliefAsset:relief?.getAttribute('href'),reliefFilter:relief?.style.filter,land:land?.getAttribute('d').length,coast:coast?.getAttribute('stroke-width'),areas:svg.querySelectorAll('.grand-area').length,wash:[...svg.querySelectorAll('.grand-area')].map(area=>area.getAttribute('fill-opacity')),view:svg.getAttribute('viewBox'),title:svg.getAttribute('aria-label')};
   });
   assert.equal(state.sea,'.3');assert.ok(state.land>100000);assert.ok(state.areas>=121);assert.equal(state.coast,'1.6');
   assert.match(state.reliefAsset,/mediterranean-relief-soft-bands/);
   assert.equal(state.relief,mode==='political'?'.63':'.55');
   if(mode==='political'){assert.match(state.reliefFilter,/contrast\(1\.35\)/);assert.ok(state.wash.some(value=>Number(value)===.3))}
   assert.match(state.title,language==='zh'?/作战地图/:/Grand campaign operational map/);
   return state;
  };
  const overview=await check('political');
  await page.screenshot({path:resolve(output,`${language}-${width}-political-overview.png`)});
  await page.locator('#terrain-map').click();await check('terrain');
  await page.screenshot({path:resolve(output,`${language}-${width}-terrain-overview.png`)});
  await page.locator('#zoom-in').click();await page.locator('#zoom-in').click();
  const closer=await check('terrain');assert.notEqual(closer.view,overview.view);
  await page.screenshot({path:resolve(output,`${language}-${width}-terrain-closer.png`)});
  await page.locator('#political').click();await check('political');
  await page.screenshot({path:resolve(output,`${language}-${width}-political-closer.png`)});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({language,width,overview:overview.view,closer:closer.view,areas:closer.areas,errors}));
  await page.close();
 }
}finally{await browser.close()}
