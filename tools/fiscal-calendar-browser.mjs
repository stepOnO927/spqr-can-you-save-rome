import {checkpoint} from './ancona.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {newGrandGame,tick,upgradeSave} from '../engine.js';

const scenarios={
 '--sale':{seed:2433814801,months:26,start:-2,cash:[20,17,14,10,-2],reload:0},
 '--docking':{seed:3865470566,months:20,start:36,cash:[27,18,51,42,41],reload:0},
 '--policy':{seed:402,months:5,start:87,cash:[59,10,36,25,14],reload:0},
 '--return':{seed:12345,months:48,start:31,cash:[24,18,12,6,1],reload:1}
};
const mode=Object.keys(scenarios).find(key=>process.argv.includes(key));
const replay=scenarios[mode];
const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const browser=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"],executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 for(const language of (replay?['en']:['en','zh'])){
  let state=newGrandGame(replay?'parthia':'caesar');
  if(replay){
   if(mode==='--return')state=upgradeSave(checkpoint('narbo'));
   else{
    state.seed=replay.seed;
    for(let i=1;i<=replay.months;i++){
     tick(state);
     if(i%6===0)state=upgradeSave(JSON.parse(JSON.stringify(state)));
    }
   }
   assert.equal(state.factions.caesar.treasury,replay.start);
  }else{state.year=-1;state.month=12}

  const context=await browser.newContext({viewport:{width:1440,height:900}}),errors=[];
  if(!process.env.SPQR_PREVIEW_URL)await context.route('**/*',async route=>{
   const url=new URL(route.request().url());if(url.protocol==='blob:')return route.continue();if(url.hostname!=='spqr.test')return route.abort();
   const filename=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname,file=resolve(root,'.'+filename);
   if(!file.startsWith(root+sep))return route.abort();
   const type={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:type,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
  await page.goto(new URL('map-lab/',process.env.SPQR_PREVIEW_URL||'http://spqr.test/').href,{waitUntil:'domcontentloaded',timeout:90000});
  await page.locator('#upload-save-file').setInputFiles({name:'fiscal.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(state))});
  if(language==='zh')await page.locator('#language').click();
  const el=selector=>page.locator(selector);
  if(replay){
   const cash=[];
   for(let i=0;i<5;i++){
    const date=await el('#turn-date').innerText();
    await el('#advance').click();
    await page.waitForFunction(old=>document.querySelector('#turn-date')?.innerText!==old,date);
    await el('#save').click();
    const run=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
    const fleet=run.naval.fleets.find(v=>v.id==='caesar-adriatic');
    cash.push(run.factions.caesar.treasury);
    if(mode==='--sale'){
     assert.deepEqual(run.factions.caesar.lastDebtSale,{year:-47,month:4});
     const buyer=run.development.mauretania;
     assert.equal(run.factions.mauretania.treasury,25+3*i);
     assert.equal(buyer.knownMaterial.includes('shipyard-craft'),i>=2);
     const pending=buyer.trade.filter(t=>t.seller==='caesar'&&t.id==='shipyard-craft');
     assert.deepEqual(pending.map(t=>t.remaining),i<2?[2-i]:[]);
    }else if(mode==='--docking'){
     const legion=run.armies.find(a=>a.id==='xiii');
     assert.equal(legion.region,'roma');
     assert.equal(legion.men,3810);
     assert.notEqual(legion.reconPending?.kind,'reinforce');
     if(i===0){
      assert.equal(fleet.order?.kind,'return');
      assert.equal(fleet.order.path.length,0);
      assert.equal(fleet.port,null);
     }else{
      assert.equal(fleet.port,'t003');
      assert.ok(fleet.reserve);
     }
    }else if(mode==='--policy'){
     const d=run.development.caesar;
     assert.ok(d.knownIdeas.includes('public-works'));
     assert.notEqual(d.adoption?.ideaId,'public-works');
     assert.ok(!d.slots.economy.includes('public-works'));
     if(i===0)assert.ok(run.armies.some(a=>a.owner==='caesar'&&a.reconPending?.kind==='reinforce'));
    }else if(i<4){
     assert.equal(fleet.order?.kind,'return');
     assert.equal(fleet.order.path.length,3-i);
    }else{
     assert.equal(fleet.port,'narbo');
     assert.ok(fleet.reserve);
    }
    if(i===replay.reload){await el('#load').click();await el('#language').click()}
   }
   assert.deepEqual(cash,replay.cash);
   assert.deepEqual(errors,[]);
   await context.close();
   console.log(mode,'bilingual five-month replay passed',cash);
   continue;
  }
  const budget=async()=>{if(!await el('#war-contribution').isVisible())await el('#resources-help').click()};
  const check=async months=>{
   await budget();
   for(const id of ['#war-contribution','#emergency-provisions']){
    assert.ok(await el(id).isDisabled());
    assert.ok((await el(id).locator('..').innerText()).includes(language==='zh'?'还需等待'+months+'个月':'Available again in '+months+' months'));
   }
  };
  await budget();
  await el('#emergency-provisions').click();
  await el('#war-contribution').click();
  await check(12);
  await el('#save').click();
  await el('#load').click();
  await check(12);
  await el('#advance').click();
  await el('#save').click();
  const next=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.deepEqual([next.year,next.month],[1,1]);
  await el('#load').click();
  await check(11);
  assert.deepEqual(errors,[]);
  await context.close();
 }
 if(!replay)console.log('Both wartime levies survive the 1 BCE to 1 CE transition in English and Chinese.');
}finally{await browser.close()}
