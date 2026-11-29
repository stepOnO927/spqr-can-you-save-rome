import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const base=process.env.SPQR_URL||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
// MapLibre can replace a marker between the visibility check and the click.
// Retry an actual click; use the existing offscreen fallback only when hidden.
async function selectMarker(marker,page){
 for(let attempt=0;attempt<4;attempt++){
  await marker.waitFor({state:'attached'});
  try{
   if(await marker.isVisible())await marker.click({timeout:5000});
   else await marker.dispatchEvent('click');
   // MapLibre may replace a marker after Playwright has clicked it. Confirm
   // that the command panel actually opened before issuing any orders.
   await page.waitForFunction(()=>{const panel=document.querySelector('#command-detail');return /士气|Morale/.test(panel?.textContent||'')&&!!panel?.querySelector('[data-order="hold"]')},null,{timeout:2500});
   return;
  }catch(error){if(attempt===3)throw error}
 }
}
try{
 for(const [side,army,destination] of [['caesar','xiii','italiaN'],['senate','italy','cisalpine']]){
  const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
  await page.locator('#start-overlay:not([hidden])').waitFor({timeout:30000});
  await page.locator('#roman-faction').selectOption(side);
  await page.locator('#start-free').click();
  const marker=page.locator(`[data-army="${army}"]`);await marker.waitFor();
  await selectMarker(marker,page);
  const dossier=page.locator('#command-detail');
  assert.match(await dossier.innerText(),/士气|Morale/);
  assert.match(await dossier.innerText(),/附近已知威胁|Known nearby threats/);
  assert.equal(await dossier.locator('.army-portrait').count(),1);
  if(side==='caesar'){
   await dossier.locator('#commander-choice').selectOption('fictional:1');await dossier.locator('#commander-appoint').click();await dossier.locator('#commander-feedback button').click();
   const portrait=dossier.locator('img.army-portrait');assert.match(await portrait.getAttribute('src'),/fictional-varenus-128\.jpg/);await page.waitForFunction(el=>el.complete&&el.naturalWidth>0,await portrait.elementHandle(),{timeout:30000});
   await dossier.locator('#commander-choice').selectOption('caesar');await dossier.locator('#commander-appoint').click();await dossier.locator('#commander-feedback button').click();
  }
  await dossier.locator('[data-order="defend"]').click();
  assert.match(await dossier.innerText(),/防御|Defend/);
  await dossier.locator('[data-order="cancel"]').click();
  await page.locator('#lab-orders select').selectOption(destination);
  assert.match(await dossier.locator('.preview-detail').innerText(),/个月|month/);
  await page.locator('#lab-orders button').click();
  for(let i=0;i<4&&await page.locator('#recent-battle').count()===0;i++)await page.locator('#advance').click();
  assert.equal(await page.locator('#recent-battle').count(),1,`${side} should fight`);
  await page.locator('#recent-battle').click();
  assert.match(await dossier.innerText(),/防守方地形系数|Defender terrain factor/);
  assert.match(await dossier.innerText(),/敌方具体数据未经核实|Enemy details remain unverified/);
  await page.locator('#save').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.ok(saved.battles.some(b=>b.attacker.owner===side||b.defender.owner===side));
  assert.ok(saved.battles[0].lossA>0&&saved.battles[0].lossD>0);
  assert.ok(saved.armies.some(a=>a.owner!==side&&(a.move||a.order)),`${side} should see an AI response in simulation`);
  const ready=saved.armies.find(a=>a.owner===side&&!a.move&&!a.siege);
  assert.ok(ready,`${side} should retain a field command`);
  const next=page.locator(`[data-army="${ready.id}"]`);await selectMarker(next,page);
  await page.locator('#command-detail [data-order="hold"]').click();
  await page.locator('#save').click();
  const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  assert.equal(after.armies.find(a=>a.id===ready.id).order.kind,'hold');
  assert.deepEqual(errors,[]);
  console.log(`${side}: commander, march, battle, AI, second order verified`);
  await page.close();
 }
 const page=await browser.newPage({viewport:{width:1600,height:1000}});
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=faces-name-disagreement-1');
  const {templatesFor}=await import('/legion-designer.js?v=faces-name-disagreement-1');
  const s=newGame('caesar'),template=templatesFor(s,'caesar')[0],unit=s.armies.find(a=>a.id==='xiii');
  unit.formation={templateId:template.id,version:template.version,main:{...template.main},support:{...template.support},comp:{...template.main,...template.support}};
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
 });
 await page.reload();
 await selectMarker(page.locator('[data-army="xiii"]'),page);
 const dossier=page.locator('#command-detail');
 assert.match(await dossier.innerText(),/军团大队 ×10/);
 assert.doesNotMatch(await dossier.innerText(),/cohort|roman_cavalry/);
 await page.locator('#language').click();
 assert.match(await dossier.innerText(),/Legionary cohort ×10/);
 assert.doesNotMatch(await dossier.innerText(),/cohort:|roman_cavalry/);
 await page.close();
 console.log('Organized army composition is readable in both languages.');
}finally{await browser.close()}
