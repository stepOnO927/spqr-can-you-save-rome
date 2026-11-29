import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const context=await browser.newContext({viewport:{width:390,height:844}});
 if(base==='http://spqr.test'){
  await context.route('https://**/*',route=>route.abort());
  await context.route('http://spqr.test/**',async route=>{
  const url=new URL(route.request().url()),relative=url.pathname==='/legacy/'?'legacy/index.html':url.pathname.slice(1),file=path.resolve(root,relative);
  if(!file.startsWith(root+path.sep)){await route.abort();return}
  try{const body=await readFile(file),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json'}[path.extname(file)]||'application/octet-stream';await route.fulfill({status:200,contentType:mime,body})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
 }
 const page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(new URL('/legacy/',base).href,{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>localStorage.setItem('spqr-legacy-profile-v1',JSON.stringify({coins:150,archive:[{id:'chronicle-demo',result:'retired',faction:'senate',year:-48,month:4,territories:30,battles:1,chronicle:[{type:'control',year:-49,month:2,region:'roma',previousOwner:'senate',newOwner:'caesar'},{type:'battle',year:-48,month:3,region:'italiaN',outcome:'lost',casualties:2554},{type:'control',year:-48,month:4,region:'roma',previousOwner:'caesar',newOwner:'senate'}]}]})));
 await page.reload();await page.locator('#nav-archive').click();await page.locator('.archive-details summary').click();
 assert.match(await page.locator('.archive-chronicle').innerText(),/Lost Roma[\s\S]*Ariminum[\s\S]*Captured Roma/);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.locator('#nav-lang').click();
 await page.locator('.archive-details summary').click();
 assert.match(await page.locator('.archive-chronicle').innerText(),/罗马失守[\s\S]*己方伤亡 2,554[\s\S]*夺取罗马/);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.reload();await page.locator('#nav-archive').click();await page.locator('.archive-details summary').click();
 assert.equal(await page.locator('.archive-chronicle li').count(),3);
 assert.deepEqual(errors,[]);
 console.log('Legacy campaign chronicle renders dated events in English and Chinese on mobile, survives refresh, and has no page errors or overflow.');
}finally{await browser.close()}
