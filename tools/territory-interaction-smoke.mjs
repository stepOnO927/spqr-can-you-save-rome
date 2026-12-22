import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import historical from '../historical-territories.js?v=world-main-merge-1';
import {contextAreas} from '../context-areas.js';
import {REGIONS} from '../data.js?v=world-main-merge-1';
import {measureCoverage} from '../scripts/territory-coverage.mjs';

const base='http://127.0.0.1:'+(process.env.SPQR_SMOKE_PORT||5173);
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000},hasTouch:true});
const errors=[],observations=[];
page.on('pageerror',e=>errors.push(e.message));
const sample=measureCoverage(REGIONS,historical,contextAreas).sampleLocations;
// Expose the camera only to the test harness. Click the visible canvas, never
// call a game handler or synthesize a map event.
await page.route('**/map-lab/lab.js*',async route=>{
 const response=await route.fetch();
 await route.fulfill({response,body:(await response.text())+'\nwindow.__atlasCamera=map;'});
});
async function handoff(player){
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async player=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  localStorage.setItem('spqr-lang','en');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:newGame(player)}));
 },player);
 await page.goto(base+'/map-lab/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__atlasCamera?.getLayer('context-hit')&&window.__atlasCamera.getLayer('road-hit'));
}
async function hit(id,touch=false){
 await page.evaluate(center=>window.__atlasCamera.stop().jumpTo({center,zoom:6.6})&&true,sample[id]);
 const point=await page.waitForFunction(id=>{
  const m=window.__atlasCamera,canvas=m.getCanvas(),box=canvas.getBoundingClientRect();
  const layers=['context-hit','control','road-hit'];
  for(let radius=0;radius<=210;radius+=15){
   for(let i=0;i<(radius?16:1);i++){
    const p=[box.width/2+radius*Math.cos(i*Math.PI/8),box.height/2+radius*Math.sin(i*Math.PI/8)];
    const x=p[0]+box.left,y=p[1]+box.top;
    if(document.elementFromPoint(x,y)!==canvas)continue;
    const hits=m.queryRenderedFeatures(p,{layers});
    if(hits.length&&hits.every(f=>f.layer.id!=='road-hit'&&f.properties.id===id))return {x,y};
   }
  }
 },id,{timeout:25000});
 const {x,y}=await point.jsonValue();
 if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
}
async function verify(id,expected,guide=false,touch=false){
 for(const target of expected){
  await hit(id,touch);
  if(expected.length>1){
   const options=page.locator('#lab-orders [data-theater-choice]');
   await options.first().waitFor({timeout:6000});
   assert.deepEqual((await options.evaluateAll(nodes=>nodes.map(n=>n.dataset.theaterChoice))).sort(),[...expected].sort(),id);
   await page.locator('[data-theater-choice="'+target+'"]').click();
  }
  const facts=page.locator('[data-region-facts="'+target+'"]');
  await facts.waitFor({state:'attached',timeout:6000});
  const title=await page.locator('#selection-title').textContent();
  assert.equal(title,REGIONS.find(r=>r.id===target).name[0],target);
  if(guide)assert.match(await facts.textContent(),/dashed guide/);
  observations.push({id,target,title,touch});
  console.log('Opened '+target+' from '+id);
 }
}
try{
 await handoff('caesar');
 await verify('illyricum',['illyricum'],true);
 await page.screenshot({path:'theater-illyricum.png'});
 assert.deepEqual(await page.evaluate(async()=> (await window.__atlasCamera.getSource('contextAreas').getData()).features.map(f=>f.properties.id)),['illyricum']);
 for(const {properties:p} of historical.features)if(p.regions.length)await verify(p.id,p.regions);
 await handoff('han');
 for(const {properties:p} of contextAreas.features)if(p.id!=='illyricum')await verify(p.id,[p.id],true);
 assert.deepEqual(new Set(observations.map(r=>r.target)),new Set(REGIONS.map(r=>r.id)));
 await page.setViewportSize({width:412,height:880});
 await page.waitForFunction(()=>window.__atlasCamera.getCanvas().getBoundingClientRect().width<=412);
 await verify('hanGuanzhong',['hanGuanzhong'],true,true);
 await page.locator('#language').click();
 await page.waitForFunction(()=>document.querySelector('[data-region-facts="hanGuanzhong"]')?.textContent.includes('虚线'));
 await page.screenshot({path:'theater-mobile.png'});
 assert.deepEqual(errors,[]);
 console.log('All 30 territory panels opened through map polygons, including a touch selection and Chinese guide.');
}catch(error){
 await page.screenshot({path:'theater-failure.png'}).catch(()=>{});
 throw error;
}finally{
 writeFileSync('theater-interaction.json',JSON.stringify({observations,errors},null,2));
 await browser.close();
}
