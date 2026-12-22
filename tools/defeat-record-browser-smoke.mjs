// Verify the post-campaign explanation against a positive battle record.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';
import {endCampaign} from '../achievement-system.js';
import {militaryResult} from '../campaign-outcome.js';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs/defeat-record');
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.setDefaultNavigationTimeout(90000);
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
try{
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const url=new URL(route.request().url()),path=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname,file=resolve(root,'.'+path);
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded'});
 await page.locator('#start-overlay').waitFor({state:'visible'});
 const state=newGrandGame('caesar');
 state.battles=Array.from({length:18},(_,i)=>({region:'roma',attacker:{owner:'caesar'},defender:{owner:'senate'},attackerWins:i<17,lossA:120+i,lossD:80+i}));
 const armory=process.env.SPQR_ARMORY==='1';
 if(armory){
  state.regions.find(r=>r.id==='cisalpine').owner='senate';
  state.regions.find(r=>r.owner==='caesar').buildings.push('armory');
  state.armies=state.armies.filter(a=>a.owner!=='caesar');
  Object.assign(state.factions.caesar,{treasury:21,food:6,manpower:3000});
  assert.equal(militaryResult(state,'senate'),null);
  state.factions.caesar.treasury--;
 }else{
 const remaining=new Set(['t034','t035','t036','t037','t038','t039']);
 for(const region of state.regions)if(region.owner==='caesar'&&!remaining.has(region.id))region.owner='senate';
 for(const army of state.armies)if(army.owner==='caesar'){army.men=army.id==='xiii'?3130:0;army.region='t034'}
 state.year=-43;state.month=5;
 state.factions.caesar.food=-31;state.factions.caesar.treasury=-100;
 }
 state.campaignOutcome=militaryResult(state,'senate');
 assert.equal(state.campaignOutcome?.basis,armory?'field-collapse':'territorial-rout');
 assert.equal(endCampaign(state,'defeat').ok,true);
 await page.locator('#upload-save-file').setInputFiles({name:'caesar-defeat-record.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(state))});
 await page.locator('.ending-achievements').waitFor({state:'visible'});
 const english=await page.locator('.campaign-ending').innerText();
 if(armory)assert.match(english,/short of 1 treasury/);
 assert.match(english,/Won \/ lost: 17 \/ 1/);
 assert.match(english,/You won 17 battles and lost 1/);
 assert.doesNotMatch(english,/rival held its decisive objective and won battles/);
 await page.screenshot({path:resolve(output,'english.png')});
 await page.locator('#ending-language').click();
 const chinese=await page.locator('.campaign-ending').innerText();
 if(armory)assert.match(chinese,/尚缺1金/);
 assert.match(chinese,/你赢得了 17 场战斗，输掉 1 场/);
 assert.doesNotMatch(chinese,/对方控制决定性目标并赢得战斗/);
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert.ok(await page.locator('.ending-summary').evaluate(el=>el.scrollHeight<=el.clientHeight+1),'the entire campaign summary must be readable without an inner scrollbar');
 await page.screenshot({path:resolve(output,'chinese-mobile.png')});
 await page.locator('#ending-download').scrollIntoViewIfNeeded();
 assert.ok(await page.locator('#ending-download').isVisible(),'the final save must remain reachable by scrolling the ending');
 await page.screenshot({path:resolve(output,'chinese-mobile-bottom.png')});
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({armory,english:true,chinese:true,mobile:true,errors,missing}));
}finally{await browser.close()}
