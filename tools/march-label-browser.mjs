// Verify that march labels are individually clickable in both languages.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const base='http://spqr.test';
const browser=await chromium.launch({headless:true,chromiumSandbox:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
try{
 await page.route('**/*',route=>route.abort());
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep)){await route.abort();return}
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });


 page.setDefaultTimeout(60000);
 await page.goto(base+'/map-lab/',{waitUntil:'domcontentloaded'});

 await page.locator('#roman-faction').selectOption('senate');
 await page.locator('#difficulty').selectOption('standard');
 await page.locator('#start-free').click();
 await page.locator('#map-charting').waitFor({state:'hidden',timeout:120000});
 await page.locator('[data-army="italy"]').click();
 for(const lang of ['en','zh']){
  if(lang==='zh')await page.locator('#language').click();
  await page.locator('.reachable-destination').first().waitFor();
  await page.waitForTimeout(1500);
  await page.locator('#map-charting').waitFor({state:'hidden'});
  await page.waitForFunction(()=>[...document.querySelectorAll('.reachable-destination')].every(el=>{
   const r=el.getBoundingClientRect();
   return [.12,.5,.88].every(f=>document.elementFromPoint(r.x+r.width*f,r.y+r.height/2)?.closest('button')===el)
  }));
  await page.screenshot({clip:{x:475,y:225,width:540,height:410},path:'outputs/labels-'+lang+'.jpg',quality:85});
  const labels=await page.locator('.reachable-destination').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()));
  assert.equal(labels.length,6);
  for(const [i,a] of labels.entries())for(const b of labels.slice(i+1))
   assert.ok(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top,JSON.stringify([a,b]));
  console.log(lang,labels.length);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
}finally{await browser.close()}
