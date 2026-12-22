import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
const root=resolve(import.meta.dirname,'..'),base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const output=resolve(root,'outputs','map-key');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1152,height:750}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
try{
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const url=new URL(route.request().url()),file=resolve(root,'.'+(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto(base+'/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-free').click();
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 await page.evaluate(async()=>{window.m=(await import(document.querySelector('script[type="module"]').src)).map});
 await page.waitForFunction(()=>m.getLayer('control-fronts')&&m.getLayer('ancient-route-ink'));
 const ready=async()=>{
  await page.waitForTimeout(800);
  await page.waitForFunction(()=>document.querySelector('#map-charting').hidden&&+getComputedStyle(document.querySelector('#map')).opacity>.99);
  await page.waitForTimeout(450);
 };
 await ready();
 await page.screenshot({path:resolve(output,'opening.png')});
 for(const [width,mode,z] of [[1152,'political',6.1],[1440,'terrain',7.7],[1001,'military',5.45],[900,'political',5.45],[390,'terrain',5.45],[1440,'political',5.45]]){
  await page.setViewportSize({width,height:800});
  await page.locator('#map-mode').selectOption(mode,{force:true});
  await page.evaluate(z=>{m.jumpTo({center:[12.6,43.8],zoom:z})},z);
  await ready();
  const key=page.locator('.map-key');
  if(width<=1000){
   if(await key.isHidden())await page.locator('.brief-toggle').click();
   await key.scrollIntoViewIfNeeded();
  }
  await key.waitFor();
  const info=await key.evaluate(key=>{
   const box=key.getBoundingClientRect();
   const intersects=sel=>{
    const b=document.querySelector(sel).getBoundingClientRect();
    return b.width>0&&b.left<box.right&&b.right>box.left&&b.top<box.bottom&&b.bottom>box.top;
   };
   return {inside:!!key.closest('.brief'),fits:box.left>=0&&box.right<=innerWidth+1&&key.scrollWidth<=key.clientWidth+1,clash:['.selection','.brief','.credits'].filter(intersects)};
  });
  console.log(width,mode,info);
  assert.equal(info.inside,width<=1000);
  assert.ok(info.fits);
  if(width>1000)assert.deepEqual(info.clash,[]);
  if(width>800)assert.ok(await page.evaluate(()=>document.querySelector('.brief').getBoundingClientRect().bottom<=document.querySelector('.maplibregl-ctrl-scale').getBoundingClientRect().top),'distance scale overlaps the sidebar');
  if(mode==='terrain'&&width===1440){
   const point=await page.evaluate(()=>{
    const rect=m.getCanvas().getBoundingClientRect();
    for(let y=300;y<580;y+=6)for(let x=550;x<915;x+=4){
     const roads=m.queryRenderedFeatures([x-rect.left,y-rect.top],{layers:['road-hit']});
     if(roads.some(r=>r.properties.name==='Via Flaminia')&&document.elementFromPoint(x,y)===m.getCanvas())return {x,y};
    }
   });
   assert.ok(point,'Via Flaminia should be selectable on the zoomed map');
   await page.mouse.click(point.x,point.y);
   await page.waitForTimeout(300);
   assert.match(await page.locator('.selection').innerText(),/Via Flaminia/i);
   await page.locator('#language').click();
   assert.match(await page.locator('.selection').innerText(),/弗拉米尼亚道/);
   await page.locator('#language').click();
  }
  await page.screenshot({path:resolve(output,width+'-'+mode+'.png')});
 }
 await page.locator('#language').click();
 assert.match(await page.locator('.map-key').innerText(),/阵营边界/);
 await page.evaluate(()=>{m.jumpTo({center:[13.845,41.145],zoom:9})});
 await ready();
 const result=await page.evaluate(()=>{
  const rect=m.getCanvas().getBoundingClientRect();
  const hits=p=>m.queryRenderedFeatures(m.project(p),{layers:['road-hit']}).map(f=>f.properties.name);
  const point=m.project([13.83319,41.18542]);
  return {gap:hits([13.84,41.145]),road:hits([13.83319,41.18542]),x:rect.left+point.x,y:rect.top+point.y};
 });
 assert.deepEqual(result.gap,[]);
 assert.ok(result.road.includes('Via Appia'));
 await page.mouse.click(result.x,result.y);
 await page.waitForTimeout(300);
 assert.match(await page.locator('.selection').innerText(),/复原路线与现代海岸线/);
 assert.equal(await page.locator('#command-detail a[href]').first().evaluate(a=>getComputedStyle(a).color),'rgb(240, 207, 136)');
 await page.screenshot({path:resolve(output,'appia-zh.png')});
 await page.locator('#language').click();
 assert.match(await page.locator('.selection').innerText(),/A gap marks/);
 console.log('Via Appia: offshore gap clear, bilingual click passed');
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
