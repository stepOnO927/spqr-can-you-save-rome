import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const output=resolve(root,'outputs','grand-label-review');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
const collisions=async()=>page.evaluate(()=>{
 const rect=el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom}};
 const overlap=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
 const labels=[...document.querySelectorAll('.grand-region-label')].filter(el=>el.getBoundingClientRect().width>0).map(el=>({name:el.textContent,box:rect(el)}));
 const units=[...document.querySelectorAll('#map-svg .unit')].map(el=>({name:el.getAttribute('data-army'),box:rect(el)}));
 return labels.flatMap(label=>units.filter(unit=>overlap(label.box,unit.box)).map(unit=>[label.name,unit.name]));
});
const waterLabels=async()=>page.evaluate(()=>{
 const coast=document.querySelector('#landclip path');
 return [...document.querySelectorAll('.grand-region-label')].filter(el=>el.getBoundingClientRect().width>0&&!coast.isPointInFill(new DOMPoint(Number(el.getAttribute('x')),Number(el.getAttribute('y'))-4))).map(el=>el.textContent);
});
const macroLabels=async()=>page.evaluate(()=>{
 const labels=[...document.querySelectorAll('.grand-region-label')],visible=labels.filter(el=>el.getBoundingClientRect().width>0);
 const misplaced=visible.filter(el=>{
  if(!el.dataset.macro)return false;
  const box=el.getBBox(),point=new DOMPoint(box.x+box.width/2,box.y+box.height*.55);
  return ![...document.querySelectorAll('.grand-area')].filter(path=>path.dataset.macro===el.dataset.macro).some(path=>path.isPointInFill(point));
 }).map(el=>el.dataset.macro);
 return {visible:visible.length,total:labels.length,misplaced,hidden:labels.filter(el=>el.getBoundingClientRect().width===0).map(el=>({macro:el.dataset.macro||null,name:el.lastChild?.textContent?.trim()}))};
});
const placeCollisions=async()=>page.evaluate(()=>{
 const map=document.querySelector('#map-svg').getBoundingClientRect();
 const labels=[...document.querySelectorAll('.grand-place text')].map(el=>({name:el.textContent,box:el.getBoundingClientRect()}))
  .filter(({box})=>box.width>0&&box.height>0&&box.left>=map.left&&box.right<=map.right&&box.top>=map.top&&box.bottom<=map.bottom);
 const overlaps=[];
 for(let i=0;i<labels.length;i++)for(let j=i+1;j<labels.length;j++){
  const a=labels[i],b=labels[j];
  if(a.box.left<b.box.right-1&&b.box.left<a.box.right-1&&a.box.top<b.box.bottom-1&&b.box.top<a.box.bottom-1)overlaps.push([a.name,b.name]);
 }
 return overlaps;
});
const macroPlaceCollisions=async()=>page.evaluate(()=>{
 const box=el=>el.getBoundingClientRect(),visible=el=>{const r=box(el);return r.width>0&&r.height>0};
 const macros=[...document.querySelectorAll('.grand-region-label')].filter(visible);
 const places=[...document.querySelectorAll('.grand-place text')].filter(visible);
 return macros.flatMap(macro=>places.flatMap(place=>{
  const a=box(macro),b=box(place),area=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
  return area>1?[[macro.lastChild?.textContent?.trim(),place.textContent.trim(),Math.round(area)]]:[];
 }));
});
try{
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.protocol==='blob:')return route.continue();
  if(url.hostname!=='spqr.test')return route.abort();
  const pathname=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname;
  const file=resolve(root,'.'+pathname);
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}
  catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
 await page.locator(process.env.SPQR_LABEL_FACTION==='caesar'?'#entry-caesar':'#entry-senate').click();
 await page.waitForURL('**/map-lab/');
 await page.locator('#return-campaign').click();
 await page.waitForURL('http://spqr.test/');
 await page.locator('.grand-region-label').first().waitFor();
 const label=page.locator('.grand-region-label').first();
 assert.equal(await label.evaluate(el=>getComputedStyle(el).strokeWidth),'2px');
 const englishCollisions=await collisions();
 const englishWater=await waterLabels();
 const englishMacro=await macroLabels();
 assert.deepEqual(await macroPlaceCollisions(),[],'overview region titles must not overlap settlement names');
 assert.deepEqual(englishCollisions,[]);
 assert.deepEqual(englishWater,[]);
 assert.deepEqual(englishMacro.misplaced,[]);
 assert.ok(englishMacro.visible>=15,`too few geographic titles: ${JSON.stringify(englishMacro)}`);
 assert.ok(await page.locator('.grand-region-label[data-macro="sicilia"]').isVisible(),'Sicilia must remain named on its island in the English overview');
 await page.screenshot({path:resolve(output,'english.png')});
 await page.locator('#map-east').click();
 assert.deepEqual(await collisions(),[],'eastern names must not cover army markers');
 assert.deepEqual(await waterLabels(),[],'eastern names must not appear at sea');
 const easternMacro=await macroLabels();
 assert.deepEqual(await macroPlaceCollisions(),[],'eastern region titles must not overlap settlement names');
 assert.deepEqual(easternMacro.misplaced,[],'eastern names must remain within their geographic theater');
 assert.ok(easternMacro.visible>=3,`too few eastern geographic titles: ${JSON.stringify(easternMacro)}`);
 await page.screenshot({path:resolve(output,'english-east.png')});
 await page.locator('#map-east').click();
 await page.locator('#lang').click();
 assert.ok((await label.textContent()).length>0);
 const chineseCollisions=await collisions();
 const chineseWater=await waterLabels();
 const chineseMacro=await macroLabels();
 assert.deepEqual(await macroPlaceCollisions(),[],'Chinese region titles must not overlap settlement names');
 assert.deepEqual(chineseCollisions,[]);
 assert.deepEqual(chineseWater,[]);
 assert.deepEqual(chineseMacro.misplaced,[]);
 assert.ok(chineseMacro.visible>=15,`too few Chinese geographic titles: ${JSON.stringify(chineseMacro)}`);
 assert.ok(await page.locator('.grand-region-label[data-macro="sicilia"]').isVisible(),'西西里 must remain named on its island in the Chinese overview');
 await page.screenshot({path:resolve(output,'chinese.png')});
 await page.locator('#map-east').click();
 assert.deepEqual(await collisions(),[]);
 assert.deepEqual(await waterLabels(),[]);
 const easternChineseMacro=await macroLabels();
 assert.deepEqual(await macroPlaceCollisions(),[],'Chinese eastern region titles must not overlap settlement names');
 assert.deepEqual(easternChineseMacro.misplaced,[]);
 assert.ok(easternChineseMacro.visible>=3,`too few Chinese eastern titles: ${JSON.stringify(easternChineseMacro)}`);
 await page.screenshot({path:resolve(output,'chinese-east.png')});
 await page.locator('#map-east').click();
 await page.locator('#terrain-map').click();
 assert.deepEqual(await collisions(),[]);
 assert.deepEqual(await waterLabels(),[]);
 assert.deepEqual(await macroPlaceCollisions(),[],'terrain mode must keep regional titles clear of settlements');
 await page.locator('#political').click();
 for(let i=0;i<4;i++)await page.locator('#zoom-in').click();
 const place=page.locator('.grand-place text').first();
 await place.waitFor();
 assert.equal(await place.evaluate(el=>getComputedStyle(el).strokeWidth),'1.2px');
 assert.deepEqual(await placeCollisions(),[],'Chinese close-map place labels must not overlap');
 await page.screenshot({path:resolve(output,'chinese-local.png')});
 await page.locator('#lang').click();
 assert.deepEqual(await placeCollisions(),[],'English close-map place labels must not overlap');
 await page.locator('#lang').click();
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.deepEqual(await placeCollisions(),[],'mobile close-map place labels must not overlap');
 await page.screenshot({path:resolve(output,'mobile.png')});
 await page.setViewportSize({width:1440,height:900});
 for(let i=0;i<4;i++)await page.locator('#zoom-out').click();
 for(let month=0;month<6;month++){
  await page.locator('#step').click();
  assert.deepEqual(await collisions(),[],`month ${month+1}: a regional name covers an army`);
  assert.deepEqual(await waterLabels(),[],`month ${month+1}: a regional name moved into the sea`);
  assert.deepEqual(await macroPlaceCollisions(),[],`month ${month+1}: a regional name covers a settlement`);
 }
 if(await page.locator('[data-dismiss-alert]').count())await page.locator('[data-dismiss-alert]').click();
 await page.screenshot({path:resolve(output,'chinese-six-months.png')});
 const layoutTimings=await page.evaluate(async()=>{const {avoidGrandLabelCollisions}=await import('/map-label-layout.js?v=5'),svg=document.querySelector('#map-svg'),times=[];for(let i=0;i<5;i++){const start=performance.now();avoidGrandLabelCollisions(svg);times.push(Math.round((performance.now()-start)*10)/10)}return times});
 console.log(JSON.stringify({errors,output,englishCollisions,chineseCollisions,englishWater,chineseWater,englishMacro,chineseMacro,easternMacro,easternChineseMacro,layoutTimings}));
 if(errors.length)process.exitCode=1;
}finally{await browser.close()}
