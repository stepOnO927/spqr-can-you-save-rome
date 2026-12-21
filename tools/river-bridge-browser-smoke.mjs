import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..'),base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const stall=process.env.SPQR_STALL_RELIEF==='1';
const widths=process.env.SPQR_RIVER_WIDTH?[Number(process.env.SPQR_RIVER_WIDTH)]:[1440,390];
assert.ok(widths.every(width=>Number.isInteger(width)&&width>0));
const scenarios=[
 {name:'melitene',faction:'senate',army:'italy',from:'t094',to:'t099',bridgeSite:'t094',english:'Tigranocerta',chinese:'提格拉诺刻尔塔',riverEn:'Halys twice, Euphrates and Tigris',riverZh:'两渡哈吕斯河、幼发拉底河与底格里斯河',without:9,crossings:4},
 {name:'delta',faction:'senate',army:'italy',from:'egypt',to:'t112',bridgeSite:'egypt',english:'Pelusium',chinese:'佩卢西乌姆',riverEn:'Western and eastern Nile Delta',riverZh:'尼罗河三角洲西部与东部水道',without:3,double:true},
 {name:'jordan',faction:'senate',army:'italy',from:'t116',to:'t112',bridgeSite:'t116',english:'Pelusium',chinese:'佩卢西乌姆',riverEn:'Jordan',riverZh:'约旦河',without:3,withBridge:2},
 {name:'maeander',faction:'senate',army:'italy',from:'anatolia',to:'t089',bridgeSite:'anatolia',english:'Miletus',chinese:'米利都',riverEn:'Maeander',riverZh:'迈安德河',without:2,withBridge:1},
 {name:'caria',faction:'senate',army:'italy',from:'anatolia',to:'t091',bridgeSite:'t091',english:'Halicarnassus',chinese:'哈利卡纳苏斯',riverEn:'Maeander',riverZh:'迈安德河',without:2,withBridge:1},
 {name:'flaminia',faction:'senate',army:'italy',from:'roma',to:'t014',english:'Spoletium',chinese:'斯波莱提乌姆',riverEn:'Tiber at Rome and Ocriculum',riverZh:'罗马与奥克里库卢姆两处台伯河渡口',without:1,existing:true},
 {name:'drin',faction:'senate',army:'italy',from:'t074',to:'epirus',bridgeSite:'t074',english:'Dyrrhachium',chinese:'狄拉希乌姆',riverEn:'Drin',riverZh:'德林河',without:2,withBridge:1},
 {name:'aufidus',faction:'senate',army:'italy',from:'t025',to:'t023',bridgeSite:'t025',english:'Beneventum',chinese:'贝内文图姆',riverEn:'Aufidus',riverZh:'奥菲杜斯河',without:2,withBridge:1},
 {name:'ticino',faction:'senate',army:'italy',from:'t049',to:'t002',bridgeSite:'t049',english:'Mediolanum',chinese:'梅迪奥拉努姆',riverEn:'Po and Ticino',riverZh:'波河与提契诺河',without:3,withBridge:2,double:true},
 {name:'baetis',faction:'senate',army:'spain',from:'hispaniaS',to:'t065',bridgeSite:'hispaniaS',english:'Astigi',chinese:'阿斯提吉',riverEn:'Baetis',riverZh:'贝提斯河',without:2,withBridge:1},
 {name:'guadiana',faction:'senate',army:'spain',from:'t069',to:'t070',bridgeSite:'t069',english:'Olisipo',chinese:'奥利西波',riverEn:'Guadiana and Tagus',riverZh:'瓜迪亚纳河与塔霍河',without:3,withBridge:2,double:true},
 {name:'allier',faction:'caesar',army:'xiii',from:'t033',to:'t036',bridgeSite:'t033',english:'Gergovia',chinese:'热尔戈维亚',riverEn:'Loire and Allier',riverZh:'卢瓦尔河与阿列河',without:3,withBridge:2,double:true},
 {name:'durance',faction:'caesar',army:'xiii',from:'t047',to:'t050',bridgeSite:'t047',english:'Glanum',chinese:'格拉努姆',riverEn:'Durance',riverZh:'迪朗斯河',without:3,withBridge:2},
 {name:'po',faction:'caesar',army:'xiii',from:'t004',to:'t002',bridgeSite:'t002',english:'Mediolanum',chinese:'梅迪奥拉努姆',riverEn:'Po',riverZh:'波河',without:2,withBridge:1},
 {name:'upper-tiber',faction:'senate',army:'italy',from:'t012',to:'t014',bridgeSite:'t012',english:'Spoletium',chinese:'斯波莱提乌姆',riverEn:'Upper Tiber',riverZh:'台伯河上游',without:2,withBridge:1},
 {name:'mesopotamia',faction:'parthia',army:'parthiaarmy',from:'t119',to:'syria',bridgeSite:'t119',english:'Antioch',chinese:'安条克',riverEn:'Tigris and Euphrates',riverZh:'底格里斯河与幼发拉底河',without:5,withBridge:4,double:true},
 {name:'tigris',faction:'parthia',army:'parthiaarmy',from:'parthia',to:'t119',bridgeSite:'t119',english:'Arbela',chinese:'阿尔贝拉',riverEn:'Tigris',riverZh:'底格里斯河',without:2,withBridge:1},
 {name:'sicoris',faction:'caesar',army:'xiii',from:'t060',to:'t052',bridgeSite:'t052',english:'Ilerda',chinese:'伊莱尔达',riverEn:'Sicoris',riverZh:'西科里斯河',without:2,withBridge:1},
 {name:'ebro',faction:'senate',army:'italy',from:'hispaniaN',to:'t055',bridgeSite:'hispaniaN',english:'Saguntum',chinese:'萨贡图姆',riverEn:'Ebro',riverZh:'埃布罗河',without:3,withBridge:2},
 {name:'rhone',faction:'senate',army:'italy',from:'t045',to:'t047',bridgeSite:'t045',english:'Vienna',chinese:'维恩纳',riverEn:'Rhône',riverZh:'罗讷河',without:3,withBridge:2},
 {name:'north-adriatic-delta',faction:'senate',army:'italy',from:'t003',to:'cisalpine',bridgeSite:'t003',english:'Ravenna',chinese:'拉文纳',riverEn:'Po–Adige delta',riverZh:'波河—阿迪杰河三角洲',without:2,withBridge:1}
];
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const width of widths)for(const scenario of scenarios)for(const bridge of (scenario.existing?[0]:(scenario.double||scenario.crossings>1)?[0,1,2]:[0,1])){
  if(stall&&(scenario.name!=='guadiana'||bridge!==1))continue;
  let held=false,release;
  const gate=new Promise(resolve=>{release=resolve});
  if(process.env.SPQR_RIVER_CASE&&!process.env.SPQR_RIVER_CASE.split(',').includes(scenario.name))continue;
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
  if(stall&&base!=='http://spqr.test')await page.route('**/terrain/**',async route=>{
   if(!held){held=true;await gate}
   await route.continue();
  });
  if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   if(stall&&!held&&pathname.includes('/terrain/')){
    held=true;
    await gate;
   }
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  const game=newGrandGame(scenario.faction),unit=game.armies.find(army=>army.id===scenario.army);
  unit.region=scenario.from;
  for(const id of [scenario.from,scenario.to])game.regions.find(site=>site.id===id).owner=scenario.faction;
  if(bridge)game.regions.find(site=>site.id===scenario.bridgeSite).buildings.push('bridge');
  if(bridge===2)game.regions.find(site=>site.id===scenario.to).buildings.push('bridge');
  const started=Date.now();
  await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded',timeout:90000});
  if(process.env.SPQR_PREVIEW_URL)console.log({width,scenario:scenario.name,bridge,domReadyMs:Date.now()-started});
  await page.locator('#start-overlay').waitFor({state:'visible',timeout:90000});
  const fromSlot=stall&&width===390;
  if(fromSlot){
   await page.evaluate(game=>{
    localStorage.setItem('spqr-save-1',JSON.stringify(game));
    document.querySelector('#save-slot').value='1';
    document.querySelector('#load').click();
   },game);
  }else await page.locator('#upload-save-file').setInputFiles({name:`${scenario.name}.json`,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(game))});
  await page.locator('#start-overlay').waitFor({state:'hidden'});
  await page.waitForFunction(title=>document.querySelector('#selection-title')?.textContent===title,fromSlot?'Campaign loaded':'Save imported');
  await page.locator('#map-initializing').waitFor({state:'detached',timeout:90000});
  if(stall){
   assert.ok(held);
   assert.match(await page.locator('#status').innerText(),/issue orders/);
   assert.ok(await page.locator('.grand-site').count());
  }
  await page.evaluate(async()=>{
   const {map}=await import(document.querySelector('script[type="module"]').src);
   if(!map.getSource('marches'))await map.once('load');
  });
  await page.locator(`[data-army="${scenario.army}"]`).first().evaluate(element=>element.click());
  await page.locator('#lab-orders select').selectOption(scenario.to);
  const months=(scenario.double||scenario.crossings>1)?scenario.without-bridge:bridge?scenario.withBridge:scenario.without;
  const routeText=await page.locator('.route-breakdown').innerText();
  assert.ok(routeText.includes(`${scenario.english} · ${months} ${months===1?'month':'months'}`),`${scenario.name} bridge=${bridge}: ${routeText}`);
  assert.ok(routeText.includes(`River crossing (${scenario.riverEn}): ${scenario.existing?'two existing road bridges, no crossing delay':(scenario.double||scenario.crossings>1)?'crossing delay '+((scenario.crossings||2)-bridge):bridge?'bridged, no crossing delay':'a bridge at either end can remove up to 1 month of delay'}`),routeText);
  if(scenario.crossings===4)assert.match(routeText,/At least 2 months remain/);
  await page.locator('#language').click();
  if(scenario.crossings===4)assert.match(await page.locator('.route-breakdown').innerText(),/仍需 2 个月渡河/);
  assert.ok((await page.locator('.route-breakdown').innerText()).includes(`${scenario.chinese} · ${months}月`));
  assert.ok((await page.locator('.route-breakdown').innerText()).includes(`河道渡口（${scenario.riverZh}）：${scenario.existing?'古道已有两座桥梁，不额外延误':(scenario.double||scenario.crossings>1)?'渡河延误 '+((scenario.crossings||2)-bridge)+' 个月':bridge?'已有桥梁，渡河不再延误':'两端建桥可减少最多1个月延误'}`));
  const lines=async source=>{
   return page.evaluate(async({source,army})=>{
    const {map}=await import(document.querySelector('script[type="module"]').src);
    const layer=map.getSource(source);
    if(!layer)return false;
    const data=await layer.getData();
    const legs=data.features.filter(f=>source==='preview'||f.properties.army===army);
    return legs.map(f=>f.geometry.coordinates);
   },{source,army:scenario.army});
  };
  const planned=await lines('preview');
  assert.ok(planned.length,'expected a visible route preview');
  if(scenario.name==='durance')assert.ok(planned[0].length>2);
  await page.locator('#lab-orders button').click();
  assert.deepEqual(await lines('marches'),planned,'ordered leg must follow the preview');
  assert.ok((await page.locator('#command-detail').innerText()).includes(scenario.chinese));
  if(stall){
   assert.equal(await page.locator('#map-initializing').count(),0);
   const savedMove=await page.evaluate(army=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')).armies.find(a=>a.id===army).move,scenario.army);
   assert.ok(savedMove,'order saved before terrain resumes');
   release();
   await page.waitForFunction(async()=>{
    const {map}=await import(document.querySelector('script[type="module"]').src);
    return map.loaded();
   },null,{timeout:60000});
   assert.deepEqual(await lines('marches'),planned);
   const ids=await page.locator('.grand-site').evaluateAll(nodes=>nodes.map(n=>n.dataset.site));
   assert.ok(ids.length&&ids.length===new Set(ids).size);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#map-initializing').waitFor({state:'detached',timeout:60000});
   assert.deepEqual(await lines('marches'),planned,'reloaded march should follow the imported campaign order');
  }
  if(scenario.name==='ebro'&&!bridge){
   if(width<700)await page.locator('#mobile-menu').click();
   await page.locator('#development').click();
   await page.locator('[data-dev-branch="material"]').click();
   await page.locator('[data-tech-node="bridge-engineering"]').click();
   assert.match(await page.locator('[data-tech-node="bridge-engineering"]').innerText(),/河畔或相连的地图渡口/);
   await page.locator('#language').click();
   await page.locator('[data-tech-node="bridge-engineering"]').click();
   assert.match(await page.locator('[data-tech-node="bridge-engineering"]').innerText(),/riverside or beside a mapped crossing/);
  }
  if(scenario.name==='allier'&&width===1440&&bridge===0){
   await page.locator('#map-mode').selectOption('terrain');
   await page.evaluate(async()=>{
    const {map}=await import(document.querySelector('script[type="module"]').src);
    map.stop().jumpTo({center:[3.45,46.55],zoom:8.45});
   });
   await page.waitForFunction(async()=>{
    const {map}=await import(document.querySelector('script[type="module"]').src);
    return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&map.queryRenderedFeatures({layers:['waterways-major']}).some(f=>f.properties.name==='Allier');
   },null,{timeout:60000});
   const label=page.locator('.physical-label[data-physical-label="allier"]');
   assert.equal(await label.innerText(),'埃拉维尔河（阿列河）');
   assert.ok(await label.isVisible());
   await page.locator('#language').click();
   assert.equal(await label.innerText(),'Elaver (Allier)');
   const curtain=page.locator('#map-charting');
   if(await curtain.isVisible())assert.match(await curtain.textContent(),/CHARTING/);
   await curtain.waitFor({state:'hidden'});
   await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('#map')).opacity)>.99);
   assert.ok(await page.evaluate(async()=>{
    const {map}=await import(document.querySelector('script[type="module"]').src);
    const rivers=new Set(map.queryRenderedFeatures({layers:['waterways-major']}).map(feature=>feature.properties.name));
    return rivers.has('Loire')&&rivers.has('Allier')&&map.queryRenderedFeatures({layers:['march-lines']}).length>0;
   }),'both rivers and the ordered leg must render together');
   assert.equal(await page.locator('[data-physical-label="loire"]').innerText(),'Liger (Loire)');
   if(process.env.SPQR_ALLIER_SCREENSHOT)await page.screenshot({path:process.env.SPQR_ALLIER_SCREENSHOT});
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(missing,[]);
  console.log(JSON.stringify({width,crossing:scenario.name,bridge,months,bilingual:true,pageErrors:errors.length,missing:missing.length}));
  await page.close();
 }
}finally{await browser.close()}
