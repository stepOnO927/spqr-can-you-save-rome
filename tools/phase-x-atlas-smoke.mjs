import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {GRAND_SITES} from '../grand-map-data.js';
const {lon,lat}=GRAND_SITES.find(site=>site.id==='italiaN');
const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
try{
 await page.route(/^https:\/\/fonts\./,route=>route.abort());
 await page.route('http://spqr.test/**',async route=>{const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));if(!file.startsWith(root))return route.abort();const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'}[extname(file)]||'application/octet-stream';try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}});

 await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{const {newGame,moveArmy,tick}=await import('/engine.js');const s=newGame();if(!moveArmy(s,'xiii','italiaN').ok)throw Error('Northern Italy march failed');
   tick(s);
   if(!moveArmy(s,'xiii','roma').ok)throw Error('Latium march failed');
   for(let i=0;i<4;i++)tick(s);
   if(s.objectiveProgress.frontier.status!=='lost')throw Error('No counterattack');
   sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}))});
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.maplibregl&&document.querySelector('.maplibregl-canvas'));
 await page.evaluate(()=>{
   const proto=window.maplibregl.Map.prototype,fly=proto.flyTo;
   proto.flyTo=function(options,...rest){window.__lastFlyTo=options;return fly.call(this,options,...rest)};
 });
 if(errors.length)throw Error(errors.join('\n'));

 assert.ok(await page.locator('#notifications').count());
 assert.match(await page.locator('#objectives').innerText(),/Lost|失去/);
 await page.locator('#chronicle').click();assert.match(await page.locator('#selection-title').innerText(),/Chronicle|战役/);
 assert.ok(await page.locator('.report-card').filter({hasText:/Northern Italy|意大利北部/}).count()>=2);
 await page.locator('#notifications').click();assert.match(await page.locator('#selection-title').innerText(),/Notifications|通知/);
 const loss=page.locator('.report-card.critical').filter({has:page.locator('[data-report-region="italiaN"]')}).filter({has:page.locator('[data-report-army-list]')}).first();
 await loss.locator('[data-report-battle]').click();
 assert.match(await page.locator('#command-detail').innerText(),/Northern Italy|意大利北部/);
 await page.locator('#notifications').click();
 await loss.locator('[data-report-army-list]').click();
 assert.match(await page.locator('#selection-title').innerText(),/armies|军队/i);
 await page.locator('#notifications').click();
 await loss.locator('[data-report-region]').click();
 assert.deepEqual(await page.evaluate(()=>window.__lastFlyTo?.center),[lon,lat]);
 assert.deepEqual(errors,[]);
 console.log('Phase X atlas browser smoke passed.');
}finally{await browser.close()}
