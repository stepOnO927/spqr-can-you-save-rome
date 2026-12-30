// Check the separately deployed branch against actual hosted static assets.
import {chromium} from 'playwright';
import {newGrandGame} from '../engine.js';
import {resolveBattle} from '../naval.js';

const base=process.env.SPQR_PREVIEW_URL||'http://localhost:5173';
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[],missing=[],failed=[],pending=new Set();
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
page.on('request',request=>pending.add(request.url()));
page.on('requestfinished',request=>pending.delete(request.url()));
page.on('requestfailed',request=>{pending.delete(request.url());failed.push(`${request.failure()?.errorText||'failed'} ${request.url()}`)});
try{
 const response=await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:60000});
 if(response.status()!==200)throw Error(`Atlas returned ${response.status()}`);
 if((await page.title()).includes('Login – Vercel'))throw Error('Preview requires Vercel login; public browser test cannot continue');
 console.log('Hosted atlas document loaded');
 await page.locator('#start-free').click();
 await page.locator('.maplibregl-canvas').waitFor({timeout:30000});
 await page.evaluate(async()=>{window.__spqrSmokeMap=(await import(document.querySelector('script[type="module"]').src)).map});
 try{await page.waitForFunction(()=>window.__spqrSmokeMap.isStyleLoaded()&&window.__spqrSmokeMap.areTilesLoaded(),null,{timeout:60000})}
 catch(error){
  const mapState=await page.evaluate(()=>{const map=window.__spqrSmokeMap,caches=map.style?.sourceCaches||map.style?._sourceCaches||{};return {styleLoaded:map?.isStyleLoaded(),tilesLoaded:map?.areTilesLoaded(),unloadedSources:Object.entries(caches).filter(([,cache])=>!cache.loaded()).map(([id])=>id),sourceCount:Object.keys(map?.getStyle()?.sources||{}).length}});
  console.error(JSON.stringify({mapState,pendingCount:pending.size,pending:[...pending].slice(0,15),failed:failed.slice(0,15),errors,missing},null,2));
  throw error;
 }
 console.log('Hosted atlas sources loaded');
 const local=await page.evaluate(()=>{const map=window.__spqrSmokeMap;return {zoom:map.getZoom(),hasSea:!!map.getLayer('sea-final'),hasDetailedTerrain:!!map.getLayer('land-elevation-higher'),hasNaval:!!document.querySelector('#naval'),hasPaperGrain:map.hasImage('land-grain')||map.hasImage('sea-grain')}});
 if(!local.hasSea||!local.hasDetailedTerrain||!local.hasNaval||local.hasPaperGrain)throw Error(`Deployed branch is missing expected features or still drawing decorative grain: ${JSON.stringify(local)}`);
 const catalog=await page.evaluate(async()=>{const {IDEAS,MATERIALS,BUILDINGS}=await import('../development.js');const idea=IDEAS.find(item=>item.id==='maritime-cultural-exchange'),dam=MATERIALS.find(item=>item.id==='dam-engineering'),building=BUILDINGS.find(item=>item.id==='dam'),road=MATERIALS.find(item=>item.id==='roadmaking'),patronage=IDEAS.find(item=>item.id==='philosophical-patronage');return {english:idea?.context?.[0],chinese:idea?.context?.[1],damSource:dam?.source?.title,damEnglish:dam?.context?.[0],damChinese:dam?.context?.[1],buildingEnglish:building?.context?.[0],buildingChinese:building?.context?.[1],roadSource:road?.source?.url,patronageSource:patronage?.source?.url,reservoir:MATERIALS.find(item=>item.id==='reservoir-design')?.source?.title}});
 if(!catalog.english?.includes('Delos, Rhodes and Alexandria')||!catalog.chinese?.includes('提洛、罗得与亚历山大里亚')||!catalog.damSource?.includes('Floods in Greece')||!catalog.damEnglish?.includes('construction date is disputed')||!catalog.damEnglish?.includes('researchers disagree')||!catalog.damChinese?.includes('建造年代有争议')||!catalog.damChinese?.includes('不同解释')||!catalog.buildingEnglish?.includes('3 food to the monthly national budget')||!catalog.buildingEnglish?.includes('date and original purpose remain debated')||!catalog.buildingChinese?.includes('每月为国家粮食收支增加3')||!catalog.buildingChinese?.includes('年代与原用途仍有争议')||!catalog.roadSource?.includes('parcoarcheologicoappiaantica.it/il-parco/storia/lappia-ieri/regina-viarum')||!catalog.patronageSource?.includes('attalus.org/cicero/atticus4.html')||!catalog.reservoir?.includes('Aptera Cisterns'))throw Error(`Hosted development catalog is stale: ${JSON.stringify(catalog)}`);
 const citations=await page.evaluate(async()=>{const {MATERIALS}=await import('../development.js');const item=id=>MATERIALS.find(card=>card.id===id);return {mine:item('metal-extraction')?.source?.url,quarry:item('quarrying')?.source?.url,barracks:item('barracks-design')?.source?.url,barracksEn:item('barracks-design')?.context?.[0],barracksZh:item('barracks-design')?.context?.[1]}});
 if(citations.mine!=='https://oxrep.site.ox.ac.uk/mines-database'||citations.quarry!=='https://oxrep.site.ox.ac.uk/stone-quarries-database'||citations.barracks!=='https://www.spain.info/en/places-of-interest/siege-numancia-archaeological-education-centre/'||!citations.barracksEn?.includes('not an excavated Republican barrack')||!citations.barracksZh?.includes('并非发掘出土的共和国兵营'))throw Error(`Hosted historical citations are stale: ${JSON.stringify(citations)}`);
 await page.locator('#map-mode').selectOption('terrain');
 await page.evaluate(()=>void window.__spqrSmokeMap.jumpTo({center:[12.6,44.1],zoom:9.05}));
 await page.locator('#map-charting').waitFor({state:'hidden',timeout:30000});
 const terrain=await (await page.waitForFunction(()=>{const map=window.__spqrSmokeMap;const result={zoom:map.getZoom(),center:map.getCenter().toArray(),detailLoaded:map.isSourceLoaded('elevation-higher'),seaLoaded:map.isSourceLoaded('ocean')};return map.areTilesLoaded()&&result.detailLoaded&&result.seaLoaded&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99?result:false},null,{timeout:30000})).jsonValue();
 if(!terrain.detailLoaded||!terrain.seaLoaded)throw Error(`Hosted atlas tiles did not settle: ${JSON.stringify({terrain,missing:missing.slice(0,20),errors})}`);
 console.log('Hosted Italian terrain loaded');
 await page.evaluate(()=>void window.__spqrSmokeMap.jumpTo({center:[10.7,44.8],zoom:9.05}));
 await page.locator('#map-charting').waitFor({state:'hidden',timeout:30000});
 const poDrainage=await (await page.waitForFunction(()=>{const map=window.__spqrSmokeMap;return map.areTilesLoaded()&&map.isSourceLoaded('po-roman-drainage')?{visible:map.getLayoutProperty('po-roman-drainage-line','visibility'),rendered:map.queryRenderedFeatures({layers:['po-roman-drainage-line']}).length}:false},null,{timeout:30000})).jsonValue();
 if(poDrainage.visible!=='visible'||poDrainage.rendered<1)throw Error(`Hosted Roman-period Po layer did not render: ${JSON.stringify(poDrainage)}`);
 console.log('Hosted Roman-period Po layer rendered');
 if(await page.locator('html').getAttribute('lang')!=='zh-CN')await page.locator('#language').click();
 if(await page.locator('html').getAttribute('lang')!=='zh-CN')throw Error('Chinese language switch failed');
 await page.locator('#language').click();
 if(await page.locator('html').getAttribute('lang')!=='en')throw Error('English language switch failed');
 const idleCampaign=newGrandGame('senate'),idleSquadron=idleCampaign.naval.fleets.find(f=>f.id==='senate-adriatic');
 idleSquadron.port=null;idleSquadron.order=null;
 await page.locator('#upload-save-file').setInputFiles({name:'idle-fleet-hosted.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(idleCampaign))});
 await page.locator('#naval').click();
 if(!(await page.locator('.naval-content').innerText()).includes('Idle offshore fleets consume supplies each month'))throw Error('Hosted English offshore fleet warning is missing');
 await page.locator('#language').click();
 if(!(await page.locator('.naval-content').innerText()).includes('舰队在海上待命，补给会逐月消耗'))throw Error('Hosted Chinese offshore fleet warning is missing');
 const depletedCampaign=newGrandGame('senate'),depletedSquadron=depletedCampaign.naval.fleets.find(f=>f.id==='senate-adriatic');
 depletedSquadron.port=null;depletedSquadron.supply=0;depletedSquadron.order={kind:'intercept',target:'adriatic',path:[]};
 await page.locator('#upload-save-file').setInputFiles({name:'depleted-fleet-hosted.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(depletedCampaign))});
 await page.locator('#naval').click();
 if(!(await page.locator('.naval-content').innerText()).includes('海上舰队补给低于25%'))throw Error('Hosted Chinese depleted fleet warning is missing');
 await page.locator('#language').click();
 if(!(await page.locator('.naval-content').innerText()).includes('Offshore fleet supplies are below 25%'))throw Error('Hosted English depleted fleet warning is missing');
 const battleCampaign=newGrandGame('senate'),own=battleCampaign.naval.fleets.find(f=>f.id==='senate-adriatic'),enemy=battleCampaign.naval.fleets.find(f=>f.id==='caesar-adriatic');
 own.port=null;own.supply=0;own.morale=10;enemy.port=null;enemy.zone=own.zone;
 resolveBattle(battleCampaign,own,enemy,own.zone,()=>{});
 await page.locator('#upload-save-file').setInputFiles({name:'battle-report-hosted.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(battleCampaign))});
 await page.locator('#naval').click();await page.locator('[data-naval-tab="reports"]').click();
 if(!(await page.locator('.naval-content').innerText()).includes('Friendly condition before battle: Supply 0% · Morale 10'))throw Error('Hosted English battle-readiness report is missing');
 await page.locator('#language').click();
 if(!(await page.locator('.naval-content').innerText()).includes('战前己方状态: 补给 0% · 士气 10'))throw Error('Hosted Chinese battle-readiness report is missing');
 if(errors.length||missing.length)throw Error(`Hosted atlas errors: ${JSON.stringify({errors,missing})}`);
 console.log(JSON.stringify({base,local,catalogChecked:true,idleFleetWarningChecked:true,depletedFleetWarningChecked:true,battleReadinessChecked:true,terrain,poDrainage,errors,missing},null,2));
}finally{await browser.close()}
