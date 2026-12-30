// Click ancient city anchors whose approximate source catchments miss them.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..'),base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const capture=process.env.SPQR_ANCHOR_SCREENSHOT==='1',captureDir=resolve(root,'outputs/off-polygon-site-review');
if(capture)await mkdir(captureDir,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.setDefaultNavigationTimeout(90000);
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
try{
 page.setDefaultTimeout(90000);
 await page.route('https://fonts.googleapis.com/**',route=>route.abort());
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto(new URL('/',base).href,{waitUntil:'domcontentloaded'});
 await page.evaluate(state=>sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state})),newGrandGame('senate'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('[data-tab="map"]').click();
 const targets=process.env.SPQR_SITE_FOCUS==='1'?['t003','t032','t095','t097','t100','t041']:['t003','italiaN','t013','italiaS','t016','t019','t022','t024','t028','sicilia','t032','t044','t049','hispaniaN','t055','t056','t060','t063','t066','t069','t091','t092','t095','t097','t100','t099','t102','t103','t114','t116','t106','epirus','t041'];
 for(const id of targets){
  console.log("Checking city",id);
  await page.locator('#region-choice').selectOption(id);
  assert.equal(await page.locator('#region-choice').inputValue(),id);
  if(id==='t106')assert.equal(await page.locator('.inspector .map-group-note').filter({hasText:'Zama’s exact location is debated'}).count(),1);
  if(id==='t049')assert.equal(await page.locator('.inspector .map-group-note').filter({hasText:'the founding of Forum Iulii is debated'}).count(),1);
  if(id==='t032'){assert.match(await page.locator('.inspector .region-title h3').innerText(),/Later Lugdunum site/);assert.match(await page.locator('.inspector .map-group-note').filter({hasText:'founded in 43 BCE'}).innerText(),/nearby in Vaise/);assert.match(await page.locator('#region-choice option[value="t032"]').innerText(),/Later Lugdunum site/)}
  if(id==='t099')assert.equal(await page.locator('.inspector .map-group-note').filter({hasText:'Tigranocerta’s precise site is debated'}).count(),1);
  await page.locator('#zoom-in').click();
  const marker=page.locator(`.grand-place[data-site="${id}"]`);
  assert.equal(await marker.count(),1,`${id}: selected city keeps its marker`);
  assert.match(await marker.getAttribute('aria-label'),/Inspect/);
  const visible=await marker.evaluate(el=>{const a=el.getBoundingClientRect(),b=document.querySelector('.map-wrap').getBoundingClientRect();return a.right>b.left&&a.left<b.right&&a.bottom>b.top&&a.top<b.bottom});
  assert.ok(visible,`${id}: territory picker must bring the city marker into view`);
  if(capture)await page.screenshot({path:resolve(captureDir,`${id}.png`)});
  await page.locator('.grand-area[data-map-group="cisalpine"]').first().evaluate(el=>el.dispatchEvent(new MouseEvent('click',{bubbles:true})));
  assert.equal(await page.locator('#region-choice').inputValue(),'cisalpine');
  await marker.locator('circle').click({force:true});
  assert.equal(await page.locator('#region-choice').inputValue(),id,`${id}: clicking its dot must select the city, even beyond the source polygon`);
  if(id==='t041'){
   await page.locator('.grand-area[data-map-group="cisalpine"]').first().evaluate(el=>el.dispatchEvent(new MouseEvent('click',{bubbles:true})));
   await marker.focus();await page.keyboard.press('Enter');
   assert.equal(await page.locator('#region-choice').inputValue(),id,'the city marker must also work by keyboard');
  }
 }
 await page.locator('#order').click();
 await page.locator('[data-tab="map"]').click();
 await page.locator('#region-choice').selectOption('cisalpine');
 assert.equal(await page.locator('.march-review-overlay').count(),1,'the territory picker still opens pre-battle review while ordering a march');
 await page.locator('[data-review="cancel"]').click();
 await page.locator('#cancel-march').click();
 for(const phrase of ['site of Munda is disputed','蒙达的确切位置仍有争议']){
  await page.locator('#region-choice').selectOption('t068');
  assert.ok((await page.locator('.inspector').innerText()).includes(phrase));
  assert.equal(await page.locator('.inspector a[href*="1212762"]').count(),1);
  if(phrase.startsWith('site'))await page.locator('#lang').click();
 }
 assert.match(await page.locator('.grand-place[data-site="t041"]').getAttribute('aria-label'),/选择/);
 await page.locator('#region-choice').selectOption('t106');
 assert.equal(await page.locator('.inspector .map-group-note').filter({hasText:'扎马的确切位置有争议'}).count(),1);
 await page.locator('#region-choice').selectOption('t049');
 assert.equal(await page.locator('.inspector .map-group-note').filter({hasText:'建城年代有争议'}).count(),1);
 await page.locator('#region-choice').selectOption('t032');
 assert.match(await page.locator('.inspector .region-title h3').innerText(),/后来的卢格杜努姆所在地/);
 assert.match(await page.locator('.inspector .map-group-note').filter({hasText:'前43年'}).innerText(),/殖民城/);
 await page.locator('#region-choice').selectOption('t099');
 assert.equal(await page.locator('.inspector .map-group-note').filter({hasText:'准确位置有争议'}).count(),1);
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.locator('[data-tab="map"]').click();
 await page.locator('#region-choice').selectOption('t003');
 assert.equal(await page.locator('.grand-place[data-site="t003"]').count(),1);
 const colony=newGrandGame('senate');colony.year=-43;
 await page.evaluate(state=>sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state})),colony);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('[data-tab="map"]').click();
 await page.locator('#region-choice').selectOption('t032');
 assert.equal(await page.locator('.inspector .region-title h3').innerText(),'卢格杜努姆');
 assert.match(await page.locator('.inspector .map-group-note').filter({hasText:'前43年'}).innerText(),/殖民城/);
 assert.equal(await page.locator('#region-choice option[value="t032"]').innerText(),'卢格杜努姆');
 await page.evaluate(state=>sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state})),colony);
 await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded'});
 await page.locator('.grand-site').first().waitFor({state:'attached'});
 for(const id of ['t095','t097','t100']){
  const r=colony.regions.find(r=>r.id===id);
  await page.evaluate(async center=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center,zoom:6.4})},[r.lon,r.lat]);
  const marker=page.locator('.grand-site[data-site="'+id+'"]');
  await marker.waitFor({state:'visible'});
  await marker.evaluate(el=>el.click());
  assert.equal(await page.locator('#selection-title').innerText(),r.name[1]);
 }
 await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[4.8357,45.764],zoom:6.4})});
 await page.locator('.grand-site[data-site="t032"]').evaluate(el=>el.click());
 assert.equal(await page.locator('#selection-title').innerText(),'卢格杜努姆');
 assert.match(await page.locator('#command-detail').innerText(),/前43年/);
 for(const phrase of ['蒙达的确切位置仍有争议','site of Munda is disputed']){
  await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[-4.76,37.275],zoom:6.4})});
  await page.locator('.grand-site[data-site="t068"]').evaluate(el=>el.click());
  assert.ok((await page.locator('#command-detail').innerText()).includes(phrase));
  assert.equal(await page.locator('#command-detail a[href*="1212762"]').count(),1);
  if(!phrase.startsWith('site'))await page.locator('#language').click();
 }
 await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[4.8357,45.764],zoom:6.4})});
 await page.locator('.grand-site[data-site="t032"]').evaluate(el=>el.click());
 assert.equal(await page.locator('#selection-title').innerText(),'Lugdunum');
 assert.match(await page.locator('#command-detail').innerText(),/founded in 43 BCE/);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({base,inspected:targets,mobile:true,chinese:true,colonyYear:-43,errors,missing}));
}finally{await browser.close()}
