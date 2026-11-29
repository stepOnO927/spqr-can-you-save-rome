import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const base=process.env.SPQR_TEST_URL||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=faces-name-disagreement-1'),state=newGame('caesar');
  state.armies.find(army=>army.id==='xiii').men=346;
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.locator('#map [data-army="xiii"]').first().click();
 const reinforce=page.locator('[data-order="reinforce"]');
 assert.equal(await reinforce.isDisabled(),false);
 assert.match(await reinforce.getAttribute('title'),/国库10、粮食3、兵源1000/);
 await reinforce.click();
 assert.equal(await reinforce.isDisabled(),true);
 assert.match(await reinforce.getAttribute('title'),/本月已补员/);
 await page.locator('#save').click();
 let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.armies.find(army=>army.id==='xiii').men,1346);
 assert.equal(saved.factions.caesar.treasury,80);
 await page.locator('#load').click();
 await page.locator('#map [data-army="xiii"]').first().click();
 assert.equal(await reinforce.isDisabled(),true);
 await page.locator('#language').click();
 await page.locator('#map [data-army="xiii"]').first().click();
 assert.match(await reinforce.getAttribute('title'),/Already reinforced this month/);
 await page.locator('#lab-orders select').selectOption('italiaN');
 assert.match(await page.locator('.preview-detail').innerText(),/may be retaken without a battle/);
 assert.deepEqual(errors,[]);
 console.log('Field recovery controls, bilingual reasons, save/load and departure warning passed.');
}finally{await browser.close()}
