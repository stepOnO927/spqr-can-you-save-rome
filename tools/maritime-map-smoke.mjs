import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {newGrandGame} from '../engine.js';
import {portZone} from '../naval.js';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const state=newGrandGame('senate'),own=state.naval.fleets.find(fleet=>fleet.owner==='senate'),enemy=state.naval.fleets.find(fleet=>fleet.owner==='caesar');
state.naval.intel.senate={
 sightingA:{owner:'caesar',zone:'adriatic',year:state.year,month:state.month},
 sightingB:{owner:'caesar',zone:'adriatic',year:state.year-1,month:12},
 stale:{owner:'caesar',zone:'adriatic',year:state.year-1,month:1}
};
own.order={kind:'supply',targetPort:'italiaS',cargo:12,path:[]};
enemy.port=null;enemy.zone=portZone('italiaS');enemy.order={kind:'blockade',targetPort:'italiaS',path:[]};
state.naval.reports.push({kind:'pirate-raid',owner:'senate',zone:'adriatic',year:state.year,month:state.month},{kind:'pirate-raid',owner:'caesar',zone:'eastern',year:state.year,month:state.month});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:Number(process.env.SPQR_MARITIME_WIDTH||1440),height:900}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());if(url.protocol==='blob:'){await route.continue();return}
  if(url.hostname!=='spqr.test'){await route.abort();return}
  const file=resolve(root,'.'+(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname));
  if(!file.startsWith(root+sep)){await route.abort();return}
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.addInitScript(value=>{localStorage.setItem('spqr-lang','en');sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:value}))},state);
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#map-initializing').waitFor({state:'hidden',timeout:90000});
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !!map.getLayer('grand-control')&&map.areTilesLoaded()&&!map.isMoving()},null,{timeout:60000});
 // CSS may hide the notification before any inline style is assigned.
 await page.locator('#status').waitFor({state:'hidden',timeout:10000});
 if(page.viewportSize().width<=600)await page.locator('#mobile-menu').click();
 await page.locator('#naval').click();
 try{await page.locator('.maritime-alert.blockade').first().waitFor({state:'attached'})}catch(error){const status=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return {style:map.isStyleLoaded(),loaded:map.loaded(),tiles:map.areTilesLoaded(),unloaded:Object.keys(map.getStyle().sources).filter(id=>!map.isSourceLoaded(id))}});throw Error(`Maritime markers missing: ${JSON.stringify(status)}; ${error.message}`)}
 assert.equal(await page.locator('.sea-zone').count(),15);
 assert.equal(await page.locator('.sea-zone').filter({hasText:'Bay of Biscay'}).count(),1);
 assert.equal(await page.locator('.sea-zone').filter({hasText:'Iberian Atlantic and Gibraltar'}).count(),1);
 assert.equal(await page.locator('.physical-label-sea:not([hidden])').count(),0,'physical sea names should not repeat operational sea-zone labels');
 await page.waitForFunction(async()=>{
  const {map}=await import(document.querySelector('script[type="module"]').src);
  const source=map.getSource('naval-lanes');
  if(!source||!map.isSourceLoaded('naval-lanes'))return false;
  return (await source.getData()).features.length>0&&map.queryRenderedFeatures({layers:['naval-lanes']}).length>0;
 },null,{timeout:30000});
 const lanes=await page.evaluate(async()=>{
  const {map}=await import(document.querySelector('script[type="module"]').src),layers=map.getStyle().layers;
  return {aboveSea:layers.findIndex(layer=>layer.id==='naval-lanes')>layers.findIndex(layer=>layer.id==='sea-final'),
   features:(await map.getSource('naval-lanes').getData()).features};
 });
 const checkBadges=async()=>{
  const group=page.locator('.sea-contacts[data-zone="adriatic"]');
  assert.equal(await group.locator('.reported').count(),2,'only recent hostile reports belong on the map');
  assert.ok(await group.locator('.fleet-map-marker:not(.reported)').count());
  const boxes=await group.locator('button').evaluateAll(elements=>elements.map(el=>el.getBoundingClientRect().toJSON()));
  assert.ok(boxes.length>=5);
  for(const [i,a] of boxes.entries()){
   assert.ok(a.width>0&&a.height>0);
   for(const b of boxes.slice(i+1))assert.ok(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top,'sea contacts overlap');
  }
 };
 await checkBadges();
 if(!process.env.SPQR_MARITIME_ROUTE_FOCUS){
  await page.waitForFunction(()=>{
   const buttons=[...document.querySelectorAll('.sea-contacts[data-zone="adriatic"] button')];
   return buttons.length>=5&&buttons.every(el=>{
    const b=el.getBoundingClientRect();
    return document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)===el;
   });
  },null,{timeout:12000});
 }
 assert.equal(lanes.aboveSea,true,'trade lanes must be painted above the sea fill');
 assert.ok(lanes.features.length>0);
 assert.ok(lanes.features.every(feature=>feature.geometry.coordinates.length>2||feature.geometry.type==='MultiLineString'),'trade lanes follow a routed water polyline');
 assert.match(await page.locator('.legend').innerText(),/Blockade|封锁/);
 assert.ok(await page.locator('.maritime-alert.convoy').count());
 assert.ok(await page.locator('.maritime-alert.hazard').count());
 assert.equal(await page.locator('.maritime-alert.hazard').count(),1,'foreign pirate reports must stay hidden');
 assert.match(await page.locator('.maritime-alert.blockade').first().getAttribute('title'),/Port is blockaded/);
 assert.match(await page.locator('.maritime-alert.convoy').first().getAttribute('title'),/12 food/);
 if(process.env.SPQR_MARITIME_ROUTE_FOCUS){await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[12.4,39],zoom:6.2})});await page.waitForFunction(()=>document.querySelector('#map-charting')?.hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99,null,{timeout:20000})}
 if(process.env.SPQR_MARITIME_SCREENSHOT)await page.screenshot({path:process.env.SPQR_MARITIME_SCREENSHOT});
 const verifyOverview=async()=>{
 if(page.viewportSize().width<1200)return;
 for(const zoom of [3.6,4.25,5.45]){
  await page.evaluate(async zoom=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[16,39],zoom})},zoom);
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))})
  const collisions=await page.evaluate(()=>{
   const all=[...document.querySelectorAll('.sea-zone,.sea-contacts button,.naval-port,.maritime-alert.blockade,.army')].map(el=>({name:el.classList.contains('sea-zone')?el.innerText:el.title||el.innerText,b:el.getBoundingClientRect()})).filter(o=>o.b.width&&o.b.height&&o.b.left<innerWidth&&o.b.top<innerHeight&&o.b.bottom>0&&o.b.right>0);
   const hits=[];all.forEach(({b:a,name},i)=>all.slice(i+1).forEach(({b,name:n})=>{if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)hits.push([name.slice(0,22),n.slice(0,22)])}));
   return hits;
  });
  assert.deepEqual(collisions,[],'marker collisions at zoom '+zoom);
 }
 };
 await verifyOverview();
 await page.locator('#language').click();
 await checkBadges();
 assert.equal(await page.locator('.sea-zone').filter({hasText:'比斯开湾'}).count(),1);
 assert.equal(await page.locator('.sea-zone').filter({hasText:'伊比利亚大西洋与直布罗陀海峡'}).count(),1);
 assert.match(await page.locator('.legend').innerText(),/有日期的危险报告/);
 assert.match(await page.locator('.maritime-alert.blockade').first().getAttribute('title'),/港口正受封锁/);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'maritime map must not overflow a narrow viewport');
 if(page.viewportSize().width<=600&&!await page.locator('#map-mode').isVisible())await page.locator('#brief-toggle').click();
 await verifyOverview();
 await page.locator('#map-mode').selectOption('political');
 assert.equal(await page.locator('.maritime-alert').count(),0);
 assert.equal(await page.locator('#map.sea-overview').count(),0);
 assert.ok(await page.locator('.physical-label-sea:not([hidden])').count()>0,'geographic sea names return outside maritime mode');
 assert.equal(await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.getPaintProperty('naval-lanes','line-opacity')}),0);
 assert.deepEqual(errors,[]);
 console.log('Maritime map shows observed hazards, own convoy and real port blockade in both languages; political mode clears the symbols.');
}finally{await browser.close()}
