import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
const root=resolve(import.meta.dirname,'..'),out=resolve(root,'outputs','coast-review');
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 for(const width of [1366,390]){
  const page=await browser.newPage({viewport:{width,height:width===390?844:768}}),errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
   try{await route.fulfill({status:200,contentType:mime[extname(file)]||'application/octet-stream',body:await readFile(file)})}catch{errors.push(pathname);await route.fulfill({status:404,body:'Missing'})}
  });
  await page.goto('http://spqr.test/map-lab/');
  await page.locator('#start-free').click();
  await page.locator('#map-initializing').waitFor({state:'detached',timeout:90000});
  for(const [mode,center,zoom] of process.env.SPQR_SUEZ?[['terrain',[32.35,30.84],8.1],['military',[32.5,30.23],8.1],['political',[31.1,30.8],5.7]]:[['political'],['terrain',[12.4,42.4],6.2],['military',[14.4,40.7],8.1],['political',[30.8,30.9],5.7]]){
   await page.locator('#map-mode').selectOption(mode,{force:true});
   if(center)await page.evaluate(async ({center,zoom})=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center,zoom})},{center,zoom});
   await page.waitForTimeout(1100);
   await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.loaded()&&!map.isMoving()&&document.querySelector('#map-charting').hidden},null,{timeout:90000});
   await page.waitForTimeout(650);
   await page.locator('#map-charting').waitFor({state:'hidden',timeout:90000});
   await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('#map')).opacity)>.99);
   if(mode==='terrain'&&!process.env.SPQR_SUEZ){
    const overlap=await page.evaluate(()=>{
     const rome=document.querySelector('[data-site="roma"].grand-site').getBoundingClientRect();
     return [...document.querySelectorAll('.grand-site.near-site')].some(el=>{
      const box=el.getBoundingClientRect();
      return box.width>0&&box.left<rome.right&&box.right>rome.left&&box.top<rome.bottom&&box.bottom>rome.top;
     });
    });
    assert.equal(overlap,false,'compact settlement hides part of the Rome label');
   }
   const name=[process.env.SPQR_SUEZ?'isthmus':process.env.SPQR_REVIEW||'after',width,center?.[0]===30.8?'egypt':mode].join('-');
   await page.screenshot({path:resolve(out,name+'.png')});
   console.log(name);
  }
  assert.deepEqual(errors,[]);
  await page.close();
 }
}finally{await browser.close()}
