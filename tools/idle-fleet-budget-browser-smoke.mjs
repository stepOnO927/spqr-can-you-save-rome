// An actual deficit, readable reserve advice, and a paid fleet-state change.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame,nationalBudget} from '../engine.js';
import {fleetUpkeepDue} from '../naval.js';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','idle-fleet-budget');
await mkdir(output,{recursive:true});
const limited=process.argv.includes('--limited');
const discharge=limited||process.env.SPQR_TEST_DISCHARGE==='1';
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test/';
const opening=newGrandGame('caesar');opening.factions.caesar.treasury=discharge?-100:19;opening.factions.caesar.stability=0;
const before=nationalBudget(opening,'caesar').projectedNet;
const fleet=opening.naval.fleets.find(f=>f.id==='caesar-adriatic'),saving=fleetUpkeepDue(fleet)-fleetUpkeepDue({...fleet,reserve:true});
assert.ok(before<0);
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const [lang,width] of [['en',1440],['zh',390]]){
  const context=await browser.newContext({viewport:{width,height:900}}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&new URL(r.url()).host===new URL(base).host)errors.push(`${r.status()} ${r.url()}`)});
  await context.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.goto(base,{waitUntil:'domcontentloaded'});
  if(lang==='zh'){await page.evaluate(()=>localStorage.setItem('spqr-lang','zh'));await page.reload({waitUntil:'domcontentloaded'})}
  await page.locator('#entry-file').setInputFiles({name:'caesar.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(opening))});
  await page.locator('[data-tab="government"]').click();
  async function checkRelief(){
   if(discharge){
    await page.locator('[data-emergency-release] summary').click();
    const button=page.locator(limited?'[data-limited-discharge="xiii"]':'[data-discharge="xiii"]');
    page.once('dialog',dialog=>dialog.dismiss());
    await button.click();
    assert.equal(await button.count(),1);
    page.once('dialog',dialog=>dialog.accept());
    await button.click();
    const receipt=await page.locator('[data-discharge-receipt]').innerText();
    assert.match(receipt,limited?/1,500.*1,125/:/3,000.*2,250/);
    assert.equal(await page.locator('[data-discharge],[data-limited-discharge]').count(),0);
    assert.match(await page.locator('.national-budget').innerText(),lang==='zh'?(limited?/预计国库变化\s*-12/:/预计国库变化\s*-11/):(limited?/Projected treasury change\s*-12/:/Projected treasury change\s*-11/));
    return;
   }
   const panel=page.locator('[data-relief-panel]');
   assert.match(await panel.innerText(),lang==='zh'?/预计下月会负债/:/projected debt would cost 3 stability/i);
   await page.locator('#civic-relief').click();
   assert.equal(await page.locator('#civic-relief').isDisabled(),true);
   assert.match(await panel.innerText(),lang==='zh'?/稳定度 3/:/Stability 3/i);
   assert.match(await page.locator('.national-budget').innerText(),lang==='zh'?/本月已付民生救济费/:/Civic relief paid this month/i);
  }
  await checkRelief();
  const advice=page.locator('[data-fleet-budget-option]');
  await advice.waitFor();
  assert.match(await advice.innerText(),lang==='zh'?/封存.*国库预计.*停用运兵.*两个月/:/Laying it up.*projected treasury.*Transport stops.*two months/);
  await advice.scrollIntoViewIfNeeded();
  await advice.screenshot({path:resolve(output,`${lang}-${width}-campaign-advice.png`)});
  await page.screenshot({path:resolve(output,`${lang}-${width}-campaign-deficit.png`)});
  await page.evaluate(state=>sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state})),opening);
  await page.goto(new URL('map-lab/',base).href,{waitUntil:'domcontentloaded'});
  await page.locator('#resources-help').evaluate(el=>el.click());
  await checkRelief();
  const atlasAdvice=page.locator('#command-detail [data-fleet-budget-option]');
  await atlasAdvice.waitFor();
  assert.match(await atlasAdvice.innerText(),lang==='zh'?/封存.*国库预计/:/Laying it up.*projected treasury/);
  await atlasAdvice.scrollIntoViewIfNeeded();
  await atlasAdvice.screenshot({path:resolve(output,`${lang}-${width}-atlas-advice.png`)});
  await page.screenshot({path:resolve(output,`${lang}-${width}-atlas-deficit.png`)});
  await page.locator('#naval').evaluate(el=>el.click());
  const reserve=page.locator('[data-reserve="caesar-adriatic"]');
  await reserve.waitFor();
  await reserve.click();
  await page.locator('#resources-help').evaluate(el=>el.click());
  assert.equal(await page.locator('#command-detail [data-fleet-budget-option]').count(),0);
  const afterReserve=(await page.locator('#command-detail .national-budget').innerText()).match(lang==='zh'?/预计国库变化\s*([-\d.]+)/:/Projected treasury change\s*([-\d.]+)/)?.[1];
  assert.equal(afterReserve,String(before+saving+(limited?1:discharge?2:0)),'actual fleet reserve must match the earlier budget forecast');
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({base,lang,width,limited,discharge,before,saving,afterReserve,errors}));
  await context.close();
 }
}finally{await browser.close()}
