// Matched cameras: current packed coastline versus the exact previous commit.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';
import sharp from 'sharp';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','coast-packed-comparison');
await mkdir(output,{recursive:true});
const baselineRef=process.env.SPQR_COAST_BASE_REF||'HEAD';
const originals=Object.fromEntries(['land','ocean'].map(kind=>[kind,execFileSync('git',['show',`${baselineRef}:mediterranean-${kind}.js`],{cwd:root,maxBuffer:12*1024*1024})]));
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const shots={baseline:{},packed:{}},errors=[];
try{
 for(const variant of ['baseline','packed']){
  const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage();
  page.on('pageerror',error=>errors.push(`${variant}: ${error.message}`));
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const kind=pathname.match(/^\/mediterranean-(land|ocean)\.js$/)?.[1];
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:variant==='baseline'&&kind?originals[kind]:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
  await page.locator('#map-initializing').waitFor({state:'detached',timeout:120000});
  await page.locator('#start-free').click();
  await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.areTilesLoaded()&&!map.isMoving()});
  shots[variant].overview=await page.screenshot({path:resolve(output,`${variant}-overview.png`)});
  for(const [name,center,zoom] of [['italy',[12.6,41.8],8.5],['aegean',[25,38.4],8.4],['egypt',[31,31],8.4]]){
   await page.evaluate(async({center,zoom})=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center,zoom})},{center,zoom});
   await page.locator('#map-charting').waitFor({state:'visible'});
   // Several terrain sources settle after the first map movement callback.
   await page.waitForTimeout(4500);
   await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},null,{timeout:120000});
   await page.locator('#map-charting').waitFor({state:'hidden'});
   shots[variant][name]=await page.screenshot({path:resolve(output,`${variant}-${name}.png`)});
  }
  await context.close();
 }
 for(const camera of ['overview','italy','aegean','egypt']){
  const crop={left:380,top:125,width:650,height:600};
  const [a,b]=await Promise.all(['baseline','packed'].map(async variant=>(await sharp(shots[variant][camera]).extract(crop).removeAlpha().raw().toBuffer())));
  assert.equal(a.length,b.length);
  let changed=0,sum=0,max=0;for(let i=0;i<a.length;i++){const d=Math.abs(a[i]-b[i]);if(d)changed++;sum+=d;max=Math.max(max,d)}
  console.log(JSON.stringify({baselineRef,camera,changedChannels:changed,totalChannels:a.length,meanAbsoluteError:sum/a.length,maxChannelDifference:max}));
  assert.equal(changed,0,`${camera}: packed coast must match the previous visual map`);
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
