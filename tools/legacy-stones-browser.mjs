import {newGrandGame} from '../engine.js';
import {startConstruction,advanceDevelopment} from '../development.js';
import {endCampaign} from '../achievement-system.js';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {normalizeProfile,PROFILE_KEY,exportProfile,importProfile,recordCampaign} from '../legacy/legacy-core.js';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','legacy-stones');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith(process.env.SPQR_PREVIEW_URL||'http://spqr.test/'))missing.push(response.url())});
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 const p=normalizeProfile({buildings:['museum'],purchases:['archive-capacity']});
 const s=newGrandGame('senate');
 s.development.senate.knownMaterial.push('stone-inscription');
 s.development.senate.materials.stone=10;
 assert.ok(startConstruction(s,'senate','roma','monument','LVCIVS · FACIVNDVM · COERAVIT').ok);
 for(let i=0;i<4;i++)advanceDevelopment(s);
 endCampaign(s,'retired');recordCampaign(p,s);
 const other=newGrandGame('egypt');
 other.battles=Array.from({length:80},()=>({region:'roma',year:-49,month:1,attacker:{owner:'egypt',commander:['Cleopatra','克娄巴特拉']},defender:{owner:'senate'},lossA:300,attackerWins:true}));
 endCampaign(other,'retired');
 for(let i=0;i<100;i++){other.legacyRunId='archive-'+i;recordCampaign(p,other)}
 const backup=Buffer.from(JSON.stringify(JSON.parse(exportProfile(p)),null,2));
 assert.ok(backup.length>2_000_000);
 await page.goto(new URL('/legacy/',process.env.SPQR_PREVIEW_URL||'http://spqr.test/').href,{waitUntil:'domcontentloaded',timeout:60000});
 await page.locator('#profile-file').setInputFiles({name:'large-city.json',mimeType:'application/json',buffer:backup});
 await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key))?.archive?.length===100,PROFILE_KEY);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#nav-museum').click();
 for(const lang of ['en','zh']){
  if(lang==='zh'){
   await page.setViewportSize({width:390,height:844});
   await page.locator('#nav-lang').click();
  }
  await page.locator('[data-filter="daily"]').click();
  const gallery=page.locator('.stone-gallery');
  assert.match(await gallery.locator('summary').innerText(),lang==='en'?/Campaign inscription rubbings/:/战役铭文拓本/);
  await gallery.locator('summary').click();
  assert.equal(await gallery.locator('blockquote').innerText(),'LVCIVS · FACIVNDVM · COERAVIT');
  assert.equal(await gallery.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  await gallery.screenshot({path:resolve(output,lang+'.png')});
  await page.locator('[data-filter="military"]').click();
  assert.equal(await gallery.count(),0);
 }
 const download=page.waitForEvent('download');
 await page.locator('#profile-export').click();
 const saved=importProfile(await readFile(await (await download).path(),'utf8'));
 assert.equal(saved.archive.length,100);
 assert.deepEqual(saved.museumStones,p.museumStones);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log('Imported',backup.length,'bytes. Museum and compact backup passed in both languages.');
}finally{await browser.close()}
