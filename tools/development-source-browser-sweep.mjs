import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {MATERIALS,IDEAS,BUILDINGS} from '../development.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const scenarios=[];
const readings=item=>{const entry=item.source?item:MATERIALS.find(m=>m.id===item.tech);return [entry.source,...(entry.additionalSources||[])]};
try{
 for(const surface of ['campaign','atlas'])for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:900}});
  await context.route('http://spqr.test/**',async route=>{
   const path=new URL(route.request().url()).pathname;
   const file=resolve(root,'.'+(path.endsWith('/')?path+'index.html':path));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await context.route('https://**/*',route=>route.fulfill({status:200,contentType:'text/html',body:'<title>Historical source navigation</title>'}));
  const page=await context.newPage();
  const errors=[],missing=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
  await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
  if(surface==='campaign'){
   await page.locator('#entry-continue').click();
   await page.locator('[data-tab="development"]').click();
  }else{
   await page.locator('#entry-senate').click();
   await page.waitForURL('**/map-lab/');
   if(width<700)await page.locator('#mobile-menu').click();
   await page.locator('#development').click();
  }
  for(const lang of ['en','zh']){
   if(lang==='zh')await page.locator(surface==='campaign'?'#lang':'#language').click();
   for(const [branch,items] of [['material',MATERIALS],['idea',IDEAS]]){
    await page.locator(`[data-dev-branch="${branch}"]`).click();
    const actual=await page.locator('.dev-tree [data-tech-node]').evaluateAll(cards=>cards.map(card=>{
     const anchor=card.querySelector('.dev-card-body > a[target="_blank"]');
     return {conflicts:card.querySelector('.dev-conflicts')?.textContent,guide:card.querySelector(".source-guide p")?.textContent,id:card.dataset.techNode,urls:[...card.querySelectorAll('.dev-card-body > a[target="_blank"]')].map(a=>a.href),href:anchor?.getAttribute('href'),label:anchor?.textContent?.trim(),rel:anchor?.getAttribute('rel'),context:card.querySelector('.dev-card-body > p:not(.dev-prerequisite)')?.textContent?.trim()};
    }));
    assert.equal(actual.length,items.length,`${surface}/${width}/${lang}/${branch}: catalog size`);
    assert.equal(new Set(actual.map(card=>card.id)).size,items.length,'duplicate development card');
    for(const item of items){
     const card=actual.find(card=>card.id===item.id);
     assert.ok(card,`${item.id} missing`);
     const exclusions=IDEAS.filter(i=>i.conflicts?.includes(item.id)||item.conflicts?.includes(i.id));
     assert.equal(!!card.conflicts,exclusions.length>0,item.id);
     for(const i of exclusions)assert.ok(card.conflicts.includes(i.name[lang==='zh'?1:0]),item.id);
     assert.deepEqual(card.urls,readings(item).map(r=>r.url),item.id);
     assert.equal(card.href,item.source.url,`${item.id}: rendered source URL`);
     assert.equal(card.guide,item.source.guide?.[lang==="zh"?1:0],item.id);
     assert.ok(card.label?.includes(lang==='zh'&&item.source.titleZh||item.source.title),`${item.id}: source title missing`);
     assert.match(card.label,lang==='zh'?/^史料来源/:/^Historical source/);
     assert.match(card.rel,/noopener/);assert.match(card.rel,/noreferrer/);
     assert.equal(card.context,item.context[lang==='zh'?1:0],`${item.id}: bilingual context`);
    }
    if(width<700)for(const item of items){
     const toggle=page.locator(`#tech-${item.id} .dev-node-toggle`);
     await toggle.click();
     assert.equal(await toggle.getAttribute('aria-expanded'),'true',`${item.id}: phone detail did not open`);
     assert.equal(await page.locator(`#tech-${item.id} .dev-card-body > a[target="_blank"]:visible`).count(),readings(item).length,`${item.id}: phone source not reachable`);
     if(item.conflicts?.length){
      const info=page.locator('#tech-'+item.id+' .dev-conflicts');
      assert.ok(await info.isVisible());
      assert.ok(await info.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
     }
     if(item.source.guide){
      const guide=page.locator('#tech-'+item.id+' .source-guide');
      if(item.source.guideLabel)assert.equal(await guide.locator('summary').innerText(),item.source.guideLabel[lang==='zh'?1:0]);
      await guide.locator('summary').click();
      assert.ok(await guide.locator('p').isVisible(),item.id);
     }
     await toggle.click();
    }
    if(branch==='material'){
     const references=await page.locator('[data-building-reference]').evaluateAll(rows=>rows.map(row=>({id:row.dataset.buildingReference,urls:[...row.querySelectorAll('a[target="_blank"]')].map(a=>a.href),href:row.querySelector('a[target="_blank"]')?.getAttribute('href'),label:row.querySelector('a[target="_blank"]')?.textContent?.trim()})));
     assert.equal(references.length,BUILDINGS.length,`${surface}/${width}/${lang}: building reference count`);
     for(const building of BUILDINGS){const row=references.find(x=>x.id===building.id),source=building.source||MATERIALS.find(x=>x.id===building.tech).source;assert.ok(row,`${building.id} missing`);assert.deepEqual(row.urls,readings(building).map(r=>r.url),building.id);assert.equal(row.href,source.url,`${building.id}: source URL`);assert.ok(row.label?.includes(lang==='zh'&&source.titleZh||source.title),`${building.id}: source title`)}
     await page.locator('.dev-reference summary').click();
     const visible=await page.locator('[data-building-reference] a[target="_blank"]').evaluateAll(links=>links.filter(link=>link.getClientRects().length>0).length);
     assert.equal(visible,BUILDINGS.flatMap(readings).length,`${surface}/${width}/${lang}: building sources not visible after opening reference`);
    }
   }
   // Use the visible tree controls to prove the recently corrected links can be followed.
   await page.locator('[data-dev-branch="idea"]').click();
   const source=page.locator('#tech-egyptian-multiscript-decrees a[target="_blank"]');
   if(width<700)await page.locator('#tech-egyptian-multiscript-decrees .dev-node-toggle').click();
   const [popup]=await Promise.all([page.waitForEvent('popup'),source.click()]);
   await popup.waitForLoadState();
   assert.equal(popup.url(),IDEAS.find(x=>x.id==='egyptian-multiscript-decrees').source.url);
   await popup.close();
   scenarios.push({surface,width,lang,materials:MATERIALS.length,ideas:IDEAS.length,buildings:BUILDINGS.length});
  }
  assert.deepEqual(errors,[],`${surface}/${width}: page exceptions`);
  assert.deepEqual(missing,[],`${surface}/${width}: missing assets`);
  await context.close();
 }
 console.log(JSON.stringify(scenarios));
}finally{await browser.close()}
