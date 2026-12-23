// Check lake colours and capture coastlines at two campaign scales.
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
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
 await page.evaluate(async()=>{window.testMap=(await import(document.querySelector('script[type="module"]').src)).map});
 const settle=async()=>{
  await page.waitForFunction(()=>!testMap.isMoving()&&testMap.areTilesLoaded()&&document.querySelector('#map-charting').hidden,null,{timeout:120000});
  await page.waitForTimeout(650);
 };
 const snap=async name=>{
  await settle();
  await page.screenshot({path:resolve(root,'outputs/'+name+'.png'),clip:{x:383,y:119,width:746,height:668}});
 };
 await page.waitForFunction(()=>testMap.getLayer('grand-political-land-wash'),null,{timeout:90000});
 await snap('shore-italy');
 for(const mode of ['political','terrain','military']){
  await page.locator('#map-mode').selectOption(mode,{force:true});
  await settle();
  const clip=await page.evaluate(()=>{
   const p=testMap.project([10.65,45.53]),rect=testMap.getCanvas().getBoundingClientRect();
   if(!testMap.queryRenderedFeatures(p,{layers:['garda-overview']}).length)throw Error('Garda sample outside lake');
   return {x:Math.floor(p.x+rect.left)-1,y:Math.floor(p.y+rect.top)-1,width:3,height:3};
  });
  const png=await page.screenshot({clip});
  const rgb=await page.evaluate(async src=>{
   const image=new Image();image.src=src;await image.decode();
   const ctx=document.createElement('canvas').getContext('2d');
   ctx.drawImage(image,0,0);
   return Array.from(ctx.getImageData(1,1,1,1).data).slice(0,3);
  },'data:image/png;base64,'+png.toString('base64'));
  console.log(mode,'Garda',rgb);
  assert.ok(rgb[2]>rgb[0]+20&&rgb[1]>rgb[0]+20,'land tint on Garda');
 }
 await page.locator('#map-mode').selectOption('political',{force:true});
 await page.evaluate(()=>testMap.jumpTo({center:[24,37.7],zoom:6.5}));
 await snap('shore-aegean');
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
