import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import historical from '../historical-territories.js?v=world-main-merge-1';
import {contextAreas} from '../context-areas.js';
import {REGIONS} from '../data.js?v=world-main-merge-1';
import {measureCoverage} from '../scripts/territory-coverage.mjs';

const base='http://127.0.0.1:'+(process.env.SPQR_SMOKE_PORT||5173);
const errors=[],observations=[];
const sample=measureCoverage(REGIONS,historical,contextAreas).sampleLocations;
// Separate campaigns must not inherit save slots, cached map workers or WebGL
// resources. Preserve a single browser throughout each real view transition.
try{
 await runScenario('atlas');
 await runScenario('campaign-reference');
 await runScenario('han-atlas');
 await runScenario('relief');
 await runScenario('council');
 await runScenario('organizations');
 assert.deepEqual(errors,[]);
 console.log('All '+REGIONS.length+' territory panels opened through map polygons, including a touch selection and Chinese guide.');
}finally{
 writeFileSync('theater-interaction.json',JSON.stringify({observations,errors},null,2));
}

async function runScenario(scenario){
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000},hasTouch:true});
page.setDefaultNavigationTimeout(90000);
page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
page.on('console',msg=>{if(msg.type()==='warning'&&msg.text().startsWith('Map data error'))console.warn(msg.text().slice(0,180))});
// Expose the camera only to the test harness. Click the visible canvas, never
// call a game handler or synthesize a map event.
// The preview server exposes MapLibre before importing the atlas. Observe
// the first marker once, leaving module delivery and browser caching intact.
await page.addInitScript(()=>{
 if(location.pathname!=='/map-lab/')return;
 Object.defineProperty(window,'maplibregl',{configurable:true,set(library){
  Object.defineProperty(window,'maplibregl',{value:library,writable:true,configurable:true});
  const proto=library.Marker.prototype,addTo=proto.addTo;
  proto.addTo=function(map,...rest){
   proto.addTo=addTo;
   window.__atlasCamera=map;
   return addTo.call(this,map,...rest);
  };
 }});
});
async function handoff(player,occupation=false){
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async ({player,occupation})=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  localStorage.setItem('spqr-lang','en');
  const state=newGame(player,{eurasia:player==='han',seed:13});
  if(occupation){
   const {transferTerritory}=await import('/territory.js');
   transferTerritory(state,'italiaN','caesar');
   const r=state.regions.find(r=>r.id==='italiaN');
   if(occupation==='peace'){
    const {diplomacy}=await import('/engine.js?v=world-main-merge-1');
    if(!diplomacy(state,'caesar','senate','peace',{acceptedByPlayer:true,titleAsset:{kind:'theater',id:r.id}}))throw Error('district treaty');
   }
   r.loyalty=38;r.localEntities.find(t=>t.id==='ariminum').seed=1;
   // Keep the field armies on a separate front for this controlled municipal decision.
   // The rules suite separately checks recapture and the resulting refund.
   for(const a of state.armies)if(a.owner==='senate')a.region='hispaniaS';
  }
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 },{player,occupation});
 await page.goto(base+'/map-lab/',{waitUntil:'domcontentloaded'});
 await waitForTheaterLayers();
}
async function waitForTheaterLayers(){
 await page.waitForFunction(()=>!!(window.__atlasCamera?.getLayer('context-hit')&&window.__atlasCamera.getLayer('road-hit')),undefined,{polling:200,timeout:90000});
}
async function hit(id,touch=false,contextCenter=null){
 await page.evaluate(center=>window.__atlasCamera.stop().jumpTo({center,zoom:6.6})&&true,contextCenter||sample[id]);
 const point=await page.waitForFunction(({id,context})=>{
  const m=window.__atlasCamera,canvas=m.getCanvas(),box=canvas.getBoundingClientRect();
  const layers=['context-hit','control','road-hit'];
  if(context)layers.push('east-reference');
  for(let radius=0;radius<=210;radius+=15){
   for(let i=0;i<(radius?16:1);i++){
    const p=[box.width/2+radius*Math.cos(i*Math.PI/8),box.height/2+radius*Math.sin(i*Math.PI/8)];
    const x=p[0]+box.left,y=p[1]+box.top;
    if(document.elementFromPoint(x,y)!==canvas)continue;
    const hits=m.queryRenderedFeatures(p,{layers});
    if(hits.length&&hits.every(f=>f.layer.id!=='road-hit'&&f.properties.id===id))return {x,y};
   }
  }
 },{id,context:!!contextCenter},{timeout:25000});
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
  const kind=guide?'guide':expected.length>1?'shared':'single';
  const filters=await page.evaluate(()=>['single','shared','guide'].map(k=>window.__atlasCamera.getFilter('focus-'+k)[2]));
  assert.equal(filters.filter(Boolean).length,1);
  assert.equal(filters[['single','shared','guide'].indexOf(kind)],id);
  observations.push({id,target,title,touch,kind});
  console.log('Opened '+target+' from '+id);
 }
}
try{
 const italy=historical.features.find(f=>f.properties.regions.includes('italiaN'));
 assert.ok(italy);
 const dialog=page.locator('dialog.lv-dialog');
 const snapshot=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const town=s=>s.regions.find(r=>r.id==='italiaN').localEntities.find(t=>t.id==='ariminum');
 const verifyMonth=(a,b)=>{
  assert.equal(b.year*12+b.month,a.year*12+a.month+1);
  const delta=['treasury','food','manpower'].map(key=>Math.round(b.factions[b.player][key]-a.factions[a.player][key]));
  assert.deepEqual(b.living.change,delta);
 };
 if(scenario==='organizations'){
  await page.goto(base+'/',{waitUntil:'domcontentloaded'});
  const before=await page.evaluate(async()=>{
   localStorage.setItem('spqr-lang','en');
   const {newGame,estimatedStrength,upgradeSave}=await import('/engine.js?v=world-main-merge-1');
   const {formCoalition}=await import('/coalitions.js?v=world-main-merge-1');
   const {observeDiplomacy}=await import('/diplomatic-knowledge.js?v=world-main-merge-1');
   const {proposeCommercialLeague,advanceCommercialLeagueOffers}=await import('/commercial-leagues.js?v=city-league-2');
   const s=newGame('caesar');
   for(const key of ['caesar:egypt','caesar:numidia','egypt:numidia'])s.relations[key]=40;
   s.relations['egypt:senate']=s.relations['numidia:senate']=-30;
   const result=formCoalition(s,'caesar',['egypt','numidia'],'senate',estimatedStrength,{name:'Jupiter Coalition'});
   if(!result.ok)throw Error(result.reason);
   observeDiplomacy(s);
   const offer=proposeCommercialLeague(s,'caesar',['egypt','numidia'],{name:'Mediterranean Grain League'});
   if(!offer.ok)throw Error(offer.reason);
   for(let i=0;i<4;i++){s.month++;advanceCommercialLeagueOffers(s,()=>.5)}
   const state=upgradeSave(JSON.parse(JSON.stringify(s)));
   sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
   return {league:state.world.commercialLeagues[0].id,coalition:result.coalition.id,rights:state.regions.map(r=>[r.id,r.owner,r.legalSovereign??null])};
  });
  await page.goto(base+'/map-lab/',{waitUntil:'domcontentloaded'});
  await waitForTheaterLayers();
  const mode=page.locator('#map-mode'),chooser=page.locator('#map-mode-details select[aria-label="Select organization"]');
  const paints=()=>page.evaluate(()=>{
   const map=window.__atlasCamera,expr=map.getPaintProperty('control','fill-color');
   const colors=Object.fromEntries(['gaul','egypt','numidia','italy'].map(id=>[id,expr[expr.indexOf(id)+1]]));
   return {colors,width:map.getPaintProperty('province-outline','line-width')};
  });
  const political=await paints();
  assert.equal(new Set(['gaul','egypt','numidia'].map(id=>political.colors[id])).size,3);
  await mode.selectOption('organization');
  await chooser.selectOption({label:'Jupiter Coalition'});
  const org=await paints();
  for(const id of ['gaul','egypt','numidia'])assert.equal(org.colors[id],'#9673b6');
  assert.equal(org.colors.italy,'#b39757');
  assert.ok(JSON.stringify(org.width).includes('egypt')&&!JSON.stringify(org.width).includes('italy'));
  const pins=page.locator('.organization-pin');
  assert.deepEqual((await pins.evaluateAll(nodes=>nodes.map(n=>n.dataset.orgTheater))).sort(),
   ['cisalpine','egypt','egyptUpper','gaul','narbo','numidia']);
  await page.locator('[data-org-focus="cisalpine"]').click();
  await page.waitForFunction(()=>!window.__atlasCamera.isMoving()&&window.__atlasCamera.getZoom()>6);
  const seat=page.locator('.organization-pin[data-coordinator=true]');
  assert.equal(await seat.locator('span').innerText(),'Jupiter Coalition');
  await seat.click({timeout:10000});
  assert.equal(await page.locator('[data-org-membership="cisalpine"] [data-org-choice]').count(),2);
  await page.screenshot({path:'theater-jupiter.png'});
  const selectLeague=page.locator('[data-org-membership="cisalpine"] [data-org-choice="'+before.league+'"]');
  await selectLeague.click();
  assert.equal(await chooser.inputValue(),before.league);
  assert.equal(await selectLeague.getAttribute('aria-pressed'),'true');
  await chooser.selectOption(before.coalition);
  page.once('dialog',d=>d.accept());
  await page.getByRole('button',{name:'LEAVE COALITION',exact:true}).click();
  assert.deepEqual(await chooser.locator('option').allTextContents(),['Mediterranean Grain League']);
  assert.equal(await pins.count(),6);
  assert.equal(await page.locator('[data-org-choice="'+before.coalition+'"]').count(),0);
  assert.equal(await page.locator('[data-organization="'+before.coalition+'"]').count(),0);
  await mode.selectOption('political');
  assert.equal(await pins.count(),0);
  assert.deepEqual(await paints(),political);
  await page.locator('#save').click();
  const saved=await snapshot();
  assert.deepEqual(saved.regions.map(r=>[r.id,r.owner,r.legalSovereign??null]),before.rights);
  assert.equal(saved.world.commercialLeagues.find(c=>c.id===before.league).status,'active');
  assert.equal(saved.coalitions.find(c=>c.id===before.coalition).status,'dissolved');
  await page.locator('#load').click();
  assert.equal(await page.locator('#selection-title').innerText().then(t=>t.toLowerCase()),'campaign loaded');
  await mode.selectOption('organization');
  assert.deepEqual(await chooser.locator('option').allTextContents(),['Mediterranean Grain League']);
  observations.push({scenario:'organizations',political,org,remaining:before.league});
  console.log('Jupiter Coalition: six reported theaters, mixed Italy, shared trade membership, withdrawal and saved territorial rights verified.');
  return;
 }
 if(scenario==='council'){
  // In this second position a peace treaty already granted the district,
  // but neither of its two town councils has consented yet.
  await handoff('caesar','peace');
  await hit(italy.properties.id);
  if(italy.properties.regions.length>1)await page.locator('[data-theater-choice="italiaN"]').click();
  await page.locator('#atlas-production').click();
  const panel=dialog.locator('[data-town-accord="ariminum"]');
  assert.match(await panel.innerText(),/council votes in two months/i);
  await page.locator('dialog.lv-dialog [data-lv="accord:ariminum"]').click();
  assert.match(await panel.innerText(),/Council vote in 2 months/);
  assert.ok(await dialog.locator('[data-lv="accord:iguvium"]').isDisabled());
  await dialog.locator('[data-lv=close]').click();
  await page.locator('#save').click();
  const sentAccord=await snapshot();
  assert.equal(town(sentAccord).municipalAccord.phase,'council');
  assert.equal(town(sentAccord).legalSovereign,'senate');
  await page.locator('#return-campaign').click();
  await page.locator('.lv-card [data-lv=field]').click();
  await dialog.locator('[data-district]').selectOption('italiaN');
  assert.match(await panel.innerText(),/Council vote in 2 months/);
  await dialog.locator('[data-lv=close]').click();
  await page.locator('#step').click();
  await page.locator('#new').click();
  await page.locator('[data-slot=save]').click();
  const firstAccord=await snapshot();verifyMonth(sentAccord,firstAccord);
  assert.equal(town(firstAccord).municipalAccord.sent,town(sentAccord).municipalAccord.sent);
  assert.equal(town(firstAccord).legalSovereign,'senate');
  console.log('District title stayed separate from the town. Paid council ballot and the other council’s hold survived the atlas handoff.');
  return;
 }
 const scopeMode=page.locator('#map-mode'),directory=page.locator('#scope-directory');
 if(scenario==='atlas'){
  await page.goto(base+'/',{waitUntil:'domcontentloaded'});
  await page.locator('.setup-advanced summary').click();
  await page.locator('#scenario-choice').selectOption('eurasia');
  assert.ok(await page.locator('#campaign-mandate').isDisabled());
  await page.locator('#campaign-guide').uncheck();
  await page.locator('.setup-advanced summary').click();
  await page.locator('#start-campaign').click();
  await page.locator('#open-atlas').click();
  await page.waitForURL('**/map-lab/',{waitUntil:'commit'});
  // The camera exists before the map load callback creates the outlying
  // buttons. Wait for the same usable layers as the subsequent handoffs.
  await waitForTheaterLayers();
  await page.locator('.outlying-theater[data-theater="puli"]').waitFor({state:'attached'});
  await page.locator('#save').click();
  const proof=await page.evaluate(()=>{
   const s=JSON.parse(localStorage.getItem('spqr-save-1'));
   return [s.player,s.eurasia,s.regions.length,!!s.factions.han,!!s.hanWorld,s.armies.some(a=>a.id==='puliGuard')];
  });
  assert.deepEqual(proof,['caesar',true,38,true,false,true]);
  console.log('Started Southern Route from campaign setup and saved the same 38 theaters from the atlas.');
  await handoff('caesar');
  await page.evaluate(()=>{window.__atlasCamera.stop().jumpTo({center:[4.5,47.54],zoom:5.6})});
  const caption=page.locator('[data-caption="gaul"]');
  await caption.waitFor({state:'visible',timeout:10000});
  await caption.click();
  await page.locator('[data-region-facts="gaul"]').waitFor({state:'attached'});
  assert.equal(await page.evaluate(()=>window.__atlasCamera.getFilter('focus-single')[2]),'gaul');
  assert.ok(await page.evaluate(()=>JSON.stringify(window.__atlasCamera.getPaintProperty('political-boundary','line-width')).includes('gaul|narbo')));
  assert.ok(await page.evaluate(()=>JSON.stringify(window.__atlasCamera.getFilter('divided-control')).includes('italy')));
  await page.screenshot({path:'theater-political.png'});
  await page.evaluate(()=>{window.__atlasCamera.stop().jumpTo({center:[4.5,47.54],zoom:6.8})});
  await caption.waitFor({state:'detached'});
  async function clickOutside(center){
   await page.evaluate(center=>{window.__atlasCamera.stop().jumpTo({center,zoom:6.6})},center);
   const point=await page.waitForFunction(center=>{
    const m=window.__atlasCamera,c=m.getCanvas(),p=m.project(center),box=c.getBoundingClientRect();
    const x=p.x+box.left,y=p.y+box.top;
    return document.elementFromPoint(x,y)===c&&{x,y};
   },center);
   const {x,y}=await point.jsonValue();
   await page.mouse.click(x,y);
  }
  // Scenario suggestions use public setup choices. They must not unlock
  // the inactive area or offer a march to it.
  for(const [point,en,zh,han] of [
   [[75.2,37.8],/Puli.*Southern Route/,/蒲犁.*欧亚南道/,false],
   [[108.95,34.27],/Guanzhong.*Southern Route/,/关中.*欧亚南道/,true]
  ]){
   await clickOutside(point);
   const detail=page.locator('#selection-detail');
   await detail.filter({hasText:en}).waitFor();
   assert.equal((await detail.innerText()).includes('playing as Han'),han);
   assert.equal(await page.locator('[data-march-from],[data-march-target],[data-region-facts]').count(),0);
   await page.locator('#language').click();
   assert.match(await detail.innerText(),zh);
   assert.equal((await detail.innerText()).includes('选择西汉'),han);
   await page.locator('#language').click();
  }
  console.log('Inactive Puli and Guanzhong guides explain different scenario choices in both languages.');
  // Click physical land outside the political outlines. A view shortcut
  // must move the camera and open a real theater without issuing an order.
  await clickOutside([74,40]);
  const view=page.locator('[data-view-theater]').first();
  await view.waitFor({state:'visible'});
  assert.match(await page.locator('#selection-detail').innerText(),/Central Asia.*no selectable theater/);
  assert.equal(await page.locator('[data-march-from]').count(),0);
  await page.locator('#language').click();
  assert.match(await page.locator('#selection-detail').innerText(),/中亚.*可操作战区/);
  await page.locator('#language').click();
  const near=await view.getAttribute('data-view-theater');
  await view.click();
  await page.locator('[data-region-facts="'+near+'"]').waitFor({state:'attached'});
  console.log('Unmodeled Central Asian land showed both languages and opened '+near+' for inspection only.');
  await scopeMode.selectOption('scope');
  assert.match(await page.locator('.brief .legend-title').innerText(),/28/);
  assert.equal(await directory.locator('option[value]:not([value=""])').count(),38);
  await directory.selectOption('puli');
  assert.match(await page.locator('#selection-detail').innerText(),/Puli.*Southern Route/);
  assert.equal(await page.locator('[data-march-from],[data-march-target],[data-region-facts]').count(),0);
  assert.equal(await page.evaluate(()=>window.__atlasCamera.getLayoutProperty('scope-land','visibility')),'visible');
  await page.locator('#language').click();
  assert.equal(await directory.inputValue(),'puli');
  assert.match(await page.locator('#scope-evidence').innerText(),/蒲犁/);
  await page.locator('#language').click();
  await directory.selectOption('roma');
  await page.locator('[data-region-facts="roma"]').waitFor({state:'attached'});
  assert.equal(await page.locator('#scope-evidence a').count(),0);
  await verify('illyricum',['illyricum'],true);
  assert.equal(await directory.inputValue(),'illyricum');
  assert.match(await page.locator('#scope-evidence').innerText(),/Issa.*Salona/s);
  await scopeMode.selectOption('political');
  assert.equal(await page.evaluate(()=>window.__atlasCamera.getLayoutProperty('scope-land','visibility')),'none');
  console.log('Scenario coverage distinguished inactive Puli, shared Rome and the Illyricum guide in classic play.');
  await page.screenshot({path:'theater-illyricum.png'});
  assert.deepEqual(await page.evaluate(async()=> (await window.__atlasCamera.getSource('contextAreas').getData()).features.map(f=>f.properties.id)),['illyricum']);
  for(const {properties:p} of historical.features)if(p.regions.length)await verify(p.id,p.regions);
  // A resolved trip has zero months left on its final leg. Advance past
  // delivery before loading so the date proves the save was accepted.
  await hit('italy');
  await page.locator('[data-theater-choice="italiaN"]').click();
  await page.locator('#control-scout').click();
  const confirmation=page.locator('#control-scout-feedback');
  assert.match(await confirmation.innerText(),/5 treasury and about 4 months/);
  await confirmation.getByRole('button',{name:'CONFIRM',exact:true}).click();
  await page.locator('#control-scout:disabled').waitFor({state:'attached'});
  const readTraveler=async()=>{
   await page.locator('#save-slot').selectOption('1');
   await page.locator('#save').click();
   return page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('spqr-save-1'));
    return {month:s.month,trip:s.controlScouts?.[0]};
   });
  };
  const sent=await readTraveler();
  assert.equal(sent.trip.region,'italiaN');
  assert.equal(sent.trip.remaining,4);
  for(let i=0;i<sent.trip.remaining;i++)await page.locator('#advance').click();
  const arrived=await readTraveler();
  assert.equal(arrived.trip.phase,'returned');
  assert.equal(arrived.trip.legRemaining,0);
  assert.equal(arrived.month,5);
  await page.locator('#advance').click();
  await page.locator('#save-slot').selectOption('2');
  await page.locator('#save').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-2')).month),6);
  await page.locator('#save-slot').selectOption('1');
  await page.locator('#load').click();
  assert.deepEqual(await readTraveler(),arrived);
  console.log('The atlas reloaded a returned traveler at month five with zero leg time.');
  return;
 }
 if(scenario==='campaign-reference'){
  await page.goto(base+'/',{waitUntil:'domcontentloaded'});
  await page.evaluate(async ()=>{
   const {newGame}=await import('/engine.js?v=world-main-merge-1');
   localStorage.setItem('spqr-lang','en');
   sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:newGame('han',{eurasia:true,seed:13})}));
  });
  await page.goto(base+'/',{waitUntil:'domcontentloaded'});
  const outline=page.locator('[data-east-reference="han-49"]');
  await outline.waitFor({state:'attached'});
  const visibleReference=()=>outline.evaluate(el=>{
   for(let y=200;y<innerHeight-120;y+=13)for(let x=300;x<innerWidth-220;x+=13){
    if(document.elementFromPoint(x,y)===el)return {x,y};
   }
  });
  const point=await visibleReference();
  assert.ok(point,'a campaign reference must be reachable through the map surface');
  await page.mouse.move(point.x,point.y);
  await page.mouse.down();await page.mouse.move(point.x+55,point.y,{steps:5});await page.mouse.up();
  assert.equal(await page.locator('dialog.eastern-atlas').count(),0,'a pan is not a click');
  const afterPan=await visibleReference();
  await page.mouse.click(afterPan.x,afterPan.y);
  const atlasDialog=page.locator('dialog.eastern-atlas[open]');
  await atlasDialog.waitFor({timeout:6000});
  assert.equal(await atlasDialog.locator('[data-eastern-choice]').count(),7);
  await page.screenshot({path:'theater-campaign-east.png'});
  await page.keyboard.press('Escape');
  await outline.press('Enter');
  await atlasDialog.locator('[data-eastern-choice="yutian"]').click();
  assert.equal(await page.locator('#region-choice').inputValue(),'yutian');
  const guide=page.locator('[data-theater-guide="hanHexi"]');
  // Bring the eastern corridor into view before testing a real hit away from the town.
  await page.locator('#region-choice').selectOption('hanHexi');
  const visibleGuide=()=>guide.evaluate(el=>{
   const box=el.getBoundingClientRect();
   for(let y=Math.max(0,box.top);y<Math.min(innerHeight,box.bottom);y+=2)
    for(let x=Math.max(0,box.left);x<Math.min(innerWidth,box.right);x+=2){
     if([0,2,-2].every(d=>document.elementFromPoint(x+d,y+d)===el))return {x,y};
    }
  });
  const bounds=await guide.boundingBox();
  const panel=await page.locator('.inspector').boundingBox();
  const viewport=page.viewportSize();
  assert.ok(bounds&&panel&&bounds.x>=panel.x+panel.width&&bounds.x+bounds.width<viewport.width*.8,
   JSON.stringify({bounds,panel,viewport}));
  const grip=await visibleGuide();
  if(!grip){
   console.error(await guide.evaluate(el=>{
    const box=el.getBoundingClientRect();
    return document.elementsFromPoint(box.x+box.width/2,box.y+box.height/2).map(e=>e.outerHTML.slice(0,90));
   }));
   await page.screenshot({path:'theater-obscured.png'});
  }
  assert.ok(grip,'exposed Hexi guide');
  // Save the geometry and actual pointer targets with the inspector text.
  const guidePath=await guide.getAttribute('d');
  const camera=()=>page.locator('#map-svg').getAttribute('viewBox');
  const before=await camera();
  await page.mouse.move(grip.x,grip.y);
  await page.mouse.down();await page.mouse.move(grip.x+40,grip.y,{steps:4});await page.mouse.up();
  assert.notEqual(await camera(),before);
  // Shu and the Hexi corridor share the visible camera after this pan.
  await page.locator('[data-theater-guide="hanShu"]').press('Enter');
  assert.equal(await page.locator('#region-choice').inputValue(),'hanShu');
  const tap=await visibleGuide();
  assert.ok(tap,'corridor visible from Shu');
  await page.mouse.click(tap.x,tap.y);
  assert.equal(await page.locator('#region-choice').inputValue(),'hanHexi');
  const source=page.locator('[data-guide-source="hanHexi"]');
  // Check the actual hit target like the SVG above. The inspector can still
  // be animating after selection, so do not infer clickability from stability.
  const summary=source.locator('summary');
  await summary.waitFor({state:'visible'});
  await summary.evaluate(el=>el.scrollIntoView({block:'nearest',behavior:'instant'}));
  const disclosure=await page.waitForFunction(()=>{
   const el=document.querySelector('[data-guide-source="hanHexi"] summary');
   if(!el)return false;
   const box=el.getBoundingClientRect(),x=box.left+box.width/2,y=box.top+box.height/2;
   return document.elementFromPoint(x,y)===el&&{x,y};
  },undefined,{polling:100,timeout:10000}).then(p=>p.jsonValue());
  await page.mouse.click(disclosure.x,disclosure.y);
  assert.equal(await source.evaluate(el=>el.open),true);
  assert.match(await source.innerText(),/Dunhuang.*Wuwei/s);
  const citation=source.locator('a');
  await citation.waitFor({state:'visible'});
  const inspected=await source.evaluate(el=>{
   const link=el.querySelector('a');
   return {text:el.innerText,url:link.href,width:link.getBoundingClientRect().width};
  });
  assert.ok(inspected.width>0);
  assert.equal(inspected.url,new URL(contextAreas.features.find(f=>f.properties.id==='hanHexi').properties.url).href);
  writeFileSync('theater-campaign-inspection.json',JSON.stringify({bounds,panel,viewport,guidePath,grip,tap,disclosure,inspected},null,2));
  console.log('Eastern campaign reference, corridor drag, keyboard and inspection passed.');
  return;
 }
 if(scenario==='han-atlas'){
  let blocked=0;
  await page.route(/^https:\/\/(server\.arcgisonline\.com|s3\.amazonaws\.com)\//,route=>{
   blocked++;
   return route.abort();
  });
  await handoff('han');
  await page.evaluate(()=>{window.__atlasCamera.stop().jumpTo({center:[99,38],zoom:5.25})});
  const localLand=()=>page.waitForFunction(()=>{
   const m=window.__atlasCamera;
   return !m.isMoving()&&m.isSourceLoaded('scope-land')&&
    m.queryRenderedFeatures(m.project([99,38]),{layers:['land-base']}).length>0;
  });
  await localLand();
  assert.ok(blocked>0,'external tiles unavailable');
  assert.equal(await page.locator('#map').evaluate(el=>getComputedStyle(el).isolation),'isolate');
  // At this camera a standard can overlap the briefing. No marker may
  // intercept a pointer intended for the visible panel.
  assert.deepEqual(await page.locator('.brief').evaluate(panel=>{
   const b=panel.getBoundingClientRect(),hits=[];
   for(const el of document.querySelectorAll('#map .maplibregl-marker')){
    const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
    if(x>b.left&&x<b.right&&y>b.top&&y<b.bottom&&document.elementFromPoint(x,y)?.closest('.maplibregl-marker'))hits.push(el.className);
   }
   return hits;
  }),[]);
  const theme=()=>page.evaluate(()=>window.__atlasCamera.getPaintProperty('guide-theme','line-color'));
  const political=await theme();
  assert.ok(political.includes('hanHexi'));
  const colored=await page.evaluate(()=>window.__atlasCamera.getPaintProperty('district-control','fill-color'));
  assert.deepEqual(colored,political);
  for(const area of contextAreas.features)assert.ok(colored.includes(area.properties.id),area.properties.id);
  await page.screenshot({path:'theater-guides.png',animations:'disabled',timeout:90000});
  await scopeMode.selectOption('supply');
  assert.notDeepEqual(await theme(),political);
  console.log('Local land and report colors verified without satellite imagery or remote elevation.');
  await scopeMode.selectOption('scope');
  assert.match(await page.locator('.brief .legend-title').innerText(),/38/);
  assert.equal(await directory.locator('optgroup').count(),3);
  await directory.selectOption('shanshanOasis');
  await page.locator('[data-region-facts="shanshanOasis"]').waitFor({state:'attached'});
  await page.waitForFunction(()=>!window.__atlasCamera.isMoving());
  const framed=await page.evaluate(()=>[[89.55,40.50],[88.17,39.02],[88.98,39.23]].every(p=>window.__atlasCamera.getBounds().contains(p)));
  assert.ok(framed);
  assert.match(await page.locator('#scope-evidence').innerText(),/Loulan.*Charklik/s);
  await page.screenshot({path:'theater-scope.png'});
  for(const [id,center,count,seat] of [['han-49',[114,31],7,'hanShu'],['yuezhi-49',[67.4,37.2],1,'bactra']]){
   await hit(id,false,center);
   const options=page.locator('#lab-orders [data-eastern-choice]');
   await options.first().waitFor({timeout:6000});
   assert.equal(await options.count(),count);
   assert.match(await page.locator('#selection-detail').textContent(),/Cliopatria/);
   const fits=()=>options.evaluateAll(buttons=>buttons.every(b=>
    b.clientWidth>=100&&b.clientHeight>=36&&b.scrollWidth<=b.clientWidth+1&&
    b.getBoundingClientRect().right<=b.closest('.selection').getBoundingClientRect().right));
   assert.ok(await fits(),id+' controls fit the English panel');
   if(count===7){
    await page.locator('#language').click();
    assert.match(await page.locator('#selection-title').textContent(),/西汉/);
    assert.ok(await fits(),'Chinese theater names have room to read horizontally');
    await page.evaluate(()=>{window.__atlasCamera.stop().jumpTo({center:[99,35],zoom:4.6})});
    await page.waitForFunction(()=>!window.__atlasCamera.isMoving()&&window.__atlasCamera.isSourceLoaded('east-history'));
    await localLand();
    await page.screenshot({path:'theater-eastern.png'});
    await page.locator('#language').click();
   }
   await page.locator('[data-eastern-choice="'+seat+'"]').click();
   const facts=page.locator('[data-region-facts="'+seat+'"]');
   await facts.waitFor({state:'attached'});
   assert.match(await facts.textContent(),/Cliopatria/);
   console.log('Eastern atlas inspected '+id+' through '+count+' public seats and opened '+seat);
  }
  await scopeMode.selectOption('political');
  console.log('Southern Route coverage framed both Shanshan guide areas in the Han campaign.');
  for(const id of ['han','puli','shache','yutian','qiemo','yuezhi'])assert.equal(await page.locator('.leader-map-label[data-court="'+id+'"]').count(),1,id);
  assert.deepEqual(await page.locator('#map-mode option').evaluateAll(options=>options.filter(o=>o.hidden&&['political','organization','suzerainty','access','frontier','exploration'].includes(o.value)).map(o=>o.value)),[]);
  const centerAt=async center=>page.evaluate(center=>{window.__atlasCamera.stop().jumpTo({center,zoom:6.6})},center);
  await centerAt([94.66,40.14]);
  await page.locator('.army[data-army="hanHexiGarrison"]').click();
  await centerAt([89.5,40.5]);
  const crossing=page.locator('[data-march-target="shanshanOasis"]');
  assert.match(await crossing.innerText(),/Access required.*Frontier/);
  await crossing.click();
  assert.match(await page.locator('.preview-detail').innerText(),/8 food.*6 treasury.*Negotiate/);
  assert.equal(await page.locator('#lab-orders [data-march-from]').inputValue(),'shanshanOasis');
  assert.ok(await page.getByRole('button',{name:'CONFIRM ORDER',exact:true}).isDisabled());
  assert.ok(await page.locator('[data-order="unauthorized_entry"]').isEnabled());
  await page.locator('#language').click();
  assert.match(await crossing.innerText(),/需通行权.*边疆/);
  await page.locator('#language').click();
  console.log('Closed Shanshan frontier quoted food and treasury and blocked ordinary orders in the atlas.');
  for(const {properties:p} of contextAreas.features)if(p.id!=='illyricum')await verify(p.id,[p.id],true);
  assert.deepEqual(new Set(observations.map(r=>r.target)),new Set(REGIONS.map(r=>r.id)));
  await page.setViewportSize({width:412,height:880});
  await page.waitForFunction(()=>window.__atlasCamera.getCanvas().getBoundingClientRect().width<=412);
  await verify('hanGuanzhong',['hanGuanzhong'],true,true);
  await page.locator('#language').click();
  await page.waitForFunction(()=>document.querySelector('[data-region-facts="hanGuanzhong"]')?.textContent.includes('虚线'));
  await page.screenshot({path:'theater-mobile.png'});
  await page.locator('#atlas-production').tap();
  assert.equal(await dialog.locator('[data-district]').inputValue(),'hanGuanzhong');
  assert.match(await dialog.innerText(),/工人上限/);
  assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+2));
  await dialog.locator('[data-lv=close]').tap();
  return;
 }
 await page.setViewportSize({width:1600,height:1000});
 await handoff('caesar',true);
 await hit(italy.properties.id);
 if(italy.properties.regions.length>1)await page.locator('[data-theater-choice="italiaN"]').click();
 await page.locator('#atlas-production').click();
 assert.equal(await dialog.locator('[data-district]').inputValue(),'italiaN');
 assert.match(await dialog.innerText(),/400 workers/);
 await dialog.locator('[data-lv="relief:ariminum"]').click();
 assert.match(await dialog.locator('[data-town-council="ariminum"]').innerText(),/Negotiating/);
 await dialog.locator('[data-lv=work]').click();
 await dialog.locator('[data-lv=works]').click();
 assert.ok(await dialog.locator('[data-lv="build:0"]').isDisabled());
 await dialog.locator('[data-lv=close]').click();
 await page.locator('#save').click();
 const before=await snapshot();
 assert.equal(town(before).relief.status,'pending');
 assert.equal(before.living.jobs[0].id,'italiaN');
 await page.locator('#advance').click();
 await page.locator('#save').click();
 const inAtlas=await snapshot();
 verifyMonth(before,inAtlas);
 assert.equal(town(inAtlas).relief.status,'pending');
 await page.locator('#return-campaign').click();
 await page.locator('.lv-card .lv-change').waitFor({state:'visible'});
 await page.locator('.lv-card [data-lv=field]').click();
 await dialog.locator('[data-district]').selectOption('italiaN');
 assert.match(await dialog.locator('[data-town-council="ariminum"]').innerText(),/Negotiating/);
 await dialog.locator('[data-lv=close]').click();
 await page.locator('#step').click();
 await page.locator('#new').click();
 await page.locator('[data-slot=save]').click();
 const after=await snapshot();
 verifyMonth(inAtlas,after);
 assert.equal(town(after).relief.status,'active');
 assert.equal(town(after).controller,'senate');
 assert.equal(after.living.jobs.length,0);
 assert.equal(after.living.stock[24],before.living.jobs[0].qty);
 await page.reload();await page.locator('.resume-game').click();
 await page.locator('.lv-card [data-lv=field]').click();
 await dialog.locator('[data-district]').selectOption('italiaN');
 assert.match(await dialog.innerText(),/600 workers/);
 assert.match(await dialog.locator('[data-town-council="ariminum"]').innerText(),/Truce/);
 await page.screenshot({path:'theater-relief.png'});
 console.log('District economy passed. Han touch, Italian map relief, crew dispatch, one monthly ledger in each view and saved municipal truce.');
}catch(error){
 console.error('Atlas diagnostics',await page.evaluate(()=>({
  path:location.pathname,ready:document.readyState,loading:!!document.querySelector('#spqr-preview-loading'),
  library:!!window.maplibregl,camera:!!window.__atlasCamera,markers:document.querySelectorAll('.city-marker').length
 })).catch(()=>null));
 await page.screenshot({path:'theater-failure.png'}).catch(()=>{});
 throw error;
}finally{
 await browser.close();
}
}
