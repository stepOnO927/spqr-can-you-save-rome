// Inspect DEM layer handoffs away from the Italian and Greek reference cameras.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import rivers from '../mediterranean-rivers.js';
import {physicalLabels} from '../map-lab/physical-labels.js';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const ebroAnchor=physicalLabels.find(label=>label.id==='ebro')?.point;
assert.ok(ebroAnchor&&rivers.features.filter(feature=>feature.properties.name==='Ebro').some(feature=>feature.geometry.coordinates.some(point=>Math.hypot(point[0]-ebroAnchor[0],point[1]-ebroAnchor[1])<.01)),'Ebro label must follow the bundled named river');
const output=resolve(root,'outputs','close-atlas-transition');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400)missing.push(`${response.status()} ${response.url()}`)});
try{
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.protocol==='blob:'){await route.continue();return}
  if(url.hostname!=='spqr.test'){await route.abort();return}
  const pathname=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname;
  const file=resolve(root,'.'+pathname);
  if(!file.startsWith(root+sep)){await route.abort();return}
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}
  catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-free').click();
 await page.locator('.maplibregl-canvas').waitFor();
 await page.locator('#map-mode').selectOption('terrain');
 let priorCenter=[12.4,43.2],priorZoom=5.45;
 const seamOnly=process.env.SPQR_SEAM_ONLY==='1';
 for(const [theater,center] of seamOnly?[['iberia',[-0.62,41.67]]]:[['iberia',[-0.62,41.67]],['egypt',[29.91,31.2]],['africa',[13.18,32.67]]]){
  for(const zoom of seamOnly?[9.01]:[7.95,8.05,8.6,8.99,9.01]){
   await page.evaluate(async({center,zoom})=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center,zoom})},{center,zoom});
   if(Math.abs(center[0]-priorCenter[0])+Math.abs(center[1]-priorCenter[1])>=2||Math.abs(zoom-priorZoom)>=1.5)
    await page.locator('#map-charting').waitFor({state:'visible',timeout:5000});
   priorCenter=center;priorZoom=zoom;
   await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},null,{timeout:45000});
   await page.locator('#map-charting').waitFor({state:'hidden',timeout:45000});
   await page.waitForTimeout(300);
   const clear=await page.locator('#map-charting').evaluate(node=>node.hidden&&getComputedStyle(node).display==='none');
   assert.ok(clear,`${theater} ${zoom}: loading curtain was visible`);
   await page.screenshot({path:resolve(output,`${theater}-${zoom.toFixed(2)}.png`)});
   if(theater==='iberia'&&zoom===9.01){
    const ebro=page.locator('.physical-label[data-physical-label="ebro"]');
    assert.equal(await ebro.isVisible(),true,'the named Ebro reach should orient the close Iberian valley');
    assert.equal(await ebro.innerText(),'Ebro River');
    const ebroBox=await ebro.boundingBox(),salduieBox=await page.locator('.grand-site[data-site="t054"]').boundingBox();
    assert.ok(ebroBox.x>salduieBox.x+salduieBox.width+20,'river label must clear the nearby site');
    await page.locator('#language').click();
    assert.equal(await ebro.innerText(),'埃布罗河');
    assert.equal(await ebro.isVisible(),true);
    await page.screenshot({path:resolve(output,'iberia-9.01-zh.png')});
    await page.locator('#language').click();
    for(const [label,layers] of [
     ['without-iberia-higher',['land-elevation-iberia-higher','relief-iberia-higher']],
     ['without-iberia-higher-color',['land-elevation-iberia-higher']],
     ['without-iberia-higher-shade',['relief-iberia-higher']],
     ['without-iberia-close',['land-elevation-iberia-higher','relief-iberia-higher','land-elevation-iberia-ultra','relief-iberia-ultra']],
     ['without-fine',['land-elevation-fine','relief-fine']]
    ]){
     await page.evaluate(async ids=>{const {map}=await import(document.querySelector('script[type="module"]').src);for(const id of ids)map.setLayoutProperty(id,'visibility','none')},layers);
     await page.waitForTimeout(250);
     await page.screenshot({path:resolve(output,`iberia-${label}.png`)});
     await page.evaluate(async ids=>{const {map}=await import(document.querySelector('script[type="module"]').src);for(const id of ids)map.setLayoutProperty(id,'visibility','visible')},layers);
    }
    for(const opacity of [.92,.82]){
     await page.evaluate(async value=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.setPaintProperty('land-elevation-iberia-higher','color-relief-opacity',value)},opacity);
     await page.waitForTimeout(250);
     await page.screenshot({path:resolve(output,`iberia-higher-opacity-${opacity}.png`)});
    }
    await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.setPaintProperty('land-elevation-iberia-higher','color-relief-opacity',1)});
    const mapOnlyStyle=await page.addStyleTag({content:'body > :not(#map) { visibility: hidden !important; }'});
    await page.screenshot({path:resolve(output,'iberia-map-only.png')});
    await mapOnlyStyle.evaluate(element=>element.remove());
   }
  }
 }
 assert.deepEqual(errors,[]);
 assert.deepEqual(missing,[]);
 console.log(JSON.stringify({output,referenceFrames:seamOnly?1:15,iberiaComparisonFrames:7,mapOnlyFrames:1,errors,missing}));
}finally{await browser.close()}
