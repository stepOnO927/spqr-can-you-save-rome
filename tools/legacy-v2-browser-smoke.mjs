import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';

const root=resolve(import.meta.dirname,'..');
const old=JSON.parse(await readFile(resolve(root,'test/fixtures/legacy-v2-caesar.json'),'utf8'));
assert.equal(old.version,2);
assert.equal(old.regions.length,20);
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const outcomes=[];
const runIds=[];
try{
 for(const [lang,convert] of [['zh',false],['en',true]]){
  const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});
  const errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
  await page.route('http://spqr.test/**',async route=>{
   const path=new URL(route.request().url()).pathname;
   const file=resolve(root,'.'+(path.endsWith('/')?path+'index.html':path));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
  if(lang==='zh')await page.locator('#entry-lang').click();
  await page.locator('#entry-file').setInputFiles({name:'legacy-v2-caesar.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(old))});
  await page.locator('.migration-dialog').waitFor();
  const notice=await page.locator('.migration-dialog').innerText();
  assert.match(notice,lang==='zh'?/当前战役的22个旧版大战区[\s\S]*121个领土/:/this campaign's 22 legacy theaters[\s\S]*121 territories/);
  if(convert){
   await page.locator('#migrate-now').click();
   await page.locator('#open-atlas').click();
   await page.waitForURL('**/map-lab/');
   const loaded=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')));
   assert.equal(loaded.grandMap,true);
   assert.equal(loaded.regions.length,121);
   assert.ok(loaded.armies.length>=old.armies.length);
   for(const army of old.armies)assert.ok(loaded.armies.some(a=>a.id===army.id),`converted save lost ${army.id}`);
   assert.equal(loaded.player,'caesar');
   assert.equal(loaded.factions.caesar.treasury,old.factions.caesar.treasury);
   assert.equal(loaded.relations['caesar:numidia'],old.relations.numidia);
   runIds.push(loaded.legacyRunId);
   for(let i=0;i<3;i++)await page.locator('#advance').click();
   const advanced=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')));
   assert.equal(advanced.month,4);
   outcomes.push({lang,route:'grand map',regions:loaded.regions.length,armies:loaded.armies.length,advancedTo:advanced.month});
  }else{
   await page.locator('#keep-legacy').click();
   await page.locator('#step').click();
   await page.locator('#new').click();
   const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#export-file').click()]);
   const exported=JSON.parse(await readFile(await download.path(),'utf8'));
   assert.equal(exported.format,'spqr-campaign-v2');
   assert.equal(exported.campaign.regions.length,22);
   assert.equal(exported.campaign.month,2);
   await page.locator('#close-setup').click();
   await page.locator('#open-atlas').click();
   await page.waitForURL('**/map-lab/');
   const kept=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')));
   assert.equal(kept.grandMap,undefined);
   assert.equal(kept.regions.length,22);
   assert.ok(kept.armies.length>=old.armies.length);
   for(const army of old.armies)assert.ok(kept.armies.some(a=>a.id===army.id),`legacy save lost ${army.id}`);
   assert.equal(kept.month,2);
   assert.equal(exported.campaign.legacyRunId,kept.legacyRunId);
   runIds.push(kept.legacyRunId);
   outcomes.push({lang,route:'legacy map',regions:kept.regions.length,armies:kept.armies.length,advancedTo:kept.month});
  }
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  await page.close();
 }
 assert.ok(runIds[0]);assert.equal(runIds[0],runIds[1],'reimport must preserve the campaign identity');
 console.log(JSON.stringify(outcomes));
}finally{await browser.close()}
