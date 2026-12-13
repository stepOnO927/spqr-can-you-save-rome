import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const output=resolve(root,'outputs','aegean-label-smoke');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const places=[['euboea',[23.87,38.53],'Euboea','优卑亚岛'],['andros',[24.86,37.85],'Andros','安德罗斯岛'],['tenos',[25.11,37.59],'Tenos','提诺斯岛']];
async function waitForSettledChart(page){
 await page.evaluate(async()=>{
  const {map}=await import(document.querySelector('script[type="module"]').src),start=performance.now();
  while(map.isMoving()||!map.areTilesLoaded()||!document.querySelector('#map-charting').hidden||Number(getComputedStyle(document.querySelector('#map')).opacity)<.99){
   if(performance.now()-start>30000)throw Error('Map chart did not settle');
   await new Promise(resolve=>setTimeout(resolve,100));
  }
 });
}
try{
 for(const [width,height,lang] of [[1440,900,'en'],[390,844,'zh']]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname;
   const file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
  await page.locator('#start-free').click();
  await page.locator('.maplibregl-canvas').waitFor();
  if(lang==='zh')await page.locator('#language').click();
  if(width<=600&&await page.locator('.brief').evaluate(element=>element.classList.contains('collapsed')))await page.locator('#brief-toggle').click();
  await page.locator('#map-mode').selectOption('terrain');
  if(width<=600)await page.locator('#brief-toggle').click();
  for(const [id,point,en,zh] of places){
   await page.evaluate(async point=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:point,zoom:9.05})},point);
   if(id==='euboea')await page.locator('#map-charting').waitFor({state:'visible',timeout:5000});
   await waitForSettledChart(page);
   await page.waitForTimeout(1800);
   await waitForSettledChart(page);
   const result=await page.evaluate(async({id,point})=>{
    const {map}=await import(document.querySelector('script[type="module"]').src);
    const candidate=[...document.querySelectorAll('.physical-label')].find(el=>el.textContent===({euboea:'Euboea',andros:'Andros',tenos:'Tenos'}[id])||el.textContent===({euboea:'优卑亚岛',andros:'安德罗斯岛',tenos:'提诺斯岛'}[id]));
    return {land:map.queryRenderedFeatures(map.project(point),{layers:['land-base']}).length,labelText:candidate?.textContent,labelVisible:!!candidate&&!candidate.hidden&&getComputedStyle(candidate).display!=='none'};
   },{id,point});
   if(!result.land)await page.screenshot({path:resolve(output,`${id}-${lang}-${width}-land-check.png`)});
   assert.ok(result.land>0,`${id} label anchor is outside the mapped land: ${JSON.stringify(result)}`);
   assert.equal(result.labelText,lang==='en'?en:zh,`${id} localized label`);
   assert.ok(result.labelVisible,`${id} label should be visible: ${JSON.stringify(result)}`);
   await page.screenshot({path:resolve(output,`${id}-${lang}-${width}.png`)});
  }
  await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);await new Promise(resolve=>{map.once('moveend',resolve);map.jumpTo({center:[23.9,37.35],zoom:8.25})})});
  await page.locator('#map-charting').waitFor({state:'visible',timeout:5000});
  await page.waitForTimeout(500);
  await waitForSettledChart(page);
  await page.waitForTimeout(150);
  const myrtoan=await page.evaluate(async()=>{
   const {map}=await import(document.querySelector('script[type="module"]').src),point=[23.9,37.35];
   const label=document.querySelector('[data-physical-label="myrtoan"]'),box=label.getBoundingClientRect();
   const overlaps=selector=>{const el=document.querySelector(selector);if(!el||el.hidden||getComputedStyle(el).display==='none')return false;const rect=el.getBoundingClientRect();return box.left<rect.right&&box.right>rect.left&&box.top<rect.bottom&&box.bottom>rect.top};
   return {text:label.textContent,visible:!label.hidden&&getComputedStyle(label).display!=='none',land:map.queryRenderedFeatures(map.project(point),{layers:['land-base']}).length,overlap:['.brief','.selection','.map-controls','#locator'].filter(overlaps)};
  });
  assert.equal(myrtoan.text,lang==='en'?'Myrtoan Sea':'米尔托翁海');
  assert.ok(myrtoan.visible,`Myrtoan close-sea caption should be visible: ${JSON.stringify(myrtoan)}`);
  assert.equal(myrtoan.land,0,'Myrtoan caption must sit over mapped sea');
  assert.deepEqual(myrtoan.overlap,[],'Myrtoan caption must clear nearby controls and panels');
  const screenshot=await page.screenshot({path:resolve(output,`myrtoan-${lang}-${width}.png`)});
  if(width===1440){
   const [left,right]=await page.evaluate(async encoded=>{
    const image=new Image();image.src=`data:image/png;base64,${encoded}`;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
    return [715,725].map(x=>[...ctx.getImageData(x,650,1,1).data].slice(0,3));
   },screenshot.toString('base64'));
   assert.ok(Math.abs(left[0]-right[0])<20,`close sea should not show a rectangular tile boundary: ${left} / ${right}`);
  }
  assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log(JSON.stringify({output,places:[...places.map(p=>p[0]),'myrtoan'],languages:['en','zh']}));
}finally{await browser.close()}
