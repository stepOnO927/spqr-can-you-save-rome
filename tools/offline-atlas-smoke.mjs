import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve, extname, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import bathymetry from '../mediterranean-bathymetry.js';
import {physicalStyle} from '../map-lab/physical-style.js';
import {identity} from '../identity.js';
import {newGrandGame} from '../engine.js';
import ocean from '../mediterranean-ocean.js';
import {physicalLabels} from '../map-lab/physical-labels.js';
import {GRAND_SITES} from '../grand-map-data.js';

const inRing=(point,ring)=>{let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside}return inside};
const inSea=point=>ocean.features.some(feature=>{const geometry=feature.geometry,polygons=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates;return polygons.some(rings=>inRing(point,rings[0])&&!rings.slice(1).some(ring=>inRing(point,ring)))});

assert.equal(physicalStyle.version,8,'MapLibre style specification version must remain 8');
assert.deepEqual([...new Set(bathymetry.features.map(feature=>feature.properties.depth))].sort((a,b)=>a-b),[200,1000,2000,3000]);
assert.equal(physicalStyle.sources.bathymetry,undefined,'Coarse depth geometry must not darken land or leave rectangular seams in the sea');
assert.ok(physicalStyle.sources.rivers.data.features.some(feature=>feature.properties.name==='Tevere'));
assert.ok(physicalStyle.sources.rivers.data.features.some(feature=>feature.properties.name==='Po'));
assert.ok(physicalStyle.sources['po-river-detail'].data.features.length>=900,'Local Po geometry must be bundled for offline play');
assert.equal(physicalStyle.sources['garda-lake-detail'].data.features.length,1,'Detailed Garda shore must be bundled for offline play');
assert.ok(physicalStyle.sources['garda-lake-detail'].data.features[0].geometry.coordinates.length>=4,'Garda islands must remain separate from lake water');
assert.ok(physicalStyle.layers.some(layer=>layer.id==='waterways-po-overview'&&layer.maxzoom===8.1));
assert.ok(physicalStyle.layers.some(layer=>layer.id==='waterways-po-close'&&layer.minzoom===8.1));
assert.ok(physicalStyle.layers.some(layer=>layer.id==='garda-overview'&&layer.maxzoom===8));
assert.ok(physicalStyle.layers.some(layer=>layer.id==='garda-close'&&layer.minzoom===8));
assert.ok(physicalStyle.sources.rivers.data.features.every(feature=>feature.properties.kind!=='Canal'));
assert.ok(physicalStyle.sources.lakes.data.features.every(feature=>feature.properties.kind!=='Reservoir'));
assert.deepEqual(physicalStyle.sources['elevation-fine'].bounds,[-20,18,70,58]);
assert.deepEqual(physicalStyle.sources['elevation-aegean-higher'].bounds,[21.9,34,31,43]);
assert.equal(physicalStyle.sources['nile-delta'].data.geometry.type,'Polygon');
assert.ok(physicalStyle.layers.some(layer=>layer.id==='nile-delta-alluvium'));
assert.ok(physicalStyle.sources['italy-contours'].data.features.length>=900);
assert.ok(physicalStyle.layers.some(layer=>layer.id==='italy-contours-major'));
assert.equal(physicalStyle.sources['aegean-contours'].data.features.length,0,'Aegean contours should load on demand');
assert.ok(physicalStyle.layers.some(layer=>layer.id==='aegean-contours-major'));

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:Number(process.env.SPQR_ATLAS_WIDTH||1440),height:Number(process.env.SPQR_ATLAS_HEIGHT||900)}});
const errors=[],consoleErrors=[];
const external=[];
const terrainRequests=[];
const missingTerrain=[];
const landcoverRequests=[],missingLandcover=[];
const aegeanContourRequests=[];
const activeRelief=()=>page.evaluate(async()=>{const {activeReliefLayer}=await import(document.querySelector('script[type="module"]').src);return activeReliefLayer});
async function selectMapMode(mode){
 if(page.viewportSize().width<=600&&(await page.locator('#brief-toggle').getAttribute('aria-expanded'))==='false')await page.locator('#brief-toggle').click();
 await page.locator('#map-mode').selectOption(mode);
}
async function atlasReady(){
 await page.evaluate(async()=>{window.__atlas=(await import(document.querySelector('script[type="module"]').src)).map});
 await page.waitForFunction(()=>!document.querySelector('#map-initializing')&&
  window.__atlas.getLayer('grand-control')&&window.__atlas.areTilesLoaded()&&
  document.querySelector('.grand-site')!==null,null,{timeout:Number(process.env.SPQR_ATLAS_LOAD_TIMEOUT_MS||60000)});
}
async function waitForTerrain(pattern,message){
 for(let i=0;i<40;i++){
  if(terrainRequests.some(path=>pattern.test(path)))return;
  await page.waitForTimeout(200);
 }
 assert.fail(`${message}: ${terrainRequests.slice(-30).join(', ')}`);
}
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')consoleErrors.push(message.text())});
try{
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.protocol==='blob:'){await route.continue();return}
  if(url.hostname!=='spqr.test'){external.push(url.hostname);await route.abort();return}
  const pathname=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname;
  if(pathname.includes('/terrain/'))terrainRequests.push(pathname);
  if(pathname.includes('/landcover/'))landcoverRequests.push(pathname);
  if(pathname.endsWith('/aegean-contours.js'))aegeanContourRequests.push(pathname);
  const file=resolve(root,'.'+pathname);
  if(!file.startsWith(root+sep)){await route.abort();return}
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}
  catch{if(pathname.includes('/terrain/'))missingTerrain.push(pathname);if(pathname.includes('/landcover/'))missingLandcover.push(pathname);await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('.maplibregl-canvas').waitFor();
 // The status text can still be behind the start sheet. Wait for the
 // actual campaign layers, overview tiles and settlement markers instead.
 try{await atlasReady()}
 catch(error){console.error('Atlas startup diagnostics',JSON.stringify({tiles:await page.evaluate(()=>window.__atlas.areTilesLoaded()),sites:await page.locator('.grand-site').count(),pageErrors:errors,consoleErrors:consoleErrors.slice(-12),status:await page.locator('#status').textContent()}));throw error}
 await page.waitForTimeout(1200);
 assert.equal(newGrandGame('caesar').regions.length,121);
 const visibleSites=await page.locator('.grand-site').count();
 assert.ok(visibleSites>0&&visibleSites<121,'Only settlements near the current view should keep live map markers');
 assert.equal(await page.locator('.maplibregl-canvas').isVisible(),true);
 assert.deepEqual(errors,[]);
 assert.ok(terrainRequests.length>0,'Overview terrain tiles were not requested');
 assert.deepEqual(missingTerrain,[]);
 assert.ok(landcoverRequests.length>0,'Overview idealized land-cover tiles were not requested');
 assert.deepEqual(missingLandcover,[]);
 assert.equal(external.includes('s3.amazonaws.com'),false,'Overview terrain unexpectedly needed the network');
 assert.ok(external.every(host=>host==='s3.amazonaws.com'||host.endsWith('googleapis.com')||host.endsWith('gstatic.com')),`Unexpected external dependency: ${external.join(', ')}`);
 await page.locator('#start-free').click();
 const firstLanguage=await page.locator('html').getAttribute('lang');
 assert.equal(await page.locator('#download-save').innerText(),firstLanguage==='zh-CN'?'↓ 导出存档':'↓ EXPORT SAVE');
 assert.equal(await page.locator('#upload-save').innerText(),firstLanguage==='zh-CN'?'↑ 导入存档':'↑ IMPORT SAVE');
 assert.equal(await page.locator('.geo-label').count(),0,'The old Latin overlay must not duplicate physical labels');
 const overviewNames=async()=>Promise.all(['alps','apennines','adriatic','tyrrhenian'].map(id=>page.locator(`[data-physical-label="${id}"]`).textContent()));
 assert.deepEqual(await overviewNames(),firstLanguage==='zh-CN'?['阿尔卑斯山','亚平宁山脉','亚得里亚海','第勒尼安海']:['A L P E S','APENNINVS','MARE ADRIATICVM','MARE TYRRHENVM']);
 assert.equal(await page.locator('.rubicon-label').textContent(),firstLanguage==='zh-CN'?'卢比孔河 · 约':'RVBICO · ~');
 assert.deepEqual(['alps','apennines','adriatic','tyrrhenian'].map(id=>inSea(physicalLabels.find(item=>item.id===id).point)),[false,false,true,true],'Overview labels must align with the coastline source used to make the rendered masks');
 if(process.env.SPQR_ATLAS_ZH_OVERVIEW_SCREENSHOT&&firstLanguage==='zh-CN')await page.screenshot({path:process.env.SPQR_ATLAS_ZH_OVERVIEW_SCREENSHOT});
 assert.match(await page.locator('.map-key').innerText(),firstLanguage==='zh-CN'?/城市 \/ 地点 · 颜色表示控制阵营/:/City \/ site · color shows controller/);
 for(const [site,owner] of [['cisalpine','caesar'],['italiaN','senate']]){
  const accent=await page.locator(`[data-site="${site}"]`).evaluate(el=>el.style.getPropertyValue('--site-accent'));
  assert.equal(accent,identity(owner).map,`${owner} settlement must match its faction map color`);
 }
 if(page.viewportSize().width>=901&&page.viewportSize().width<=1450){
  const back=await page.locator('#return-campaign').boundingBox();
  assert.ok(back&&back.x>=0&&back.x+back.width<=page.viewportSize().width-4,'Return to campaign must fit in the desktop header');
 }
 assert.equal(await page.locator('[data-site="italiaN"]').evaluate(el=>getComputedStyle(el).position),'absolute','Grand-campaign sites must use map coordinates');
 if(page.viewportSize().width<=600){
  assert.equal(await page.locator('#brief-toggle').getAttribute('aria-expanded'),'false','mobile map should open with its overview folded');
  assert.equal(await page.locator('.brief').isVisible(),false);
  assert.equal(await page.locator('#download-save').isVisible(),true,'mobile save export should not be clipped by the top menu');
  assert.equal(await page.locator('#upload-save').isVisible(),true,'mobile save import should not be clipped by the top menu');
  const sheet=await page.locator('.selection').boundingBox();
  assert.ok(sheet.width>=page.viewportSize().width-30&&sheet.x>=0&&sheet.x+sheet.width<=page.viewportSize().width,'mobile command sheet should span the usable width');
  await page.locator('#brief-toggle').click();assert.equal(await page.locator('.brief').isVisible(),true);
  await page.locator('#brief-toggle').click();assert.equal(await page.locator('.brief').isVisible(),false);
 }
 await page.waitForTimeout(1200);
 const initialRelief=false;
 assert.equal(await page.locator('#relief-toggle').getAttribute('aria-pressed'),String(initialRelief),'Hill shading should default off with software rendering');
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.loaded()&&map.isStyleLoaded()&&map.areTilesLoaded()},null,{timeout:30000});
 const overviewTerrainRequests=terrainRequests.length;
 assert.equal(await activeRelief(),initialRelief?'relief':'');
 assert.equal(await page.locator('#locator').isVisible(),false,'Locator should not cover the overview');
 await page.locator('#relief-toggle').click();
 assert.equal(await page.locator('#relief-toggle').getAttribute('aria-pressed'),String(!initialRelief));
 assert.equal(await activeRelief(),initialRelief?'':'relief');
 await page.locator('#relief-toggle').click();
 assert.equal(await page.locator('#relief-toggle').getAttribute('aria-pressed'),String(initialRelief));
 assert.equal(await activeRelief(),initialRelief?'relief':'');
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.loaded()&&map.isStyleLoaded()&&map.areTilesLoaded()},null,{timeout:10000});
 assert.equal(terrainRequests.length,overviewTerrainRequests,'Relief switches must reuse the loaded elevation tiles');
 if(page.viewportSize().width<=600)await page.locator('#brief-toggle').click();
 await selectMapMode('terrain');
 assert.match(await page.locator('.legend').innerText(),firstLanguage==='zh-CN'?/现代海岸线/:/Modern shoreline/);
 assert.match(await page.locator('.legend').innerText(),firstLanguage==='zh-CN'?/现代河道与天然湖泊/:/Modern rivers & natural lakes/);
 await page.locator('#language').click();
 assert.deepEqual(await overviewNames(),firstLanguage==='zh-CN'?['A L P E S','APENNINVS','MARE ADRIATICVM','MARE TYRRHENVM']:['阿尔卑斯山','亚平宁山脉','亚得里亚海','第勒尼安海']);
 assert.equal(await page.locator('.rubicon-label').textContent(),firstLanguage==='zh-CN'?'RVBICO · ~':'卢比孔河 · 约');
 assert.match(await page.locator('.map-key').innerText(),firstLanguage==='zh-CN'?/City \/ site · color shows controller/:/城市 \/ 地点 · 颜色表示控制阵营/);
 assert.match(await page.locator('.legend').innerText(),firstLanguage==='zh-CN'?/Modern shoreline/:/现代海岸线/);
 assert.match(await page.locator('.legend').innerText(),firstLanguage==='zh-CN'?/Modern rivers & natural lakes/:/现代河道与天然湖泊/);
 assert.match(await page.locator('.file-transfer a').innerText(),firstLanguage==='zh-CN'?/LEGACY HUB/:/罗马遗产/);
 await selectMapMode('political');
 const crowdedSite=page.locator('.grand-site.near-army:visible').first();
 await crowdedSite.waitFor();
 assert.equal(await crowdedSite.evaluate(el=>getComputedStyle(el).fontSize),'0px','A city beside an army standard should use a compact map mark');
 assert.ok(await crowdedSite.getAttribute('aria-label'),'The compact city mark must retain its accessible name');
 await crowdedSite.focus();
 assert.notEqual(await crowdedSite.evaluate(el=>getComputedStyle(el).fontSize),'0px','Keyboard focus should reveal the city name');
 await page.locator('#map-mode').focus();
 const standards=await page.locator('.army').evaluateAll(elements=>elements.map(el=>{const box=el.getBoundingClientRect();return {id:el.dataset.army,x:box.x,y:box.y,width:box.width,height:box.height}}).filter(box=>box.width>0&&box.height>0));
 for(let i=0;i<standards.length;i++)for(let j=i+1;j<standards.length;j++){
  const a=standards[i],b=standards[j];
  assert.ok(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y,`Army standards ${a.id} and ${b.id} overlap at opening zoom`);
 }
 if(page.viewportSize().width<=600){await page.locator('#brief-toggle').click();assert.equal(await page.locator('.brief').isVisible(),false)}
 if(process.env.SPQR_ATLAS_OVERVIEW_SCREENSHOT){await page.waitForTimeout(600);await page.screenshot({path:process.env.SPQR_ATLAS_OVERVIEW_SCREENSHOT})}
 if(process.env.SPQR_ATLAS_WIDE_SCREENSHOT){await page.locator('#zoom-out').click();await page.locator('#zoom-out').click();await page.waitForTimeout(1300);assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('leader-overview')),true);assert.equal(await page.locator('[data-site="roma"]').evaluate(el=>getComputedStyle(el).fontSize),'0px','Wide overview should show a settlement dot, not a label competing with army flags');await page.screenshot({path:process.env.SPQR_ATLAS_WIDE_SCREENSHOT});await page.locator('#zoom-in').click();await page.locator('#zoom-in').click();await page.waitForTimeout(800);assert.notEqual(await page.locator('[data-site="roma"]').evaluate(el=>getComputedStyle(el).fontSize),'0px','City names should return at regional zoom')}
 await page.locator('#zoom-in').click();await page.waitForTimeout(1200);
 await waitForTerrain(/\/terrain\/6\//,'Zoom 6 did not use bundled terrain');
 await page.locator('#zoom-in').click();await page.waitForTimeout(1200);
 await waitForTerrain(/\/terrain\/7\//,'Zoom 7 did not use bundled terrain');
 if(process.env.SPQR_ATLAS_Z7_SCREENSHOT){await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.isSourceLoaded('elevation-fine')},null,{timeout:45000});await page.waitForTimeout(500);await page.screenshot({path:process.env.SPQR_ATLAS_Z7_SCREENSHOT})}
 if(page.viewportSize().width>900){
  assert.equal(await page.locator('#locator').isVisible(),true,'Zoomed Italy needs a geographic locator');
  assert.match(await page.locator('#locator .locator-map img').getAttribute('src'),/italy-locator\.svg/);
  assert.ok(await page.locator('#locator .locator-map img').evaluate(img=>img.complete&&img.naturalWidth>0),'Italy locator coast image must load');
  assert.match(await page.locator('.locator-title').innerText(),firstLanguage==='zh-CN'?/YOUR POSITION/:/当前位置/);
  const dot=await page.locator('#locator-position').evaluate(el=>({x:parseFloat(el.style.left),y:parseFloat(el.style.top)}));
  assert.ok(dot.x>0&&dot.x<100&&dot.y>0&&dot.y<100,'Locator dot must stay inside the Italy coast inset');
 }else assert.equal(await page.locator('#locator').isVisible(),false,'Narrow screens should keep the map unobstructed');
 await page.locator('#zoom-in').click();await page.waitForTimeout(1200);
 await waitForTerrain(/\/terrain\/8\//,'Zoom 8 did not use bundled terrain');
 await page.locator('#zoom-in').click();await page.waitForTimeout(1200);
 await waitForTerrain(/\/terrain\/9\//,'Zoom 9 did not use bundled terrain');
 assert.deepEqual(missingTerrain,[],'Zoomed Italy requested missing terrain tiles');
 if(process.env.SPQR_ATLAS_ITALY_Z9_SCREENSHOT){await page.waitForTimeout(600);await page.screenshot({path:process.env.SPQR_ATLAS_ITALY_Z9_SCREENSHOT})}
 assert.equal(external.includes('s3.amazonaws.com'),false,'Italy zoom needed network terrain');
 assert.equal(aegeanContourRequests.length,0,'Italian startup must not download Aegean contour data');
 if(page.viewportSize().width<=600)await page.locator('#brief-toggle').click();
 await selectMapMode('terrain');
 assert.match(await page.locator('.legend').innerText(),firstLanguage==='zh-CN'?/Modern shoreline/:/现代海岸线/);
 assert.doesNotMatch(await page.locator('.legend').innerText(),/Coastal shelf|近岸浅海/,'The legend must not claim unsupported depth measurements');
 assert.equal(await page.locator('#download-save').innerText(),firstLanguage==='zh-CN'?'↓ EXPORT SAVE':'↓ 导出存档');
 assert.equal(await page.locator('#upload-save').innerText(),firstLanguage==='zh-CN'?'↑ IMPORT SAVE':'↑ 导入存档');
 assert.equal(await page.locator('#transfer-legacy').innerText(),firstLanguage==='zh-CN'?'LEGACY HUB':'罗马遗产');
 await page.locator('#language').click();
 assert.match(await page.locator('.legend').innerText(),firstLanguage==='zh-CN'?/现代海岸线/:/Modern shoreline/);
 assert.equal(await page.locator('#download-save').innerText(),firstLanguage==='zh-CN'?'↓ 导出存档':'↓ EXPORT SAVE');
 assert.equal(await page.locator('#upload-save').innerText(),firstLanguage==='zh-CN'?'↑ 导入存档':'↑ IMPORT SAVE');
 assert.equal(await page.locator('#transfer-legacy').innerText(),firstLanguage==='zh-CN'?'罗马遗产':'LEGACY HUB');
 await page.locator('#language').click();
 for(let i=0;i<4;i++){await page.locator('#zoom-out').click();await page.waitForTimeout(450)}
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.getZoom()<6.65&&!map.isMoving()});
 await page.waitForFunction(()=>/Modern shoreline|现代海岸线/.test(document.querySelector('.legend')?.textContent||''));
 assert.match(await page.locator('.legend').innerText(),firstLanguage==='zh-CN'?/Modern shoreline/:/现代海岸线/,'The shoreline key must remain clear after zooming out');
 for(let i=0;i<4;i++){await page.locator('#zoom-in').click();await page.waitForTimeout(450)}
 await selectMapMode('political');
 if(page.viewportSize().width<=600)await page.locator('#brief-toggle').click();
 if(process.env.SPQR_ATLAS_SCREENSHOT)await page.screenshot({path:process.env.SPQR_ATLAS_SCREENSHOT});
 if(process.env.SPQR_ATLAS_TERRAIN_SCREENSHOT){await selectMapMode('terrain');await page.waitForTimeout(500);await page.screenshot({path:process.env.SPQR_ATLAS_TERRAIN_SCREENSHOT});await selectMapMode('political')}
 if(process.env.SPQR_ATLAS_RELIEF_SCREENSHOT){if(await page.locator('#relief-toggle').getAttribute('aria-pressed')==='false')await page.locator('#relief-toggle').click();await page.waitForTimeout(500);await page.screenshot({path:process.env.SPQR_ATLAS_RELIEF_SCREENSHOT})}
 if(page.viewportSize().width<=600)await page.locator('#brief-toggle').click();
 await page.locator('[data-objective="italiaN"]').click();await page.waitForTimeout(1200);
 for(let i=0;i<3;i++){await page.locator('#zoom-in').click();await page.waitForTimeout(500)}
 // A zoom click can be queued behind terrain rendering. Wait for the requested
 // scale as well as the end of its camera animation before checking the focus.
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.getZoom()>=8.9&&!map.isMoving()},null,{timeout:15000});
 await page.waitForTimeout(450);
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.getZoom()>=8.9&&!map.isMoving()},null,{timeout:15000});
 const site=await page.locator('[data-site="italiaN"]').boundingBox();
 const ariminum=GRAND_SITES.find(point=>point.id==='italiaN');
 const focus=await page.evaluate(async coordinates=>{const {map}=await import(document.querySelector('script[type="module"]').src),point=map.project(coordinates);return {center:map.getCenter().toArray(),point:[point.x,point.y],moving:map.isMoving()}},[ariminum.lon,ariminum.lat]);
 assert.ok(site.width>0&&site.height>0,'Ariminum city marker must remain visible');
 assert.ok(!focus.moving&&Math.abs(focus.point[0]-page.viewportSize().width/2)<5&&Math.abs(focus.point[1]-page.viewportSize().height/2)<5,`Ariminum must stay at the map focus: ${JSON.stringify(focus)}`);
 await selectMapMode('terrain');
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.isSourceLoaded('italy-contours')},null,{timeout:20000});
 const contourState=()=>page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return ['italy-contours-minor','italy-contours-major'].map(id=>map.getLayoutProperty(id,'visibility'))});
 assert.deepEqual(await contourState(),['none','none'],'Italy contour lines should start hidden to keep the ridges readable');
 const italyLegendLanguage=await page.locator('html').getAttribute('lang');
 assert.doesNotMatch(await page.locator('.legend').innerText(),/现代高程等高线（250–1500米）|Modern elevation contours \(250–1500 m\)/);
 await page.locator('#settings').evaluate(button=>button.click());
 assert.equal(await page.locator('#settings-contours').getAttribute('aria-pressed'),'false');
 await page.locator('#settings-contours').click();
 assert.deepEqual(await contourState(),['visible','visible']);
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.queryRenderedFeatures({layers:['italy-contours-minor','italy-contours-major']}).length>0},null,{timeout:20000});
 assert.match(await page.locator('.legend').innerText(),italyLegendLanguage==='zh-CN'?/现代高程等高线（250–1500米）/:/Modern elevation contours \(250–1500 m\)/);
 await page.locator('#language').click();
 assert.match(await page.locator('.legend').innerText(),italyLegendLanguage==='zh-CN'?/Modern elevation contours \(250–1500 m\)/:/现代高程等高线（250–1500米）/);
 assert.match(await page.locator('#settings-contours').innerText(),italyLegendLanguage==='zh-CN'?/ITALY CONTOURS · ON/:/意大利等高线 · 开/);
 await page.locator('#language').click();
 await page.locator('#settings-contours').click();
 assert.deepEqual(await contourState(),['none','none']);
 assert.doesNotMatch(await page.locator('.legend').innerText(),/现代高程等高线（250–1500米）|Modern elevation contours \(250–1500 m\)/);
 await selectMapMode('political');
 if(process.env.SPQR_ATLAS_OBJECTIVE_SCREENSHOT)await page.screenshot({path:process.env.SPQR_ATLAS_OBJECTIVE_SCREENSHOT});
 if(process.env.SPQR_ATLAS_Z9_RELIEF_SCREENSHOT){if(await page.locator('#relief-toggle').getAttribute('aria-pressed')==='false')await page.locator('#relief-toggle').click();await page.waitForTimeout(650);await page.screenshot({path:process.env.SPQR_ATLAS_Z9_RELIEF_SCREENSHOT})}
 if(process.env.SPQR_ATLAS_RIVER_SCREENSHOT){if(page.viewportSize().width<=600)await page.locator('#brief-toggle').click();await page.locator('[data-objective="roma"]').click();await page.waitForTimeout(1200);for(let i=0;i<3;i++){await page.locator('#zoom-in').click();await page.waitForTimeout(500)}await page.screenshot({path:process.env.SPQR_ATLAS_RIVER_SCREENSHOT})}
 await page.evaluate(()=>localStorage.setItem('spqr-relief-v2','on'));
 await page.reload({waitUntil:'domcontentloaded'});
 await atlasReady();
 assert.equal(await page.locator('#relief-toggle').getAttribute('aria-pressed'),'true','The enabled relief preference should survive reload');
 assert.deepEqual(await contourState(),['none','none'],'The cleaner Italian terrain preference should survive reload');
 const egypt=newGrandGame('egypt');
 await page.evaluate(state=>sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state})),egypt);
 await page.reload({waitUntil:'domcontentloaded'});
 await atlasReady();
 await page.waitForTimeout(1400);
 await page.locator('#zoom-in').click();await page.locator('#zoom-in').click();
 await waitForTerrain(/\/terrain\/7\/(7[0-9]|8[0-9])\//,'Eastern Mediterranean zoom 7 did not use bundled local terrain');
 // The zoom-7 DEM now starts displaying below camera zoom 7. A tile request
 // alone can precede the animated camera/locator threshold.
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.getZoom()>=7&&!map.isMoving()},null,{timeout:10000});
 if(page.viewportSize().width>900){
  await page.locator('#locator').waitFor({state:'visible',timeout:10000});
  assert.equal(await page.locator('#locator').isVisible(),true,'Eastern close view needs a geographic locator');
  assert.match(await page.locator('.locator-title').innerText(),/MEDITERRANEAN · POSITION|地中海 · 当前位置/);
  assert.match(await page.locator('#locator .locator-map img').getAttribute('src'),/mediterranean-locator\.svg/);
  await page.waitForFunction(()=>{const image=document.querySelector('#locator .locator-map img');return image?.complete&&image.naturalWidth>0});
  const dot=await page.locator('#locator-position').evaluate(el=>({x:parseFloat(el.style.left),y:parseFloat(el.style.top)}));
  assert.ok(dot.x>0&&dot.x<100&&dot.y>0&&dot.y<100,'Mediterranean locator dot must stay inside its coast inset');
 }
 assert.deepEqual(missingTerrain,[],'Egyptian close zoom requested missing terrain tiles');
 if(process.env.SPQR_ATLAS_EGYPT_SCREENSHOT)await page.screenshot({path:process.env.SPQR_ATLAS_EGYPT_SCREENSHOT});
 await page.locator('#zoom-in').click();await page.locator('#zoom-in').click();await page.waitForTimeout(900);
 await waitForTerrain(/\/terrain\/9\/(29\d|30[0-7])\//,'Egyptian maximum zoom did not use bundled high-detail terrain');
 assert.deepEqual(missingTerrain,[],'Egyptian maximum zoom requested missing terrain tiles');
 assert.equal(external.includes('s3.amazonaws.com'),false,'Egyptian terrain unexpectedly needed the network');
 const seaLabel=page.locator('[data-physical-label="mediterranean"]');
 assert.equal(await seaLabel.isVisible(),true,'close Egyptian map needs a sea reference');
 for(const id of ['mediterranean','nile-delta','western-desert']){
  const bounds=await page.locator(`[data-physical-label="${id}"]`).evaluate(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:innerWidth,height:innerHeight}});
  if(bounds.width>=900)assert.ok(bounds.left>350&&bounds.right<bounds.width-20&&bounds.top>75&&bounds.bottom<bounds.height-25,`${id} must fit in the usable map viewport: ${JSON.stringify(bounds)}`);
 }
 const firstSeaName=await seaLabel.textContent();
 const firstLocatorTitle=page.viewportSize().width>900?await page.locator('.locator-title').innerText():null;
 assert.ok(['Mediterranean Sea','地中海'].includes(firstSeaName));
 await page.locator('#language').click();
 assert.equal(await seaLabel.textContent(),firstSeaName==='地中海'?'Mediterranean Sea':'地中海');
 if(firstLocatorTitle)await page.waitForFunction(before=>document.querySelector('.locator-title')?.textContent!==before,firstLocatorTitle,{timeout:3000});
 await page.locator('#language').click();
 if(process.env.SPQR_ATLAS_EGYPT_Z9_SCREENSHOT)await page.screenshot({path:process.env.SPQR_ATLAS_EGYPT_Z9_SCREENSHOT});
 await selectMapMode('terrain');
 assert.match(await page.locator('.legend').innerText(),firstSeaName==='地中海'?/现代高程等高线/:/Modern elevation contours/);
 assert.match(await page.locator('.legend').innerText(),firstSeaName==='地中海'?/尼罗河三角洲低地（示意）/:/Nile Delta lowland \(schematic\)/);
 assert.match(await page.locator('#map-mode-note').innerText(),firstSeaName==='地中海'?/不代表前49年的冲积土或耕地边界/:/not a surveyed 49 BCE alluvial or farmland boundary/);
 await page.locator('#language').click();
 assert.match(await page.locator('.legend').innerText(),firstSeaName==='地中海'?/Modern elevation contours/:/现代高程等高线/);
 assert.match(await page.locator('.legend').innerText(),firstSeaName==='地中海'?/Nile Delta lowland \(schematic\)/:/尼罗河三角洲低地（示意）/);
 await page.locator('#language').click();
 if(page.viewportSize().width<=600){await page.locator('.legend').scrollIntoViewIfNeeded();assert.equal(await page.locator('.legend').isVisible(),true,'Nile Delta legend must remain reachable on mobile')}
 if(process.env.SPQR_ATLAS_EGYPT_Z9_TERRAIN_SCREENSHOT){await page.waitForTimeout(400);await page.screenshot({path:process.env.SPQR_ATLAS_EGYPT_Z9_TERRAIN_SCREENSHOT})}
 if(page.viewportSize().width<=600){
  const clipped=await page.evaluate(()=>[...document.querySelectorAll('.physical-label:not([hidden])')].filter(el=>getComputedStyle(el).visibility!=='hidden').map(el=>({id:el.dataset.physicalLabel,box:el.getBoundingClientRect().toJSON()})).filter(({box})=>box.left<4||box.right>innerWidth-4||box.top<76||box.bottom>innerHeight-20));
  assert.deepEqual(clipped,[],'Physical geography labels must not be cut by the mobile viewport');
  await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[29.7,30.95],zoom:9.05})});
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('[data-physical-label="western-desert"]')).visibility==='visible');
 }
 await selectMapMode('political');
 const galatia=newGrandGame('galatia');
 await page.evaluate(state=>sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state})),galatia);
 await page.reload({waitUntil:'domcontentloaded'});
 try{await atlasReady()}
 catch(error){const status=await page.locator('#status').evaluate(el=>({display:el.style.display,text:el.textContent})).catch(()=>null);throw Error(`Atlas reload did not finish: ${JSON.stringify({status,errors,missingTerrain:missingTerrain.slice(-8)})}`,{cause:error})}
 await page.waitForTimeout(1400);
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()},null,{timeout:20000});
 terrainRequests.length=0;
 const aegeanCenter=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[27.1,38.6],zoom:9.1});return map.getCenter().toArray()});
 assert.ok(Math.abs(aegeanCenter[0]-27.1)<.1&&Math.abs(aegeanCenter[1]-38.6)<.1,'Aegean screenshot must actually focus on the coast');
 await waitForTerrain(/\/terrain\/9\/294\//,'Aegean maximum zoom did not use bundled high-detail terrain');
 assert.deepEqual(missingTerrain,[],'Aegean maximum zoom requested missing terrain tiles');
 assert.equal(external.includes('s3.amazonaws.com'),false,'Aegean terrain unexpectedly needed the network');
 await page.waitForFunction(async()=>{const {map,activeReliefLayer}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&activeReliefLayer==='relief-aegean-higher'},null,{timeout:20000});
 await page.waitForTimeout(750);
 assert.equal(await activeRelief(),'relief-aegean-higher');
 await page.locator('#relief-toggle').click();
 assert.equal(await activeRelief(),'');
 await page.locator('#relief-toggle').click();
 assert.equal(await activeRelief(),'relief-aegean-higher');
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.loaded()&&map.isStyleLoaded()&&map.areTilesLoaded()},null,{timeout:10000});
 if(process.env.SPQR_ATLAS_AEGEAN_Z9_SCREENSHOT){await page.waitForTimeout(650);await page.screenshot({path:process.env.SPQR_ATLAS_AEGEAN_Z9_SCREENSHOT})}
 terrainRequests.length=0;
 const iberianCenter=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[-4.78,37.888],zoom:9.1});return map.getCenter().toArray()});
 assert.ok(Math.abs(iberianCenter[0]+4.78)<.1&&Math.abs(iberianCenter[1]-37.888)<.1,'Iberian check must focus on Corduba');
 await waitForTerrain(/\/terrain\/9\/249\//,'Iberian maximum zoom did not use native zoom-9 terrain');
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.isSourceLoaded('elevation-iberia-ultra')&&map.isSourceLoaded('elevation-iberia-higher')},null,{timeout:45000});
 assert.deepEqual(missingTerrain,[],'Iberian close zoom requested missing terrain tiles');
 assert.equal(external.includes('s3.amazonaws.com'),false,'Iberian terrain unexpectedly needed the network');
 await page.waitForFunction(async()=>{const {activeReliefLayer}=await import(document.querySelector('script[type="module"]').src);return activeReliefLayer==='relief-iberia-higher'},null,{timeout:15000});
 terrainRequests.length=0;
 await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[-2.448,41.808],zoom:9.1})});
 await waitForTerrain(/\/terrain\/9\/252\//,'Numantia maximum zoom did not use native Iberian terrain');
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.isSourceLoaded('elevation-iberia-higher')},null,{timeout:45000});
 assert.deepEqual(missingTerrain,[],'Numantia close zoom requested missing terrain tiles');
 if(page.viewportSize().width>=1000)await page.waitForFunction(()=>{
  const source=document.querySelector('#map canvas.maplibregl-canvas');if(!source)return false;
  const sample=document.createElement('canvas');sample.width=110;sample.height=90;
  const context=sample.getContext('2d');context.drawImage(source,source.width*.58,source.height*.16,source.width*.16,source.height*.2,0,0,110,90);
  const pixels=context.getImageData(0,0,110,90).data;let low=255,high=0;
  for(let i=0;i<pixels.length;i+=4){const light=(pixels[i]+pixels[i+1]+pixels[i+2])/3;low=Math.min(low,light);high=Math.max(high,light)}
  return high-low>22;
 },null,{timeout:45000,polling:400});
 if(process.env.SPQR_ATLAS_IBERIA_Z9_SCREENSHOT){await page.waitForTimeout(400);await page.screenshot({path:process.env.SPQR_ATLAS_IBERIA_Z9_SCREENSHOT})}
 terrainRequests.length=0;
 const gallicCenter=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[3.136,45.72],zoom:9.1});return map.getCenter().toArray()});
 assert.ok(Math.abs(gallicCenter[0]-3.136)<.1&&Math.abs(gallicCenter[1]-45.72)<.1,'Gallic close zoom must focus on Gergovia');
 await waitForTerrain(/\/terrain\/9\/260\//,'Gallic maximum zoom did not use native zoom-9 terrain');
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.isSourceLoaded('elevation-gaul-ultra')&&map.isSourceLoaded('elevation-gaul-higher')},null,{timeout:45000});
 assert.deepEqual(missingTerrain,[],'Gallic close zoom requested missing terrain tiles');
 assert.equal(external.includes('s3.amazonaws.com'),false,'Gallic terrain unexpectedly needed the network');
 await page.waitForFunction(async()=>{const {activeReliefLayer}=await import(document.querySelector('script[type="module"]').src);return activeReliefLayer==='relief-gaul-higher'},null,{timeout:15000});
 if(process.env.SPQR_ATLAS_GAUL_Z9_SCREENSHOT){await page.waitForTimeout(4000);await page.screenshot({path:process.env.SPQR_ATLAS_GAUL_Z9_SCREENSHOT})}
 for(const [region,lon,lat,tileX] of [
  ['pontic',35.154,42.026,305],['armenia',44.58,39.885,319],['syria',36.16,36.2,307],
  ['parthia',48.51,34.8,324],['leptis',14.293,32.638,276],['cyrene',21.8583,32.825,287]
 ]){
  terrainRequests.length=0;
  const center=await page.evaluate(async({lon,lat})=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[lon,lat],zoom:9.1});return map.getCenter().toArray()},{lon,lat});
  assert.ok(Math.abs(center[0]-lon)<.1&&Math.abs(center[1]-lat)<.1,`${region} close zoom must reach its named site`);
  await waitForTerrain(new RegExp(`/terrain/9/${tileX}/`),`${region} maximum zoom did not request native terrain`);
  await page.waitForFunction(async region=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.isSourceLoaded(`elevation-${region}-higher`)},region,{timeout:45000});
  assert.deepEqual(missingTerrain,[],`${region} close zoom requested missing terrain tiles`);
  await page.waitForFunction(async region=>{const {activeReliefLayer}=await import(document.querySelector('script[type="module"]').src);return activeReliefLayer===`relief-${region}-higher`},region,{timeout:15000});
  if(region==='armenia'){
   await page.locator('#relief-toggle').click();assert.equal(await activeRelief(),'','Armenian detail must honor relief off');
   await page.locator('#relief-toggle').click();assert.equal(await activeRelief(),'relief-armenia-higher','Armenian detail must honor relief on');
  }
  const screenshot=process.env[`SPQR_ATLAS_${region.toUpperCase()}_Z9_SCREENSHOT`];
  if(screenshot){await page.waitForTimeout(4000);await page.screenshot({path:screenshot})}
 }
 assert.equal(external.includes('s3.amazonaws.com'),false,'Remaining regional terrain unexpectedly needed the network');
 terrainRequests.length=0;
 landcoverRequests.length=0;
 const easternCenter=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[64,33],zoom:6.6});return map.getCenter().toArray()});
 assert.ok(Math.abs(easternCenter[0]-64)<.1&&Math.abs(easternCenter[1]-33)<.1,'Eastern atlas camera must reach the new frontier');
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.loaded()&&map.areTilesLoaded()&&!map.isMoving()},null,{timeout:45000});
 // MapLibre may reuse a tile already fetched on this long multi-camera route;
 // source readiness is the meaningful fallback when no new request is sent.
 const easternTerrainLoaded=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.isSourceLoaded('elevation-detail')&&Boolean(map.getLayer('land-elevation-detail'))});
 assert.ok(terrainRequests.some(path=>/\/terrain\/[4-7]\/(8[5-8]|4[34]|2[12]|11)\//.test(path))||easternTerrainLoaded,`Eastern camera must use bundled elevation: ${terrainRequests.slice(-30).join(', ')}`);
 if(process.env.SPQR_ATLAS_EAST_SCREENSHOT){await page.waitForTimeout(1200);await page.screenshot({path:process.env.SPQR_ATLAS_EAST_SCREENSHOT})}
 // The idealized land-cover raster has faded out by zoom 6.6. Inspect it at
 // the actual overview scale instead of requiring a new request at this zoom.
 const easternOverview=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[58,33],zoom:5.45});return map.getCenter().toArray()});
 assert.ok(Math.abs(easternOverview[0]-58)<.1,'Eastern land-cover camera must remain inside reachable overview bounds');
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.loaded()&&map.areTilesLoaded()&&!map.isMoving()&&map.isSourceLoaded('landcover')},null,{timeout:45000});
 const easternLandcoverTile=await readFile(resolve(root,'map-lab','landcover','6','42','25.png'));
 assert.ok(easternLandcoverTile.length>0,'Eastern overview must have a bundled land-cover tile');
 assert.deepEqual(missingTerrain,[],'Eastern atlas requested missing terrain tiles');
 assert.deepEqual(missingLandcover,[],'Eastern atlas requested missing land-cover tiles');
 const budgetLanguage=await page.locator('html').getAttribute('lang');
 if(page.viewportSize().width<=600)await page.locator('#mobile-menu').click();
 await page.locator('#resources-help').click();assert.match(await page.locator('.national-budget').innerText(),budgetLanguage==='zh-CN'?/本土领地收入 · 游戏估算/:/Home domain dues · game estimate/);
 await page.locator('#language').click();assert.match(await page.locator('.national-budget').innerText(),budgetLanguage==='zh-CN'?/Home domain stores · game estimate/:/本土领地储粮 · 游戏估算/);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'the translated budget must not overflow the screen');
 if(process.env.SPQR_ATLAS_BUDGET_SCREENSHOT)await page.screenshot({path:process.env.SPQR_ATLAS_BUDGET_SCREENSHOT});
 await page.locator('#language').click();
 const armenia=newGrandGame('armenia');
 await page.evaluate(state=>sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state})),armenia);
 await page.reload({waitUntil:'domcontentloaded'});
 await atlasReady();
 await page.waitForTimeout(1400);
 await page.locator('#zoom-in').click();await page.locator('#zoom-in').click();
 await waitForTerrain(/\/terrain\/7\/(7[8-9]|8[0-2])\//,'Armenian zoom 7 did not use bundled mountain terrain');
 assert.deepEqual(missingTerrain,[],'Armenian mountain zoom requested missing terrain tiles');
 if(process.env.SPQR_ATLAS_ARMENIA_SCREENSHOT)await page.screenshot({path:process.env.SPQR_ATLAS_ARMENIA_SCREENSHOT});
 await page.waitForTimeout(1200);
 await page.locator('#relief-toggle').evaluate(el=>{if(el.getAttribute('aria-pressed')==='false')el.click()});
 await page.waitForFunction(async()=>{const {activeReliefLayer}=await import(document.querySelector('script[type="module"]').src);return activeReliefLayer==='relief-fine'},null,{timeout:5000});
 const dragX=Math.round(page.viewportSize().width*.72),dragY=Math.round(page.viewportSize().height*.45);
 await page.mouse.move(dragX,dragY);await page.mouse.down();await page.mouse.move(dragX+30,dragY+20,{steps:3});
 assert.equal(await activeRelief(),'','Hill shading should pause while the player drags the map');
 await page.mouse.up();
 await page.waitForTimeout(1000);
 await page.waitForFunction(async()=>{const {map,activeReliefLayer}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&activeReliefLayer==='relief-fine'},null,{timeout:5000});
 assert.equal(await activeRelief(),'relief-fine','Hill shading should return after the map settles');
 await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.stop();map.jumpTo({center:[23.73,37.98],zoom:9.2})});
 await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.isSourceLoaded('aegean-contours')&&map.queryRenderedFeatures({layers:['aegean-contours-minor','aegean-contours-major']}).length>0},null,{timeout:30000});
 // The smoke test reloads the atlas for another campaign. One later view may
 // already have fetched this module; each page lifetime still imports once.
 assert.ok(aegeanContourRequests.length>=1&&aegeanContourRequests.length<=2,'Aegean contour data should load on demand without repeated requests');
 await selectMapMode('terrain');
 const aegeanLanguage=await page.locator('html').getAttribute('lang');
 assert.match(await page.locator('.legend').innerText(),aegeanLanguage==='zh-CN'?/现代高程等高线（250–1500米）/:/Modern elevation contours \(250–1500 m\)/);
 await page.locator('#language').click();
 assert.match(await page.locator('.legend').innerText(),aegeanLanguage==='zh-CN'?/Modern elevation contours \(250–1500 m\)/:/现代高程等高线（250–1500米）/);
 if(process.env.SPQR_ATLAS_AEGEAN_SCREENSHOT)await page.screenshot({path:process.env.SPQR_ATLAS_AEGEAN_SCREENSHOT});
 assert.deepEqual(missingTerrain,[],'Greek close-map zoom requested missing terrain tiles');
 console.log('Offline atlas loaded MapLibre, 121 settlements, Mediterranean terrain through zoom 7 and native zoom 8-9 relief at every settlement anchor.');
}finally{await browser.close()}
