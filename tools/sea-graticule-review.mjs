import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','sea-graticule-review');
await mkdir(output,{recursive:true});
const grid=(await import('../sea-graticule.js')).default;
const fineGrid=(await import('../sea-graticule-fine.js')).default;
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader']});
try{
 for(const language of ['en','zh']){
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(`${response.status()} ${response.url()}`)});
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
  await page.locator('#start-free').click();
  if(language==='zh')await page.locator('#language').click();
  await page.locator('#atlas-focus').click();
  await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[16,37],zoom:4.2})});
  await page.locator('#map-charting').waitFor({state:'visible',timeout:5000});
  await page.locator('#map-charting').waitFor({state:'hidden',timeout:30000});
  await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.loaded()&&!map.isMoving()&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},null,{timeout:30000});
  await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);for(const id of ['sea-graticule-major','sea-graticule-minor'])map.setLayoutProperty(id,'visibility','none')});
  await page.screenshot({path:resolve(output,`basin-${language}-before.png`)});
  const layers=await page.evaluate(async()=>{
   const {map}=await import(document.querySelector('script[type="module"]').src);
   const result=['sea-graticule-major','sea-graticule-minor'].map(id=>({id,maxzoom:map.getLayer(id)?.maxzoom}));
   for(const {id} of result)map.setLayoutProperty(id,'visibility','visible');
   return result;
  });
  await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.loaded()&&!map.isMoving()});
  await page.screenshot({path:resolve(output,`basin-${language}-after.png`)});
  assert.ok(layers.every(layer=>layer.maxzoom===6),JSON.stringify(layers));
  assert.ok(fineGrid.features.length>grid.features.length);
  assert.match(await page.locator('#map-mode-note').innerText(),language==='zh'?/现代5°.*现代1°海上经纬网/:/modern 5° sea grid.*1° grid close up/);
  await page.locator('#atlas-focus').click();
  for(const mode of ['terrain','military','maritime']){
   await page.locator('#map-mode').selectOption(mode);
   assert.match(await page.locator('#map-mode-note').innerText(),language==='zh'?/现代5°.*现代1°海上经纬网/:/modern 5° sea grid.*1° grid close up/,`${mode} must explain both scales`);
  }
  await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[16.5,42.5],zoom:8.25})});
  await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.areTilesLoaded()&&!map.isMoving()});
  assert.deepEqual(await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return [map.getLayer('sea-graticule-fine')?.minzoom,map.getLayoutProperty('sea-graticule-fine','visibility')||'visible'] }),[6,'visible']);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({language,features:grid.features.length,fineFeatures:fineGrid.features.length,errors,missing}));
  await page.close();
 }
}finally{await browser.close()}
