// Same-camera political color trial. This changes only the inspected DOM.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const output=resolve(root,'outputs','main-political-intensity-trial');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const [language,width] of [['en',1440],['zh',390]]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')errors.push(`${response.status()} ${response.url()}`)});
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
  await page.locator('#entry-continue').click();
  await page.locator('#map-svg .grand-area').first().waitFor();
  if(language==='zh')await page.locator('#lang').click();
  await page.locator('#close-panel').click().catch(()=>{});
  for(const camera of ['overview','closer']){
   if(camera==='closer')for(let i=0;i<2;i++)await page.locator('#zoom-in').click();
   const view=await page.locator('#map-svg').getAttribute('viewBox');
   for(const [name,opacity,blur] of [['current',.30,7],['stronger',.42,7],['tighter',.38,4]]){
    await page.locator('#map-svg').evaluate((svg,{opacity,blur})=>{
     for(const area of svg.querySelectorAll('.grand-area:not(.selected)'))area.setAttribute('fill-opacity',String(opacity));
     svg.querySelector('#grand-wash-blur feGaussianBlur').setAttribute('stdDeviation',String(blur));
    },{opacity,blur});
    assert.equal(await page.locator('#map-svg').getAttribute('viewBox'),view);
    await page.screenshot({path:resolve(output,`${language}-${width}-${camera}-${name}.png`)});
   }
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({language,width,errors}));
  await page.close();
 }
}finally{await browser.close()}
