import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame,tick,diplomacy,researchInnovation,adoptIdea} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const {width,lang} of [{width:1440,lang:'en'},{width:390,lang:'zh'}]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
  if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.addInitScript(language=>localStorage.setItem('spqr-lang',language),lang);
  const game=newGrandGame('numidia'),idea='numidian-mounted-scouts';
  assert.ok(researchInnovation(game,'numidia','idea',idea).ok);
  for(let i=0;i<4;i++)tick(game);
  assert.ok(adoptIdea(game,'numidia',idea,0).ok);
  for(let i=0;i<2;i++)tick(game);
  game.wars.push(['numidia','mauretania']);
  await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded'});
  await page.locator('#start-overlay').waitFor({state:'visible'});
  await page.locator('#upload-save-file').setInputFiles({name:'mounted.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(game))});
  await page.locator('#start-overlay').waitFor({state:'hidden'});
  await page.locator('[data-army="numidiaarmy"]').first().evaluate(element=>element.click());
  await page.locator('#lab-orders select').selectOption('mauretania');
  await page.locator('#lab-orders button').click();
  const intel=await page.locator('.prebattle-intel').innerText();
  assert.match(intel,lang==='en'?/If troops are present.*35%/:/若有敌军驻守.*35%/);
  await page.locator('#screen-probe').click();
  await page.locator('#save').evaluate(element=>element.click());
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(saved.factions.numidia.food,game.factions.numidia.food-3);
  const report=saved.militaryRecon.find(r=>r.owner==='numidia'&&r.regionId==='mauretania');
  assert.equal(report.source,'probe');
  assert.ok(report.min==null||report.max>report.min);
  const unit=saved.armies.find(a=>a.id==='numidiaarmy');
  const loss=game.armies.find(a=>a.id===unit.id).men-unit.men;
  assert.equal(unit.reconPending.loss,loss);
  assert.ok((await page.locator('#lab-orders').innerText()).includes(lang==='zh'?'己方伤亡 '+loss:loss+' friendly casualties'));
  assert.ok(await page.locator('[data-council-scout]').isDisabled());
  await page.locator('#delay-attack').click();
  await page.locator('#save').evaluate(element=>element.click());
  const advanced=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(advanced.month,saved.month+1);
  assert.ok(!advanced.armies.find(a=>a.id===unit.id).reconPending);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log({width,lang,exposure:35,probe:report.source,foodPaid:3});
  const clash=newGrandGame('numidia');clash.seed=14;
  for(let i=0;i<6;i++)tick(clash);
  assert.ok(diplomacy(clash,'numidia','mauretania','war'));
  await page.locator('#upload-save-file').setInputFiles({name:'road.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(clash))});
  await page.waitForFunction(()=>!document.querySelector('#upload-save-file').value);
  await page.locator('[data-army="numidiaarmy"]').first().evaluate(el=>el.click());
  await page.locator('#lab-orders select').selectOption('mauretania');
  await page.locator('#lab-orders button').click();
  await page.locator('#attack-anyway').click();
  for(let i=0;i<2;i++)await page.locator('#advance').evaluate(el=>el.click());
  await page.locator('.battle-indicator[data-meeting]').first().evaluate(el=>el.click(),null,{timeout:8000});
  assert.match(await page.locator('#command-detail').innerText(),lang==='zh'?/行军遭遇战/:/Meeting engagement/);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log({width,lang,meeting:true});
  await page.close();
 }
}finally{await browser.close()}
