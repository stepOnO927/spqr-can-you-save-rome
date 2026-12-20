// A real-interface Senate route: scout, fight, then test a second front's
// probe, delay and stale report without reading hidden strength to make orders.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[],decisions=[];
page.setDefaultTimeout(30000);
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
const continueWar=async()=>{
 const decline=page.locator('#settlement-decline');
 if(await decline.isVisible()){
  const date=await page.locator('#turn-date').innerText();
  await decline.click();
  await decline.waitFor({state:'hidden'});
  decisions.push({date,action:'decline-settlement'});
 }
 if(await page.locator('#victory-continue').isVisible())await page.locator('#victory-continue').click();
};
const advance=async()=>{
 await continueWar();
 const before=await page.locator('#turn-date').innerText();
 await page.locator('#advance').click();
 await page.waitForFunction(previous=>document.querySelector('#turn-date')?.innerText!==previous,before);
 await continueWar();
};
const order=async(army,target)=>{
 await page.locator(`[data-army="${army}"]`).first().evaluate(element=>element.click());
 const choice=page.locator('#lab-orders select');
 assert.equal(await choice.locator(`option[value="${target}"]`).count(),1,`${army} must be able to approach ${target}`);
 await choice.selectOption(target);
 await page.locator('#lab-orders button').click();
 assert.equal(await page.locator('.prebattle-screen').count(),1,`${target} must still be enemy-held`);
 return page.locator('.prebattle-intel').innerText();
};
try{
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded'});
 await page.locator('#start-overlay').waitFor({state:'visible'});
 await page.locator('#roman-faction').selectOption('senate');
 await page.locator('#difficulty').selectOption('standard');
 await page.locator('#start-guide').evaluate(element=>{element.checked=false;element.dispatchEvent(new Event('change',{bubbles:true}))});
 await page.locator('#start-free').click();
 await page.locator('.grand-site').first().waitFor({state:'attached'});
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 await page.locator('#brief-toggle').click();
 const first=await order('italy','cisalpine');
 assert.match(first,/Friendly strength[\s\S]*5,200/);
 assert.match(first,/Enemy estimate[\s\S]*Unknown/);
 decisions.push({front:'Italy',month:1,action:'scout',prebattle:first.slice(0,220)});
 await page.locator('#screen-scouts').click();
 await advance();
 await page.locator('[data-army="italy"]').first().evaluate(element=>element.click());
 assert.match(await page.locator('.recon-actions').innerText(),/Observed 1\/49 BCE/);
 assert.match(await page.locator('.recon-actions').innerText(),/Arrived 2\/49 BCE/);
 const reported=await order('italy','cisalpine');
 assert.match(reported,/Positions \/ misinformation/);
 decisions.push({front:'Italy',month:2,action:'attack after scout',prebattle:reported.slice(0,260)});
 await page.locator('#attack-anyway').click();
 await advance();
 const battle=page.locator('#recent-battle');
 assert.equal(await battle.count(),1,'a real engagement should be reported');
 if(!await battle.isVisible())await page.locator('#brief-toggle').click();
 await battle.click();
 const review=await page.locator('.after-action').innerText();
 assert.match(review,/Known before battle/);
 assert.match(review,/Observed during battle/);
 assert.match(review,/Friendly casualties/);
 assert.match(review,/The attack was ordered with incomplete intelligence/);
 await page.locator('#language').click();
 assert.match(await page.locator('.after-action').innerText(),/本次选择在情报不足时进攻/);
 await page.locator('#language').click();
 decisions.push({front:'Italy',month:3,action:'review battle',review:review.slice(0,400)});
 if(await page.locator('#brief-toggle').isVisible())await page.locator('#brief-toggle').click();
 const second=await order('spain','t060');
 assert.match(second,/PRE-BATTLE INTELLIGENCE/);
 await page.locator('#screen-probe').click();
 decisions.push({front:'Iberia',month:3,action:'probe'});
 await advance();
 const afterProbe=await order('spain','t060');
 assert.match(afterProbe,/Military probe/);
 await page.locator('#screen-scouts').click();
 decisions.push({front:'Iberia',month:4,action:'scout'});
 await advance();
 const afterScout=await order('spain','t060');
 assert.match(afterScout,/Latest report observed/);
 await page.locator('#screen-delay').click();
 decisions.push({front:'Iberia',month:5,action:'delay'});
 for(let i=0;i<7;i++)await advance();
 await page.locator('#save').click();
 const snapshot=await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('spqr-save-1'));return {year:s.year,month:s.month,reports:s.militaryRecon.filter(r=>r.owner==='senate').map(r=>({regionId:r.regionId,source:r.source,observationYear:r.observationYear,observationMonth:r.observationMonth,min:r.min,max:r.max})),battles:s.battles.filter(b=>[b.attacker.owner,b.defender.owner].includes('senate')).map(b=>({region:b.region,attacker:b.attacker.owner,defender:b.defender.owner,meeting:b.meeting,attackerWins:b.attackerWins,lossA:b.lossA,lossD:b.lossD,defenderOrderedWithIntel:!!b.defenderPreBattleIntel}))}});
 await page.locator('#load').click();
 await page.locator('#language').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
 await page.locator('[data-army="spain"]').first().evaluate(element=>element.click());
 const stale=await page.locator('.recon-actions').innerText();
 assert.match(stale,/军事侦察.*恩波里埃/);
 assert.match(stale,/已过时/);
 await page.locator('#language').click();
 const staleAssessment=await order('spain','t060');
 assert.match(staleAssessment,/Outdated/);
 assert.match(staleAssessment,/Risk: High uncertainty/);
 await page.locator('#screen-cancel').click();
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.locator('#language').click();
 assert.match(await page.locator('.recon-actions').innerText(),/已过时/);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 const extended=[];
 if(process.env.SPQR_RECON_MONTHS){
  const extra=Math.max(0,Number(process.env.SPQR_RECON_MONTHS)-12);
  await page.setViewportSize({width:1440,height:900});
  await page.locator('#language').click();
  for(let i=0;i<extra;i++){
   if(i%6===0&&await page.locator('[data-army="spain"]').count()){
    await page.locator('[data-army="spain"]').first().evaluate(element=>element.click());
    const summary=await page.locator('.recon-actions').innerText();
    const canApproach=await page.locator('#lab-orders select option[value="t060"]').count()===1;
    if(canApproach){
     const review=await order('spain','t060');
     const selectedSummary=await page.locator('.recon-actions').innerText();
     assert.match(selectedSummary,/MILITARY RECON · NEARBY LAND TARGET: Emporiae/,'recon actions must follow the selected offensive target');
     if(/Confidence (?:Unverified|Outdated|Rumor)/.test(selectedSummary))assert.match(review,/Risk: High uncertainty/,'a weak report must not lower the pre-battle uncertainty warning');
     if(selectedSummary.includes('No formation found'))assert.match(review,/Last reported presence\n(?:Unknown|[^\n]*BCE)/,'a failed scout observation must not become an undated enemy sighting');
     const scouts=page.locator('#screen-scouts');
     if(await scouts.isEnabled()){await scouts.click();extended.push({month:12+i,action:'scout',summary:selectedSummary.slice(0,240),review:review.slice(0,360)})}
     else{await page.locator('#screen-cancel').click();extended.push({month:12+i,action:'no resources',summary:selectedSummary.slice(0,240)})}
    }else extended.push({month:12+i,action:'front changed',summary:summary.slice(0,240)});
   }
   await advance();
   if(i%12===11){await page.locator('#save').click();await page.locator('#load').click()}
  }
  await page.locator('#save').click();
 }
 let offensive=null;
 if(process.env.SPQR_RECON_RESOLVE_FRONT==='1'){
  const before=await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('spqr-save-1'));return {owner:s.regions.find(r=>r.id==='t060')?.owner,battles:s.battles.filter(b=>b.region==='t060').length}});
  const intelligence=await order('spain','t060');
  assert.match(intelligence,/PRE-BATTLE INTELLIGENCE/);
  await page.locator('#attack-anyway').click();
  for(let i=0;i<6;i++)await advance();
  await page.locator('#save').click();
  const after=await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('spqr-save-1')),a=s.armies.find(army=>army.id==='spain');return {year:s.year,month:s.month,owner:s.regions.find(r=>r.id==='t060')?.owner,battles:s.battles.filter(b=>b.region==='t060').map(b=>({attacker:b.attacker.owner,defender:b.defender.owner,attackerWins:b.attackerWins,lossA:b.lossA,lossD:b.lossD})),army:a&&{region:a.region,men:a.men,move:a.move}}});
  assert.ok(after.owner!==before.owner||after.battles.length>before.battles,'the legal offensive must resolve control or a real battle within six months');
  await page.locator('#load').click();
  assert.deepEqual(await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('spqr-save-1'));return {owner:s.regions.find(r=>r.id==='t060')?.owner,battles:s.battles.filter(b=>b.region==='t060').length}}),{owner:after.owner,battles:after.battles.length});
  offensive={before,intelligence:intelligence.slice(0,520),after};
 }
 const extendedSnapshot=process.env.SPQR_RECON_MONTHS?await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('spqr-save-1'));return {year:s.year,month:s.month,player:s.player,terminalResult:s.terminalResult,civilWarOutcome:s.civilWarOutcome,reports:s.militaryRecon.filter(r=>r.owner==='senate'&&r.regionId==='t060').map(r=>({source:r.source,observationYear:r.observationYear,observationMonth:r.observationMonth,arrivalYear:r.arrivalYear,arrivalMonth:r.arrivalMonth,min:r.min,max:r.max})),spanishArmy:s.armies.find(a=>a.id==='spain')&&{region:s.armies.find(a=>a.id==='spain').region,men:s.armies.find(a=>a.id==='spain').men},front:s.regions.find(r=>r.id==='t060')?.owner}}):null;
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({base,decisions,snapshot,extended,extendedSnapshot,offensive,languages:['en','zh'],mobile:true,errors,missing},null,2));
}finally{await browser.close()}
