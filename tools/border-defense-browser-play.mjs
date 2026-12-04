// Pay for the border-defense doctrine through the campaign UI in both languages,
// then use the saved armies for matched offensive and defensive engagements.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {upgradeSave,region,resolveBattle} from '../engine.js';
import {activeEffects} from '../development.js';
import {assessment} from '../reconnaissance.js';
import {intelligenceHtml,afterActionHtml} from '../recon-ui.js';

const root=resolve(import.meta.dirname,'..'),out=resolve(root,'outputs','border-defense-review'),base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const [language,width] of [['en',1440],['zh',390]]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
  if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  try{
   await page.goto(new URL('/',base).href,{waitUntil:'domcontentloaded'});
   await page.evaluate(value=>localStorage.setItem('spqr-lang',value),language);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#entry-continue').click();
   await page.locator('#new').click();
   await page.locator('#faction-choice').selectOption('senate');
   await page.locator('#start-campaign').click();
   await page.locator('[data-tab="development"]').click();
   await page.locator('[data-dev-branch="idea"]').click();
   await page.locator('[data-research="frontier-defense"]').click();
   for(let i=0;i<3;i++)await page.locator('#step').click();
   await page.locator('[data-tab="ideas"]').click();
   await page.locator('[data-select-idea="frontier-defense"]').click();
   const card=await page.locator('#tech-frontier-defense').innerText();
   assert.match(card,language==='zh'?/边境预备防御[\s\S]*防御 \+9%[\s\S]*维护费 \/ 月 \+1[\s\S]*进攻 −2%/:/Prepared Border Defense[\s\S]*Defense \+9%[\s\S]*Upkeep \/ month \+1[\s\S]*Attack −2%/);
   await page.locator('#tech-frontier-defense').scrollIntoViewIfNeeded();
   await page.screenshot({path:resolve(out,`card-${language}-${width}${base==='http://spqr.test'?'':'-hosted'}.png`)});
   await page.locator('[data-adopt-idea="frontier-defense"]').first().click();
   for(let i=0;i<2;i++)await page.locator('#step').click();
   assert.match(await page.locator('.dev-category').first().locator('.dev-slot').first().innerText(),language==='zh'?/边境预备防御/:/Prepared Border Defense/);
   await page.locator('#new').click();
   page.once('dialog',dialog=>dialog.accept('1'));
   await page.locator('.setup-saves [data-slot="save"]').click();
   const saved=upgradeSave(await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1'))));
   assert.equal(saved.development.senate.slots.military[0],'frontier-defense');
   assert.equal(activeEffects(saved,'senate').combatDefense,.09);
   const forecast=assessment(saved,saved.armies.find(a=>a.owner==='senate'&&a.men>0).id,'cisalpine');
   assert.equal(forecast.doctrineAttack,-.02);
   assert.match(intelligenceHtml(forecast,region(saved,'cisalpine'),language),language==='zh'?/己方进攻学说[\s\S]*-2% 进攻战力/:/Friendly offensive doctrine[\s\S]*-2% attack power/);
   const control=upgradeSave(structuredClone(saved));control.development.senate.slots.military[0]=null;
   const fight=(source,senateAttacks)=>{
    const state=upgradeSave(structuredClone(source)),senate=state.armies.find(a=>a.owner==='senate'&&a.men>0),caesar=state.armies.find(a=>a.owner==='caesar'&&a.men>0);
    assert.ok(senate&&caesar,'each faction needs a surviving field army for the matched battle');
    const target=region(state,senateAttacks?'cisalpine':'roma');target.owner=senateAttacks?'caesar':'senate';target.fort=0;
    const attacker=senateAttacks?senate:caesar,defender=senateAttacks?caesar:senate;
    attacker.region=senateAttacks?'italiaN':'cisalpine';defender.region=target.id;attacker.men=defender.men=6000;state.seed=731;
    resolveBattle(state,attacker,defender,target);
    return state.battles[0];
   };
   const noDefense=fight(control,false),withDefense=fight(saved,false),noAttack=fight(control,true),withAttack=fight(saved,true);
   assert.ok(Math.abs(withDefense.defender.power/noDefense.defender.power-1.09)<.001);
   assert.ok(Math.abs(withAttack.attacker.power/noAttack.attacker.power-.98)<.001);
   assert.match(afterActionHtml(withDefense,'senate',language),language==='zh'?/己方已采用的国家战法使防御战力 \+9%/:/friendly defensive power by \+9%/);
   assert.match(afterActionHtml(withAttack,'senate',language),language==='zh'?/己方已采用的国家战法使进攻战力 -2%/:/friendly attack power by -2%/);
   assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
   console.log(JSON.stringify({base,language,width,month:saved.month,researchAndAdoptionPaid:true,attackRatio:withAttack.attacker.power/noAttack.attacker.power,defenseRatio:withDefense.defender.power/noDefense.defender.power,errors,missing}));
  }finally{await page.close()}
 }
}finally{await browser.close()}
