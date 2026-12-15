// Same-camera visual trials; no shipped style is edited by this script.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','atlas-land-art-trial');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(response.url())});
await page.route('http://spqr.test/**',async route=>{
 const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
 if(!file.startsWith(root+sep))return route.abort();
 const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
 try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
});
try{
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-free').click();
 await page.locator('.maplibregl-canvas').waitFor();
 await page.locator('#atlas-focus').click();
 const cameras=[['central-italy',[12.6,41.8],7.1],['apennines',[12.5,43.5],8.2],['alps',[9.6,46.3],6.5],['egypt',[31.3,30.6],7.1],['aegean',[24.5,37.9],7.1],['iberia',[-4,40.3],7.1]];
 const variants=['current','previous'];
 for(const [name,center,zoom] of cameras){
  await page.evaluate(async({center,zoom})=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center,zoom})},{center,zoom});
  await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden},null,{timeout:45000});
  await page.waitForTimeout(3500);
  for(const variant of variants){
   await page.evaluate(async variant=>{
    const {map}=await import(document.querySelector('script[type="module"]').src);
    if(variant==='previous'){
     const palette=['interpolate',['linear'],['elevation'],-100,'#eee4cc',0,'#eee4cc',200,'#eee4cc',260,'#e6ddc0',500,'#e6ddc0',560,'#c9c8aa',900,'#c9c8aa',960,'#a6aa94',1400,'#a6aa94',1460,'#8c917d',2000,'#8c917d',2060,'#c9c1aa',3000,'#c9c1aa'];
     map.setPaintProperty('land-base','fill-color','#d4d0ae');
     for(const layer of map.getStyle().layers)if(layer.type==='color-relief'&&layer.id.startsWith('land-elevation')&&!layer.id.includes('egypt'))map.setPaintProperty(layer.id,'color-relief-color',palette);
    }
   },variant);
   await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.areTilesLoaded()&&document.querySelector('#map-charting').hidden},null,{timeout:45000});
   await page.waitForTimeout(1000);
   await page.screenshot({path:resolve(output,`${name}-${variant}.png`)});
  }
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#atlas-focus').click();
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({output,cameras:cameras.map(c=>c[0]),variants,errors,missing}));
}finally{await browser.close()}
