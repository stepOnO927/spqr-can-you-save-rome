// Check the live campaign map's sea name against the bundled coastline.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import land from '../mediterranean-land.js';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const inside=(ring,lon,lat)=>{
 let hit=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[i],b=ring[j];
  if((a[1]>lat)!==(b[1]>lat)&&lon<(b[0]-a[0])*(lat-a[1])/(b[1]-a[1])+a[0])hit=!hit;
 }
 return hit;
};
const landRings=land.features.flatMap(feature=>feature.geometry.type==='Polygon'?[feature.geometry.coordinates[0]]:feature.geometry.coordinates.map(polygon=>polygon[0]));
const onLand=(x,y)=>landRings.some(ring=>inside(ring,x*62/1200-12,55-y*31/650));
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const hosted=process.env.SPQR_MAP_SMOKE_URL;
const capturePrefix=hosted?'hosted-':'main-';
const errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400)missing.push(`${response.status()} ${response.url()}`)});
try{
 if(!hosted)await page.route('http://spqr.test/**',async route=>{
  const url=new URL(route.request().url()),file=resolve(root,'.'+(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname));
  if(!file.startsWith(root+sep)){await route.abort();return}
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto(hosted||'http://spqr.test/',{waitUntil:'domcontentloaded'});
 await page.locator('#entry-continue').click();
 assert.deepEqual(await page.locator('#grand-sea stop').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('stop-color'))),['#34717a','#2b626d','#24545f']);
 await mkdir(resolve(root,'outputs'),{recursive:true});
 const boxes=[];
 for(const [language,labels] of [['en',['MARE INTERNVM','PONTVS EVXINVS']],['zh',['地中海','黑海']]]){
  if(language==='zh')await page.locator('#lang').click();
  if(language==='zh'){
   const bosporus=page.locator('#map-svg .grand-region-label', {hasText:'博斯普鲁斯王国'});
   assert.equal(await bosporus.count(),1);
   assert.match(await bosporus.locator('title').textContent(),/辛梅里安博斯普鲁斯/);
  }
  const sea=page.locator('#map-svg .sea-name');
  assert.deepEqual(await sea.allTextContents(),labels);
  for(const [index,label] of labels.entries()){
   const box=await sea.nth(index).evaluate(el=>{const {x,y,width,height}=el.getBBox();return {x,y,width,height}});
   assert.ok(box.width>0&&box.height>0);
   // Sample rendered glyph bounds, including both ends and the baseline region.
   for(let x=box.x+2;x<box.x+box.width-1;x+=5)
    for(let y=box.y+2;y<box.y+box.height-1;y+=3)
     assert.equal(onLand(x,y),false,`${language} ${label} crosses land at ${x},${y}`);
   boxes.push({language,label,box});
  }
  await page.screenshot({path:resolve(root,`outputs/${capturePrefix}map-sea-${language}.png`)});
  await page.locator('#terrain-map').click();
  assert.deepEqual(await page.locator('#map-svg .sea-name').allTextContents(),labels);
  await page.screenshot({path:resolve(root,`outputs/${capturePrefix}map-sea-terrain-${language}.png`)});
  await page.locator('#political').click();
 }
 for(let zoom=0;zoom<2;zoom++)await page.locator('#zoom-in').click();
 for(const language of ['zh','en']){
  if(language==='en')await page.locator('#lang').click();
  const visible=await page.locator('#map-svg').evaluate(svg=>{
   const view=svg.viewBox.baseVal;
   return [...svg.querySelectorAll('.sea-name')].map(label=>{
    const box=label.getBBox();return {name:label.textContent,left:box.x,top:box.y,right:box.x+box.width,bottom:box.y+box.height,view:{left:view.x,top:view.y,right:view.x+view.width,bottom:view.y+view.height}};
   });
  });
  for(const label of visible)assert.ok(label.left>=label.view.left&&label.top>=label.view.top&&label.right<=label.view.right&&label.bottom<=label.view.bottom,`${language} cropped sea caption: ${JSON.stringify(label)}`);
  await page.screenshot({path:resolve(root,`outputs/${capturePrefix}map-sea-closer-${language}.png`)});
 }
 await page.locator('#lang').click();
 await page.setViewportSize({width:390,height:844});
 await page.waitForFunction(()=>document.querySelectorAll('#map-svg .sea-name').length===0);
 for(const language of ['zh','en']){
  if(language==='en')await page.locator('#lang').click();
  assert.equal(await page.locator('#map-svg').isVisible(),true);
  const collisions=await page.locator('#map-svg').evaluate(svg=>{
   const boxes=selector=>[...svg.querySelectorAll(selector)].map(el=>({name:el.textContent||el.parentElement?.getAttribute('data-army'),rect:el.getBoundingClientRect()}));
   const labels=boxes('.grand-place text'),units=boxes('.unit rect');
   return labels.flatMap(label=>units.filter(unit=>label.rect.left<unit.rect.right&&label.rect.right>unit.rect.left&&label.rect.top<unit.rect.bottom&&label.rect.bottom>unit.rect.top).map(unit=>`${label.name} / ${unit.name}`));
  });
  assert.deepEqual(collisions,[],`${language} mobile place labels must clear army badges`);
  // The mobile map intentionally omits basin-wide sea names for close Italian labels.
  assert.deepEqual(await page.locator('#map-svg .sea-name').allTextContents(),[]);
  await page.locator('#lang').hover();
  const buttonColors=await page.locator('#lang').evaluate(el=>({background:getComputedStyle(el).backgroundColor,color:getComputedStyle(el).color}));
  assert.deepEqual(buttonColors,{background:'rgb(209, 195, 161)',color:'rgb(86, 56, 43)'});
  await page.screenshot({path:resolve(root,`outputs/${capturePrefix}map-sea-mobile-${language}.png`)});
 }
 assert.deepEqual(errors,[]);
 assert.deepEqual(missing,[]);
 console.log(JSON.stringify({hosted:!!hosted,boxes,errors,missing}));
}finally{await browser.close()}
