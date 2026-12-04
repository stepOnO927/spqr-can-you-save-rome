import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','atlas-charting-clarity');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 for(const [language,width,height] of [['en',1440,900],['en',1268,620],['zh',390,844]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(response.url())});
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
  await page.locator('#start-free').click();
  if(language==='zh')await page.locator('#language').click();
  await page.evaluate(async()=>{window.__spqrChartMap=(await import(document.querySelector('script[type="module"]').src)).map});
  await page.waitForFunction(()=>{const map=window.__spqrChartMap;return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden},null,{timeout:30000});
  await page.evaluate(()=>setTimeout(()=>window.__spqrChartMap.jumpTo({center:[-5,35],zoom:5.4}),50));
  await page.locator('#map-charting').waitFor({state:'visible',timeout:10000});
  await page.waitForFunction(()=>Math.abs(Number(getComputedStyle(document.querySelector('#map')).opacity)-.68)<.01,null,{timeout:10000});
  const charting=await page.evaluate(()=>{const map=document.querySelector('#map'),box=document.querySelector('#map-charting').getBoundingClientRect();return {opacity:Number(getComputedStyle(map).opacity),top:box.top,bottom:box.bottom,left:box.left,right:box.right,width:box.width,viewport:innerWidth,selectionTop:document.querySelector('.selection').getBoundingClientRect().top,attributionOpen:!!document.querySelector('#map .maplibregl-ctrl-attrib')?.open,text:document.querySelector('#map-charting').textContent}});
  assert.ok(Math.abs(charting.opacity-.68)<.01);
  if(width<=800)assert.ok(charting.bottom<=charting.selectionTop-8,'loading note must clear the mobile command panel');
  else assert.ok(charting.top>=87);
  assert.ok(charting.left>=0&&charting.right<=width);
  assert.equal(charting.attributionOpen,false,'attribution details must stay collapsed during a camera jump');
  assert.match(charting.text,language==='zh'?/绘制海岸与地形/:/CHARTING COAST AND TERRAIN/);
  await page.screenshot({path:resolve(output,`${language}-${width}-charting.png`)});
  await page.locator('#map-charting').waitFor({state:'hidden',timeout:30000});
  await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('#map')).opacity)>.99,null,{timeout:30000});
  if(width>800){
   const overlap=await page.evaluate(()=>{const a=document.querySelector('.map-key').getBoundingClientRect(),b=document.querySelector('.selection').getBoundingClientRect();return a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom});
   assert.equal(overlap,false,'the map legend must clear the command panel');
  }
  await page.screenshot({path:resolve(output,`${language}-${width}-ready.png`)});
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({language,width,charting,errors,missing}));
  await page.close();
 }
}finally{await browser.close()}
