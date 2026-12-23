// The city beneath a field standard must stay named and independently selectable.
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test/';
 if(!process.env.SPQR_PREVIEW_URL)await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.protocol==='blob:')return route.continue();
  if(url.hostname!=='spqr.test')return route.abort();
  const pathname=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname;
  const file=resolve(root,'.'+pathname);
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}
  catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:90000});
 await page.locator('#roman-faction').selectOption('senate');
 await page.locator('#difficulty').selectOption('standard');
 await page.locator('#start-free').click();
 await page.locator('.maplibregl-canvas').waitFor();
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !!map.getLayer('grand-control')},null,{timeout:30000});
 await page.locator('#map-initializing').waitFor({state:'hidden',timeout:90000});
 await page.locator('.grand-site[data-site="italiaN"]').waitFor({state:'visible',timeout:30000});
 for(const [width,language] of [[1440,'en'],[390,'zh']]){
  await page.setViewportSize({width,height:900});
  if(language==='zh')await page.locator('#language').click();
  await page.waitForFunction(async()=>{
   const {map}=await import(document.querySelector('script[type="module"]').src);
   return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden;
  },null,{timeout:60000});
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  await page.mouse.move(1,1);
  const labels=await page.evaluate(()=>{
   const rect=el=>el.getBoundingClientRect();
   const obstacles=[...document.querySelectorAll('.army .standard-field,.army .counter-text,.army .standard-pole,.rubicon-label')].map(rect);
   for(const flag of document.querySelectorAll('.army.spaced-right,.army.spaced-left')){
    const b=rect(flag),length=parseFloat(getComputedStyle(flag,'::after').width);
    const left=flag.classList.contains('spaced-right')?b.left-length:b.right;
    obstacles.push({left,right:left+length,top:b.bottom-1,bottom:b.bottom+1});
   }
   return ['cisalpine','italiaN'].map(id=>{
    const el=document.querySelector('[data-site="'+id+'"] .standard-town.legible');
    if(!el)return null;
    const b=rect(el);
    return {name:el.textContent,clear:b.width>20&&b.left>=0&&b.right<=innerWidth&&getComputedStyle(el).visibility==='visible'&&!obstacles.some(o=>o.left<b.right&&b.left<o.right&&o.top<b.bottom&&b.top<o.bottom)};
   });
  });
  const coast=await page.locator('[data-physical-label="adriatic"]').evaluate(el=>{
   const b=el.getBoundingClientRect(),style=getComputedStyle(el);
   return {text:el.textContent,visible:style.visibility==='visible'&&!el.hidden,italic:style.fontStyle==='italic',left:b.left,right:b.right};
  });
  assert.ok(coast.visible&&coast.left>=0&&coast.right<=width,JSON.stringify(coast));
  if(language==='zh'){
   assert.equal(coast.text,'亚得里亚海');
   assert.equal(coast.italic,false);
  }else assert.equal(coast.text,'MARE ADRIATICVM');
  console.log({width,labels,sites:await page.locator('.grand-site[data-site=cisalpine],.grand-site[data-site=italiaN]').evaluateAll(els=>els.map(el=>[el.className,el.textContent,el.offsetWidth,el.firstElementChild?.className]))});
  await page.screenshot({path:resolve(root,'outputs/standard-towns-'+width+'.png')});
  assert.ok(labels.every(l=>l?.clear),JSON.stringify(labels));
  assert.deepEqual(labels.map(x=>x.name),language==='zh'?['拉文纳','阿里米努姆']:['Ravenna','Ariminum']);
  for(const mode of ['military','political']){
   const toggle=page.locator('#brief-toggle');
   if(!await page.locator('#map-mode').isVisible())await toggle.click();
   await page.locator('#map-mode').selectOption(mode);
   if(width<600&&await page.locator('#map-mode').isVisible())await toggle.click();
   await page.waitForFunction(()=>['cisalpine','italiaN'].every(id=>document.querySelector('.grand-site[data-site="'+id+'"] .standard-town.legible')),null,{timeout:8000});
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
   await page.screenshot({path:resolve(root,'outputs/standard-towns-'+width+'-'+mode+'.png')});
   await page.waitForFunction(()=>['cisalpine','italiaN'].every(id=>document.querySelector('.grand-site[data-site="'+id+'"] .standard-town.legible')),null,{timeout:5000});
  }
 }
 await page.setViewportSize({width:1440,height:900});
 await page.locator('#language').click();
 if(!await page.locator('#map-mode').isVisible())await page.locator('#brief-toggle').click();
 await page.locator('#map-mode').selectOption('terrain');
 await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[12.6,44.1],zoom:9.05})});
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&document.querySelector('.grand-site[data-site="italiaN"]')?.classList.contains('beside-army')},null,{timeout:30000});
 await page.waitForTimeout(1000);
 const site=page.locator('.grand-site[data-site="italiaN"]');
 const flag=page.locator('.army[data-army="italy"]');
 const check=async()=>{
  await site.waitFor({state:'visible',timeout:8000});
  await flag.waitFor({state:'visible',timeout:8000});
  await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&document.querySelector('#map-charting').hidden});
  const positions=await page.evaluate(()=>{
   const city=document.querySelector('.grand-site[data-site="italiaN"]'),army=document.querySelector('.army[data-army="italy"]');
   const a=city.getBoundingClientRect(),b=army.getBoundingClientRect();
   return {city:city.textContent.trim(),cityWidth:a.width,cityHeight:a.height,armyWidth:b.width,overlap:a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom,compact:city.classList.contains('near-site')||city.classList.contains('near-army')};
  });
  assert.ok(positions.city.length>2,JSON.stringify(positions));
  assert.ok(positions.cityWidth>35&&positions.cityHeight>12,JSON.stringify(positions));
  assert.equal(positions.overlap,false,JSON.stringify(positions));
  assert.equal(positions.compact,false,JSON.stringify(positions));
  await site.click();
  assert.match(await page.locator('#selection-title').textContent(),/Ariminum|阿里米努姆|Northern Italy|北意大利/i);
  await flag.click();
  assert.match(await page.locator('#selection-title').textContent(),/Italian|意大利/i);
  return positions;
 };
 const results=[];
 for(const mode of ['terrain','political','military']){
  await page.locator('#map-mode').selectOption(mode);
  results.push({language:'en',mode,...await check()});
 }
 await page.locator('#language').click();
 for(const mode of ['terrain','political','military']){
  await page.locator('#map-mode').selectOption(mode);
  results.push({language:'zh',mode,...await check()});
 }
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({results,errors},null,2));
}finally{await browser.close()}
