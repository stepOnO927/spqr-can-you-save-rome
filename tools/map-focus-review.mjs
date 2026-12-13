import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile,mkdir,access} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import land from '../mediterranean-land.js';
import {physicalLabels} from '../map-lab/physical-labels.js';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const inside=(ring,lon,lat)=>{let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>lat)!==(b[1]>lat)&&lon<(b[0]-a[0])*(lat-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit};
const landRings=land.features.flatMap(feature=>feature.geometry.type==='Polygon'?[feature.geometry.coordinates[0]]:feature.geometry.coordinates.map(polygon=>polygon[0]));
const mountainLabels=physicalLabels.filter(label=>label.kind==='mountain');
assert.ok(mountainLabels.every(label=>landRings.some(ring=>inside(ring,...label.point))),'mountain anchors must remain on the modern land mask');
const output=resolve(root,'outputs','cartography-review');
await mkdir(output,{recursive:true});
const customCenter=process.env.SPQR_MAP_CENTER?.split(',').map(Number);
if(customCenter&&(customCenter.length!==2||!customCenter.every(Number.isFinite)))throw new Error('SPQR_MAP_CENTER must be longitude,latitude');
const preferredLanguage=process.env.SPQR_MAP_LANG||'en';
if(!['en','zh'].includes(preferredLanguage))throw new Error('SPQR_MAP_LANG must be en or zh');
const hostedBase=process.env.SPQR_MAP_HOSTED_URL;
const shadeDelay=Number(process.env.SPQR_MAP_DELAY_SHADE_MS||0);
if(!Number.isFinite(shadeDelay)||shadeDelay<0||shadeDelay>10000)throw new Error('SPQR_MAP_DELAY_SHADE_MS must be 0–10000');
const width=Number(process.env.SPQR_MAP_WIDTH)||1440,height=Number(process.env.SPQR_MAP_HEIGHT)||(width<=700?844:900),close=process.env.SPQR_MAP_FOCUS_CLOSE==='1',auraTrial=process.env.SPQR_MAP_AURA_TRIAL,shadeTrial=process.env.SPQR_MAP_SHADE_TRIAL,reliefTrial=process.env.SPQR_MAP_RELIEF_TRIAL==='1',suffix=(hostedBase?'-hosted':'')+(close?'-local':'')+(customCenter?'-custom':'')+(preferredLanguage==='zh'?'-zh':'')+(width<=700?`-${width}`:height<=720?`-${width}x${height}`:'')+(auraTrial?`-aura-${auraTrial}`:'')+(shadeTrial?`-shade-${shadeTrial}`:'')+(reliefTrial?'-relief':'');
if(auraTrial!==undefined&&(!Number.isFinite(Number(auraTrial))||Number(auraTrial)<0||Number(auraTrial)>1))throw new Error('SPQR_MAP_AURA_TRIAL must be between 0 and 1');
if(shadeTrial!==undefined&&(!Number.isFinite(Number(shadeTrial))||Number(shadeTrial)<0||Number(shadeTrial)>1))throw new Error('SPQR_MAP_SHADE_TRIAL must be between 0 and 1');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width,height}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 if(reliefTrial)await page.addInitScript(()=>localStorage.setItem('spqr-relief-v2','on'));
 if(!hostedBase)await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.protocol==='blob:')return route.continue();
  if(url.hostname!=='spqr.test')return route.abort();
  const pathname=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname;
  let file=pathname==='/map-lab/physical-style.js'&&process.env.SPQR_MAP_STYLE_OVERRIDE?resolve(root,process.env.SPQR_MAP_STYLE_OVERRIDE):resolve(root,'.'+pathname);
  // Compare local DEM replacements at the identical camera without changing shipped tiles.
  if(pathname.startsWith('/map-lab/terrain/')&&process.env.SPQR_MAP_TERRAIN_OVERRIDE_DIR){
   const relative=pathname.slice('/map-lab/terrain/'.length);
   const candidate=resolve(root,process.env.SPQR_MAP_TERRAIN_OVERRIDE_DIR,relative);
   if(candidate.startsWith(root+sep))try{await access(candidate);file=candidate}catch{}
  }
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'}[extname(file)]||'application/octet-stream';
  try{if(shadeDelay&&pathname.startsWith('/map-lab/shaded-relief/'))await new Promise(resolve=>setTimeout(resolve,shadeDelay));await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto(hostedBase?new URL('/map-lab/',hostedBase).href:'http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-free').click();
 if(preferredLanguage==='zh')await page.locator('#language').click();
 if(width>600&&width<=1350&&height<=720){
  const brief=page.locator('.brief'),toggle=page.locator('#brief-toggle');
  assert.equal(await brief.isVisible(),true,'the campaign briefing remains available at entry');
  await page.locator('#development').click();
  assert.equal(await brief.isVisible(),false,'opening Development exposes more of the map');
  assert.equal(await toggle.getAttribute('aria-expanded'),'false');
  await page.screenshot({path:resolve(output,`atlas-development${suffix}.png`)});
  await toggle.click();
  assert.equal(await brief.isVisible(),true,'the player can reopen the briefing');
  await page.locator('[data-dev-page="ideas"]').click();
  assert.equal(await brief.isVisible(),true,'changing Development tabs respects the manual choice');
  await page.locator('#language').click();
  assert.match(await toggle.getAttribute('aria-label'),/Collapse campaign briefing/);
 }
 await page.evaluate(async()=>{window.__spqrReviewMap=(await import(document.querySelector('script[type="module"]').src)).map});
 const ready=()=>page.waitForFunction(()=>{const map=window.__spqrReviewMap;return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},null,{timeout:30000});
 const trialZoom=Number(process.env.SPQR_MAP_FOCUS_ZOOM)||(close?9.05:5.7);
 await page.evaluate(async({close,trialZoom,customCenter})=>{const {map}=await import(document.querySelector('script[type="module"]').src);if(trialZoom>map.getMaxZoom())map.setMaxZoom(trialZoom);map.jumpTo({center:customCenter||(close?[12.6,44.1]:[13.8,42.3]),zoom:trialZoom})},{close,trialZoom,customCenter});
 if(shadeDelay)await page.locator('#map-charting').waitFor({state:'visible',timeout:10000});
 await page.waitForTimeout(2700);
 if(shadeDelay>=7000)assert.equal(await page.locator('#map-charting').isVisible(),true,'the curtain must remain while the overview shade is delayed');
 await ready();await page.waitForTimeout(750);await ready();
 if(!hostedBase){
  const atlasPaint=await page.evaluate(()=>({reference:window.__spqrReviewMap.getPaintProperty('control','fill-opacity'),political:window.__spqrReviewMap.getPaintProperty('grand-political-aura','circle-opacity')}));
  assert.equal(atlasPaint.reference,0,'grand campaign must not show obsolete static ownership colors');
  assert.ok(atlasPaint.political,'political map must show dynamic control colors');
 }
 if(auraTrial!==undefined||shadeTrial!==undefined){
  await page.evaluate(async({auraTrial,shadeTrial})=>{const {map}=await import(document.querySelector('script[type="module"]').src);if(auraTrial!==undefined)map.setPaintProperty('grand-political-aura','circle-opacity',Number(auraTrial));if(shadeTrial!==undefined)for(const layer of map.getStyle().layers.filter(layer=>layer.id.startsWith('overview-shade-')))map.setPaintProperty(layer.id,'raster-opacity',Number(shadeTrial))},{auraTrial,shadeTrial});
  await page.waitForTimeout(350);
 }
 if(close&&!customCenter){
  const ariminum=page.locator('.grand-site[data-site="italiaN"]');
  await ariminum.waitFor({state:'visible',timeout:5000});
  const cityAndFlag=()=>page.evaluate(()=>{const city=document.querySelector('.grand-site[data-site="italiaN"]'),flag=document.querySelector('.army[data-army="italy"]'),a=city.getBoundingClientRect(),b=flag.getBoundingClientRect();return {size:parseFloat(getComputedStyle(city).fontSize),named:city.textContent.trim().length>2,overlap:a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom}});
  const checkCityFlag=async label=>{const result=await cityAndFlag();assert.ok(result.size>=9&&result.named&&!result.overlap,`${label}: ${JSON.stringify(result)}`)};
  await checkCityFlag('Ariminum should stay named beside the field standard without covering it');
  assert.match(await ariminum.getAttribute('aria-label'),/Ariminum|阿里米努姆/);
  await ariminum.focus();
  assert.match(await ariminum.getAttribute('aria-label'),/Ariminum|阿里米努姆/,'keyboard focus should retain the city name');
  await ariminum.blur();
  await page.locator('#language').click();
  assert.match(await ariminum.getAttribute('aria-label'),preferredLanguage==='en'?/阿里米努姆/:/Ariminum/);
  await checkCityFlag('the close-map city and standard should stay separate after a language switch');
  await page.locator('#language').click();
  if(width<=600&&await page.locator('.brief').evaluate(element=>element.classList.contains('collapsed')))await page.locator('#brief-toggle').click();
  await page.locator('#map-mode').selectOption('terrain');
  assert.match(await page.locator('.legend').innerText(),preferredLanguage==='en'?/Modern elevation bands/:/现代高程色带/);
  await page.locator('#language').click();
  assert.match(await page.locator('.legend').innerText(),preferredLanguage==='en'?/现代高程色带/:/Modern elevation bands/);
  await page.locator('#language').click();
  if(width>600)for(const mode of ['political','military']){
   await page.locator('#map-mode').selectOption(mode);await ready();
   assert.equal(await page.locator('.army').first().isVisible(),true,`${mode} keeps army standards visible`);
   await page.screenshot({path:resolve(output,`atlas-${mode}${suffix}.png`)});
  }
  await page.locator('#map-mode').selectOption('terrain');
 }
 if(close&&customCenter){
  if(width<=600&&await page.locator('.brief').evaluate(element=>element.classList.contains('collapsed')))await page.locator('#brief-toggle').click();
  await page.locator('#map-mode').selectOption('terrain');
  if(process.env.SPQR_MAP_EXPECT_BANDS==='1'){
   assert.match(await page.locator('.legend').innerText(),preferredLanguage==='en'?/Modern elevation bands/:/现代高程色带/);
   await page.locator('#language').click();assert.match(await page.locator('.legend').innerText(),preferredLanguage==='en'?/现代高程色带/:/Modern elevation bands/);
   await page.locator('#language').click();
  }
 }
 if(shadeDelay){
  await ready();
  const chartingVisible=await page.locator('#map-charting').isVisible();
  const sources=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return Object.fromEntries(Object.keys(map.getStyle().sources).filter(id=>id.startsWith('overview-shade-')).map(id=>[id,map.isSourceLoaded(id)]))});
  assert.equal(chartingVisible,false,'the loading curtain must finish before the screenshot');
  assert.ok(Object.values(sources).every(Boolean),'overview relief images must finish before the curtain clears');
 }
 await page.screenshot({path:resolve(output,`atlas-focus-before${suffix}.png`)});
 await page.locator('#atlas-focus').click();
 assert.equal(await page.locator('#locator').isVisible(),false);
 assert.equal(await page.locator('.army').first().isVisible(),false);
 if(!customCenter)assert.equal(await page.locator(`.grand-site[data-site="${close?'italiaN':'roma'}"]`).isVisible(),true);
 assert.equal(await page.locator('#atlas-caption').isVisible(),true);
 const caption=await page.locator('#atlas-caption').boundingBox(),controls=await page.locator('.map-controls').boundingBox();
 assert.ok(caption.x+caption.width+5<=controls.x,`Focus caption overlaps map controls: ${JSON.stringify({caption,controls})}`);
 await ready();await page.waitForTimeout(750);
 const coveredMapLabels=await page.evaluate(()=>{
  const overlays=[document.querySelector('.map-controls'),document.querySelector('#atlas-caption')].filter(el=>el&&getComputedStyle(el).display!=='none').map(el=>el.getBoundingClientRect());
  return [...document.querySelectorAll('.physical-label,.leader-map-label')].filter(el=>getComputedStyle(el).display!=='none'&&getComputedStyle(el).visibility==='visible'&&!el.hidden).filter(el=>{const a=el.getBoundingClientRect();return overlays.some(b=>a.left<b.right+3&&a.right+3>b.left&&a.top<b.bottom+3&&a.bottom+3>b.top)}).map(el=>el.dataset.physicalLabel||el.dataset.faction);
 });
 assert.deepEqual(coveredMapLabels,[],'visible map labels must clear the controls and caption');
 if(customCenter&&trialZoom<=4.8){
  const labels=await page.evaluate(()=>{
   const visible=el=>{const style=getComputedStyle(el),box=el.getBoundingClientRect();return style.display!=='none'&&style.visibility==='visible'&&box.width>0&&box.height>0};
   const candidates=[...document.querySelectorAll('.grand-site.major,.leader-map-label')].filter(visible).map(el=>({name:el.dataset.site||el.dataset.faction,kind:el.classList.contains('grand-site')?'site':'leader',box:el.getBoundingClientRect().toJSON()}));
   const overlaps=[];for(let i=0;i<candidates.length;i++)for(let j=i+1;j<candidates.length;j++){const a=candidates[i],b=candidates[j];if(a.box.left<b.box.right&&a.box.right>b.box.left&&a.box.top<b.box.bottom&&a.box.bottom>b.box.top)overlaps.push([a.name,b.name])}
   return {candidates:candidates.map(({name,kind,box})=>({name,kind,x:Math.round(box.x),y:Math.round(box.y),w:Math.round(box.width),h:Math.round(box.height)})),overlaps};
  });
  assert.deepEqual(labels.overlaps,[],`overview faction standards and major city names must not overlap: ${JSON.stringify(labels.overlaps)}`);
  if(process.env.SPQR_MAP_LABEL_DIAGNOSTIC==='1')console.log(JSON.stringify({labelDiagnostic:labels}));
 }
 if(width<=700&&trialZoom<=4.8){
  const leaders=await page.evaluate(()=>{
   const view=document.querySelector('#map').getBoundingClientRect();
   return [...document.querySelectorAll('.leader-map-label')].filter(el=>getComputedStyle(el).display!=='none'&&getComputedStyle(el).visibility==='visible').map(el=>{const box=el.getBoundingClientRect();return {faction:el.dataset.faction,left:box.left-view.left,right:view.right-box.right,top:box.top-view.top,bottom:view.bottom-box.bottom}});
  });
  assert.ok(leaders.length>0,'the mobile atlas retains visible faction standards');
  assert.ok(leaders.every(label=>Math.min(label.left,label.right,label.top,label.bottom)>=4),`mobile faction standards must not be clipped: ${JSON.stringify(leaders)}`);
 }
 if(customCenter&&trialZoom<=4.8&&width>=1000){
  const visibleLabels=await page.locator('.physical-label:not([hidden])').allTextContents();
  assert.ok(visibleLabels.some(label=>preferredLanguage==='en'?/MARE INTERNVM.*Mediterranean Sea/i.test(label):/地中海/.test(label)),`the whole-basin atlas needs a recognizable Mediterranean label: ${visibleLabels}`);
  assert.ok(visibleLabels.some(label=>preferredLanguage==='en'?/PONTVS EVXINVS.*Black Sea/i.test(label):/黑海/.test(label)),`the Black Sea should stay identifiable: ${visibleLabels}`);
  const newLandLabels=await page.evaluate(()=>['iberian-peninsula','sahara'].map(id=>{
   const el=document.querySelector(`[data-physical-label="${id}"]`),box=el?.getBoundingClientRect();
   const neighbors=[...document.querySelectorAll('.leader-map-label,.grand-site.major')].filter(other=>getComputedStyle(other).display!=='none'&&getComputedStyle(other).visibility==='visible'&&!other.hidden);
   return {id,text:el?.textContent,visible:!!el&&!el.hidden&&box.width>0&&box.height>0,overlaps:box?neighbors.filter(other=>{const peer=other.getBoundingClientRect();return box.left<peer.right&&peer.left<box.right&&box.top<peer.bottom&&peer.top<box.bottom}).map(other=>other.dataset.faction||other.dataset.site):[]};
  }));
  assert.ok(newLandLabels.every(label=>label.visible&&label.overlaps.length===0),`overview land labels must remain readable: ${JSON.stringify(newLandLabels)}`);
  assert.deepEqual(newLandLabels.map(label=>label.text),preferredLanguage==='en'?['Iberian Peninsula','Sahara']:['伊比利亚半岛','撒哈拉沙漠']);
  const seaAnchors=await page.evaluate(async()=>{
   const {map}=await import(document.querySelector('script[type="module"]').src);
   return [['mediterranean-overview',[17.5,34.3]],['black-sea',[33,43.1]]].map(([id,position])=>({id,land:map.queryRenderedFeatures(map.project(position),{layers:['land-base']}).length}));
  });
  assert.ok(seaAnchors.every(anchor=>anchor.land===0),`the two overview water labels must stay over the GSHHG sea mask: ${JSON.stringify(seaAnchors)}`);
  const egypt=await page.evaluate(()=>{const a=document.querySelector('.leader-map-label[data-faction="egypt"]')?.getBoundingClientRect(),b=document.querySelector('.grand-site[data-site="egypt"]')?.getBoundingClientRect();return a&&b?{leader:{x:a.x,y:a.y,right:a.right,bottom:a.bottom},site:{x:b.x,y:b.y,right:b.right,bottom:b.bottom},overlap:a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom}:null});
  assert.ok(egypt&&!egypt.overlap,`Alexandria must not overlap the Egypt banner: ${JSON.stringify(egypt)}`);
  assert.equal(await page.locator('.leader-map-label[data-faction="egypt"]').getAttribute('data-anchor'),'t111','Egypt overview banner should use its held inland Memphis site');
  if(Math.abs(customCenter[0]-16)<.01&&Math.abs(customCenter[1]-37)<.01){
   const mountains=await page.evaluate(()=>[...document.querySelectorAll('.physical-label-mountain:not([hidden])')].map(element=>{
    const box=element.getBoundingClientRect(),visible=!element.hidden&&getComputedStyle(element).visibility==='visible';
    const peers=[...document.querySelectorAll('.physical-label,.leader-map-label,.grand-site.major')].filter(other=>other!==element&&!other.hidden&&getComputedStyle(other).visibility==='visible');
    return {id:element.dataset.physicalLabel,text:element.textContent,visible,overlaps:visible?peers.filter(other=>{const peer=other.getBoundingClientRect();return box.left<peer.right&&peer.left<box.right&&box.top<peer.bottom&&peer.top<box.bottom}).map(other=>other.dataset.physicalLabel||other.dataset.faction||other.dataset.site):[]};
   }));
   assert.deepEqual(mountains.map(({id,text})=>[id,text]),preferredLanguage==='en'?[['pyrenees','Pyrenees'],['atlas-mountains','Atlas Mountains'],['balkan-mountains','Balkan Mountains'],['taurus-mountains','Taurus Mountains'],['alps','A L P E S']]:[['pyrenees','比利牛斯山脉'],['atlas-mountains','阿特拉斯山脉'],['balkan-mountains','巴尔干山脉'],['taurus-mountains','托罗斯山脉'],['alps','阿尔卑斯山']]);
   assert.ok(mountains.every(label=>label.visible&&label.overlaps.length===0),`overview mountain labels must remain visible without collisions: ${JSON.stringify(mountains)}`);
  }
 }
 if(customCenter&&Math.abs(customCenter[0]-33)<.01&&Math.abs(customCenter[1]-43.1)<.01&&trialZoom>=5.25&&trialZoom<7.4){
  assert.equal((await page.locator('[data-physical-label="black-sea"]').innerText()).trim(),preferredLanguage==='en'?'Black Sea':'黑海');
 }
 await page.screenshot({path:resolve(output,`atlas-focus-after${suffix}.png`)});
 await page.keyboard.press('Escape');
 assert.equal(await page.locator('body.atlas-focus').count(),0);
 assert.equal(await page.locator('.army').first().isVisible(),true);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({width,before:`outputs/cartography-review/atlas-focus-before${suffix}.png`,after:`outputs/cartography-review/atlas-focus-after${suffix}.png`,errors}));
}finally{await browser.close()}
