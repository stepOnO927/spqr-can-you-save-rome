// Historical two-page terrain experiment. Its Italy zoom can diverge between
// pages; use main-relief-same-camera-trial.mjs for release art decisions.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs',process.env.SPQR_MAIN_RELIEF_OUTPUT||'main-relief-candidate');
const alternate=process.env.SPQR_MAIN_RELIEF_CANDIDATE;
const terrainOpacityTrial=process.env.SPQR_MAIN_RELIEF_TRIAL;
if(terrainOpacityTrial!==undefined&&(!Number.isFinite(Number(terrainOpacityTrial))||Number(terrainOpacityTrial)<0||Number(terrainOpacityTrial)>1))throw Error('SPQR_MAIN_RELIEF_TRIAL must be between 0 and 1');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const comparisons=[];
try{
 const views=process.env.SPQR_MAIN_RELIEF_CURRENT_ONLY?[['current',true]]:alternate?[['baseline',false],['trial',true]]:[['legacy',false],['current',true]];
 for(const [name,candidate] of views){
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)missing.push(`${response.status()} ${response.url()}`)});
  await page.route('http://spqr.test/**',async route=>{
   const url=new URL(route.request().url());
   const path=url.pathname==='/'?'index.html':url.pathname==='/map-lab/'?'map-lab/index.html':url.pathname.slice(1);
   const terrainAsset='assets/mediterranean-relief-soft-bands.webp';
   const file=resolve(root,path===terrainAsset?(candidate?(alternate||path):'assets/mediterranean-relief-main.webp'):path);
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}
   catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
  await page.locator('#entry-caesar').click();
  await page.waitForURL('**/map-lab/');
  await page.locator('#return-campaign').click();
  await page.waitForURL('http://spqr.test/');
  const image=page.locator('#map-svg image[href*="mediterranean-relief-main.webp"]');
  await image.waitFor();
  await page.evaluate(async()=>{const img=new Image();img.src='/assets/mediterranean-relief-main.webp?v=1';await img.decode()});
  await page.screenshot({path:resolve(output,`${name}-political-overview.png`)});
  await page.locator('#terrain-map').click();
  await page.locator('#map-svg image[href*="mediterranean-relief-soft-bands.webp"]').evaluate(async image=>{const img=new Image();img.src=image.getAttribute('href');await img.decode()});
  await page.screenshot({path:resolve(output,`${name}-overview.png`)});
  await page.locator('#map-east').click();
  await page.screenshot({path:resolve(output,`${name}-east.png`)});
  await page.locator('#map-east').click();
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:resolve(output,`${name}-mobile-terrain.png`)});
  await page.locator('#lang').click();
  await page.screenshot({path:resolve(output,`${name}-mobile-terrain-zh.png`)});
  const phoneLabels=await page.locator('#map-svg .grand-place text').evaluateAll(elements=>elements.map(element=>({name:element.textContent,site:element.parentElement.dataset.site,box:element.getBoundingClientRect().toJSON()})));
  const collisions=[];
  for(let i=0;i<phoneLabels.length;i++)for(let j=i+1;j<phoneLabels.length;j++){
   const a=phoneLabels[i],b=phoneLabels[j];
   if(a.box.left<b.box.right&&a.box.right>b.box.left&&a.box.top<b.box.bottom&&a.box.bottom>b.box.top)collisions.push([a.site,a.name,b.site,b.name]);
  }
  assert.deepEqual(collisions,[],`${name}: Chinese phone place labels overlap`);
  console.log(JSON.stringify({name,phoneLabels:phoneLabels.length,collisions}));
  await page.locator('#lang').click();
  await page.setViewportSize({width:1440,height:900});
  for(let i=0;i<5;i++)await page.locator('#zoom-in').click();
  await page.screenshot({path:resolve(output,`${name}-italy.png`)});
  if(terrainOpacityTrial!==undefined&&candidate){
   await page.locator('#map-svg image[href*="mediterranean-relief-soft-bands.webp"]').evaluate((image,value)=>image.setAttribute('opacity',value),terrainOpacityTrial);
   await page.screenshot({path:resolve(output,`${name}-italy-opacity-${terrainOpacityTrial}.png`)});
  }
  await page.locator('#political').click();
  await page.screenshot({path:resolve(output,`${name}-political-italy.png`)});
  const dimensions=await page.evaluate(async()=>{const img=new Image();img.src='/assets/mediterranean-relief-main.webp?v=1';await img.decode();return [img.naturalWidth,img.naturalHeight]});
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  comparisons.push({name,dimensions,errors,missing});
  await page.close();
 }
 console.log(JSON.stringify(comparisons));
}finally{await browser.close()}
