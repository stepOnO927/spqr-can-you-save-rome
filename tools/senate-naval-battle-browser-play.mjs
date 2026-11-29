// A Senate opening with an extra Caesarian war reserve is imported through
// the player's JSON control. Every fleet command and turn uses the actual UI.
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const output=resolve(root,'outputs/senate-naval-battle-browser');
await mkdir(output,{recursive:true});
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.setDefaultTimeout(30000);
const errors=[],missing=[],timeline=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
const fleet='senate-adriatic';
const order=async(kind,target)=>{
 await page.locator('#naval').click();
 await page.locator(`[data-order-kind="${fleet}"]`).selectOption(kind);
 const choices=page.locator(`[data-order-target="${fleet}"]`);
 assert.ok(await choices.locator(`option[value="${target}"]`).count(),`${kind} must offer ${target}`);
 await choices.selectOption(target);
 await page.locator(`[data-order="${fleet}"]`).click();
 assert.equal(await page.locator('#naval-feedback').innerText(),'');
};
const snapshot=async()=>page.evaluate(()=>{
 const s=JSON.parse(localStorage.getItem('spqr-save-1'));
 const f=s.naval.fleets.find(item=>item.id==='senate-adriatic');
 const battle=s.naval.reports.find(item=>item.kind==='battle'&&item.participants?.includes('senate-adriatic'));
 return {date:`${s.month}/${Math.abs(s.year)} BCE`,port:f?.port,zone:f?.zone,hull:f?.hull,supply:f?.supply,order:f?.order?.kind||null,battle:battle?{id:battle.id,zone:battle.zone,winner:battle.winner,ownLoss:battle.losses?.['senate-adriatic']}:null};
});
try{
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep)){await route.abort();return}
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded'});
 await page.locator('#start-overlay').waitFor({state:'visible'});
 const state=newGrandGame('senate');state.seed=14;state.difficulty='standard';state.factions.caesar.treasury=250;
 await page.locator('#upload-save-file').setInputFiles({name:'senate-seed-14.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(state))});
 await page.locator('#start-overlay').waitFor({state:'hidden'});
 assert.equal(await page.locator('#turn-date').innerText().then(text=>text.includes('49')),true);
 await order('intercept','adriatic');
 timeline.push({turn:0,event:'intercept ordered'});
 let battleSeen=false,returnOrdered=false,returned=false;
 for(let turn=1;turn<=60;turn++){
  if(await page.locator('#victory-continue').isVisible())await page.locator('#victory-continue').click();
  const before=await page.locator('#turn-date').innerText();
  await page.locator('#advance').click();
  await page.waitForFunction(value=>document.querySelector('#turn-date')?.innerText!==value,before,{timeout:30000});
  if(await page.locator('#victory-continue').isVisible())await page.locator('#victory-continue').click();
  await page.locator('#save').click();
  const audit=await snapshot();
  if(audit.battle&&!battleSeen){
   battleSeen=true;
   await page.locator('#naval').click();
   await page.locator('[data-naval-tab="reports"]').click();
   const report=await page.locator('.naval-content').innerText();
   assert.match(report,/NAVAL BATTLE|COORDINATED NAVAL BATTLE/);
   assert.match(report,/Friendly sailor casualties/);
   await page.screenshot({path:resolve(output,'naval-battle-en.png')});
   await page.locator('#language').click();
   assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
   assert.match(await page.locator('.naval-content').innerText(),/海战|协同海战/);
   await page.screenshot({path:resolve(output,'naval-battle-zh.png')});
   await page.setViewportSize({width:390,height:844});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'the mobile battle report must fit the screen width');
   await page.screenshot({path:resolve(output,'naval-battle-zh-mobile.png')});
   await page.setViewportSize({width:1440,height:900});
   await page.locator('#language').click();
   timeline.push({turn,event:'battle report',...audit});
  }
  if(battleSeen&&!returnOrdered&&audit.hull>0){
   await order('return','italiaS');
   returnOrdered=true;timeline.push({turn,event:'return ordered'});
  }
  if(returnOrdered&&audit.port==='italiaS'){
   returned=true;timeline.push({turn,event:'docked',...audit});break;
  }
  if(turn%12===0)timeline.push({turn,event:'annual snapshot',...audit});
 }
 assert.ok(battleSeen&&returnOrdered&&returned,'intercept, actual battle, report, retreat and docking must complete');
 await page.locator('#load').click();
 const restored=await snapshot();
 assert.equal(restored.port,'italiaS');
 assert.equal(restored.battle.id,timeline.find(item=>item.event==='battle report').battle.id);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({timeline,restored,errors,missing},null,2));
}finally{await browser.close()}
