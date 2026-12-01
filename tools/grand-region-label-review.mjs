// Audit the rendered overview labels against the same GSHHG land mask as the game.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import land from '../mediterranean-land.js';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','grand-region-label-review');
const tag=process.env.SPQR_LABEL_REVIEW_TAG||'current';
await mkdir(output,{recursive:true});
const rings=land.features.flatMap(feature=>feature.geometry.type==='Polygon'?[feature.geometry.coordinates[0]]:feature.geometry.coordinates.map(polygon=>polygon[0]));
const inside=(ring,lon,lat)=>{
 let hit=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[i],b=ring[j];
  if((a[1]>lat)!==(b[1]>lat)&&lon<(b[0]-a[0])*(lat-a[1])/(b[1]-a[1])+a[0])hit=!hit;
 }
 return hit;
};
const onLand=(x,y)=>rings.some(ring=>inside(ring,x*62/1200-12,55-y*31/650));
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
try{
 await page.route('http://spqr.test/**',async route=>{
  const url=new URL(route.request().url()),file=resolve(root,'.'+(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname));
  if(!file.startsWith(root+sep)){await route.abort();return}
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
 await page.locator('#entry-continue').click();
 const result=[];
 for(const language of ['en','zh']){
  if(language==='zh')await page.locator('#lang').click();
  const labels=await page.locator('#map-svg .grand-region-label').evaluateAll(elements=>elements.map(element=>{
   const {x,y,width,height}=element.getBBox();return {label:element.lastChild?.textContent?.trim(),anchor:[Number(element.getAttribute('x')),Number(element.getAttribute('y'))],box:{x,y,width,height}};
  }));
  for(const label of labels){
   let landSamples=0,total=0;
   const y=label.box.y+label.box.height/2;
   for(let x=label.box.x+2;x<label.box.x+label.box.width-1;x+=4){landSamples+=Number(onLand(x,y));total++}
   label.anchorOnLand=onLand(...label.anchor);
   label.baselineLandShare=total?Math.round(100*landSamples/total):0;
  }
  assert.equal(labels.length,23,`${language}: every strategic region should have one overview label`);
  if(language==='en')assert.equal(await page.locator('.grand-region-label', {hasText:'S. Italy'}).locator('title').textContent(),'Southern Italy');
  assert.ok(labels.every(label=>label.anchorOnLand&&label.baselineLandShare>=70),`${language}: overview names should sit mostly on land: ${JSON.stringify(labels.filter(label=>!label.anchorOnLand||label.baselineLandShare<70))}`);
  for(let i=0;i<labels.length;i++)for(let j=i+1;j<labels.length;j++){
   const a=labels[i].box,b=labels[j].box,overlap=Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));
   assert.ok(overlap<1,`${language}: ${labels[i].label} overlaps ${labels[j].label}`);
  }
  result.push({language,labels:labels.sort((a,b)=>a.baselineLandShare-b.baselineLandShare)});
  await page.screenshot({path:resolve(output,`${tag}-${language}.png`)});
  await page.locator('#terrain-map').click();
  assert.equal(await page.locator('#map-svg .grand-region-label').count(),23);
  await page.screenshot({path:resolve(output,`${tag}-${language}-terrain.png`)});
  await page.locator('#political').click();
 }
 const repaintMs=await page.evaluate(()=>{
  const samples=[];
  for(let i=0;i<4;i++){
   const start=performance.now();document.querySelector('#political').click();samples.push(Math.round(performance.now()-start));
  }
  return samples;
 });
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile map must not create horizontal page overflow');
 await page.screenshot({path:resolve(output,`${tag}-zh-mobile.png`)});
 await page.locator('#lang').click();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.screenshot({path:resolve(output,`${tag}-en-mobile.png`)});
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 const report={tag,result,repaintMs,errors,missing};
 await writeFile(resolve(output,`${tag}.json`),JSON.stringify(report,null,2));
 console.log(JSON.stringify(report));
}finally{await browser.close()}
