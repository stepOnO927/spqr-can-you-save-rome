import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {IDEAS} from '../development.js';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const savePath=resolve(root,'outputs/phase-xiv-natural-slots-101.json');
execFileSync(process.execPath,[resolve(root,'tools/phase-xiv-slot-campaign-audit.mjs')],{cwd:root,env:{...process.env,SPQR_SLOT_SEED:'101',SPQR_SLOT_SAVE:savePath},stdio:'pipe',timeout:180000});
const save=await readFile(savePath);
const state=JSON.parse(save);
const active=Object.values(state.development.senate.slots).flat().filter(Boolean);
assert.equal(active.length,15);
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const width of [1440,390])for(const lang of ['en','zh']){
  const page=await browser.newPage({viewport:{width,height:900}});
  page.setDefaultTimeout(15000);
  const errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)missing.push(`${response.status()} ${response.url()}`)});
  await page.addInitScript(language=>localStorage.setItem('spqr-lang',language),lang);
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname;
   const file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
  await page.locator('#entry-file').setInputFiles({name:`senate-earned-15-${lang}.json`,mimeType:'application/json',buffer:save});
  await page.locator('[data-tab="ideas"]').click();
  assert.equal(await page.locator('.dev-category:not(.religion-panel)').count(),5);
  assert.equal(await page.locator('.dev-category:not(.religion-panel) .dev-slot').count(),15);
  assert.equal(await page.locator('.dev-category:not(.religion-panel) .dev-slot.locked').count(),0);
  const names=await page.locator('.dev-category:not(.religion-panel) .dev-slot b').allInnerTexts();
  const expected=active.map(id=>IDEAS.find(idea=>idea.id===id).name[lang==='zh'?1:0]);
  for(const name of expected)assert.ok(names.includes(name),`${lang} ${width}: ${name} must appear in an earned slot`);
  const summary=page.locator('.dev-active-summary');
  assert.equal(await summary.count(),1);
  assert.equal(await summary.locator('.dev-effect').first().isVisible(),false);
  assert.match(await summary.locator(':scope > summary').innerText(),lang==='zh'?/已生效效果 · 15 项理念/:/Active effects · 15 ideas/);
  await page.screenshot({path:resolve(root,`outputs/phase-xiv-earned-slots-${width}-${lang}.png`)});
  await summary.locator(':scope > summary').click();
  assert.equal(await summary.locator('.dev-effect').first().isVisible(),true);
  await page.evaluate(loaded=>sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:loaded})),state);
  await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
  if(width<=700)await page.locator('#mobile-menu').click();
  await page.locator('#development').click();
  await page.locator('[data-dev-page="ideas"]').click();
  assert.equal(await page.locator('.dev-category:not(.religion-panel) .dev-slot.locked').count(),0);
  const atlasNames=await page.locator('.dev-category:not(.religion-panel) .dev-slot b').allInnerTexts();
  for(const name of expected)assert.ok(atlasNames.includes(name),`${lang} ${width}: ${name} must appear in the atlas loadout`);
  assert.equal(await page.locator('.dev-active-summary').count(),1);
  assert.equal(await page.locator('#map .maplibregl-ctrl-attrib').evaluate(element=>element.classList.contains('maplibregl-compact-show')),false,'map attribution should close behind the development panel');
  assert.match(await page.locator('#map .maplibregl-ctrl-attrib-button').getAttribute('aria-label'),lang==='zh'?/地图数据来源与许可/:/map data sources and licenses/);
  await page.screenshot({path:resolve(root,`outputs/phase-xiv-earned-slots-atlas-${width}-${lang}.png`)});
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({width,lang,campaignSlots:names.length,atlasSlots:atlasNames.length,unique:new Set(names).size,pageErrors:errors.length,missingAssets:missing.length}));
  await page.close();
 }
}finally{await browser.close()}
