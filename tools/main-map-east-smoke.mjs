import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import territoryPolygons from '../grand-territory-polygons.js';

assert.equal(territoryPolygons.features.length,121);
let coordinateCount=0;
function auditCoordinates(value){
 if(typeof value[0]==='number'){
  const [lon,lat]=value;coordinateCount++;
  assert.ok(lon>=-12&&lon<=70&&lat>=22&&lat<=55,`Operational cell point outside full campaign frame: ${lon}, ${lat}`);
  return;
 }
 for(const part of value)auditCoordinates(part);
}
for(const feature of territoryPolygons.features)auditCoordinates(feature.geometry.coordinates);
assert.ok(coordinateCount>1000);

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400)missing.push(`${response.status()} ${response.url()}`)});
await page.route('http://spqr.test/**',async route=>{
 const url=new URL(route.request().url());
 const pathname=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname;
 const file=resolve(root,'.'+pathname);
 if(!file.startsWith(root+sep)){await route.abort();return}
 const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}[extname(file)]||'application/octet-stream';
 try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}
 catch{await route.fulfill({status:404,body:'Not found'})}
});
try{
 await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
 await page.locator('#entry-continue').click();
 const openingView=(await page.locator('#map-svg').getAttribute('viewBox')).split(' ').map(Number);
 assert.equal(openingView[0],0);
 assert.equal(openingView[1],0);
 assert.ok(openingView[2]>1000&&openingView[3]>=650,'Opening view should fill the aspect-matched viewport');
 await page.locator('#map-east').click();
 const eastView=(await page.locator('#map-svg').getAttribute('viewBox')).split(' ').map(Number);
 assert.ok(eastView[0]>0&&Math.abs(eastView[0]+eastView[2]-1200*82/62)<2,'East control should reach the full eastern map edge');
 const rendered=await page.locator('#map-svg').evaluate(async svg=>{
  const image=svg.querySelector('image[href*="mediterranean-relief-ochre.webp"]');const raster=new Image();raster.src=image.href.baseVal;await raster.decode();
  const sea=svg.querySelector('image[href*="mediterranean-sea-main.webp"]');const seaRaster=new Image();seaRaster.src=sea.href.baseVal;await seaRaster.decode();
  const tail=svg.querySelector('[data-map-group="t120"].grand-area');
  const box=tail.getBBox();
  let point=null;
  for(let lon=55;lon<=65&&!point;lon++)for(let lat=25;lat<=36&&!point;lat++){
   const sample=svg.createSVGPoint();sample.x=(lon+12)/62*1200;sample.y=(55-lat)/31*650;
   if(tail.isPointInFill(sample))point={lon,lat,x:sample.x,y:sample.y};
  }
  return {raster:[raster.naturalWidth,raster.naturalHeight],seaRaster:[seaRaster.naturalWidth,seaRaster.naturalHeight],imageWidth:Number(image.getAttribute('width')),seaWidth:Number(sea.getAttribute('width')),backgroundWidth:Number(svg.querySelector('rect').getAttribute('width')),backgroundHeight:Number(svg.querySelector('rect').getAttribute('height')),tailEast:box.x+box.width,tailSouth:box.y+box.height,point};
 });
 assert.ok(rendered.raster[0]>6300&&rendered.raster[1]===2768,'Political relief must cover the full eastern and southern map');
 assert.deepEqual(rendered.seaRaster,[6348,2768],'Sea relief must use the full campaign frame');
 assert.ok(rendered.imageWidth>1587&&rendered.seaWidth===rendered.imageWidth&&rendered.backgroundWidth>1587&&rendered.backgroundHeight>690,'Sea and terrain background must reach 70°E and 22°N');
 assert.ok(rendered.tailEast>1500&&rendered.tailSouth>650&&rendered.tailSouth<rendered.backgroundHeight&&rendered.point,'Susa territory must render beyond the old east and south edges');
 const click=await page.locator('#map-svg').evaluate((svg,point)=>{const sample=svg.createSVGPoint();sample.x=point.x;sample.y=point.y;const screen=sample.matrixTransform(svg.getScreenCTM());return {x:screen.x,y:screen.y}},rendered.point);
 await page.mouse.click(click.x,click.y);
 assert.equal(await page.locator('[data-map-group="t120"].grand-area').getAttribute('class').then(value=>value.includes('selected')),true,'Eastern territory must remain clickable');
 if(process.env.SPQR_MAIN_EAST_SCREENSHOT)await page.screenshot({path:`${process.env.SPQR_MAIN_EAST_SCREENSHOT}-political.png`});
 await page.locator('#terrain-map').click();
 const terrain=await page.locator('#map-svg image[href*="mediterranean-relief-ochre.webp"]').evaluate(async image=>{const raster=new Image();raster.src=image.href.baseVal;await raster.decode();return [raster.naturalWidth,raster.naturalHeight]});
 assert.ok(terrain[0]>6300&&terrain[1]===2768,'Ochre terrain must cover the eastern and southern map');
 if(process.env.SPQR_MAIN_EAST_SCREENSHOT)await page.screenshot({path:`${process.env.SPQR_MAIN_EAST_SCREENSHOT}-terrain.png`});
 await page.locator('#lang').click();
 assert.match(await page.locator('#map-east').innerText(),/西部/);
 await page.locator('#map-east').click();
 assert.equal(Number((await page.locator('#map-svg').getAttribute('viewBox')).split(' ')[0]),0);
 await page.setViewportSize({width:390,height:844});
 await page.waitForFunction(()=>document.querySelector('#map-svg')?.viewBox.baseVal.width<400);
 await page.locator('#map-east').click();
 assert.ok(Number((await page.locator('#map-svg').getAttribute('viewBox')).split(' ')[0])>1000,'Mobile East control must reach the far end');
 await page.locator('#close-panel').click();
 if(process.env.SPQR_MAIN_EAST_SCREENSHOT)await page.screenshot({path:`${process.env.SPQR_MAIN_EAST_SCREENSHOT}-mobile.png`});
 for(let i=0;i<2;i++){
  await page.mouse.move(330,170);await page.mouse.down();await page.mouse.move(60,170,{steps:5});await page.mouse.up();
 }
 const farView=(await page.locator('#map-svg').getAttribute('viewBox')).split(' ').map(Number);
 assert.ok(farView[0]+farView[2]>1585,'Touch-sized map viewport must be able to pan to 70°E');
 await page.locator('#new').click();
 await page.locator('#faction-choice').selectOption('parthia');
 await page.locator('#start-campaign').click();
 assert.ok(Number((await page.locator('#map-svg').getAttribute('viewBox')).split(' ')[0])>800,'Parthian start should open around its eastern home territory');
 assert.deepEqual(missing,[]);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({eastView,rendered,terrain,errors,missing}));
}finally{await browser.close()}
