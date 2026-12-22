import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
const base=`http://127.0.0.1:${process.env.SPQR_SMOKE_PORT||5173}`;
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.locator('.city-marker[data-city="UTICA"]').waitFor({state:'visible'});
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const state=newGame('caesar');
  state.armies.find(army=>army.id==='xiii').region='africa';
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.reload({waitUntil:'domcontentloaded'});
 const marker=page.locator('.city-marker[data-city="UTICA"]');
 await marker.waitFor({state:'visible'});await marker.evaluate(node=>node.click());
 const panel=page.locator('#command-detail');
 assert.match(await panel.innerText(),/ROMAN TOWN · Utica/);
 assert.match(await panel.innerText(),/Source: Caesar, Civil Wars II\.25–36/);
 assert.match(await panel.innerText(),/Punic-origin city in Roman Africa/);
 assert.match(await panel.innerText(),/not.*Roman colony/);
 assert.match(await panel.innerText(),/Local control: Senate · legal title: Senate/);
 assert.equal(await page.locator('#town-siege').isEnabled(),true);
 await page.locator('#town-siege').click();
 await page.locator('#save').click();
 const check=()=>page.evaluate(()=>{
  const state=JSON.parse(localStorage.getItem('spqr-save-1'));
  const africa=state.regions.find(region=>region.id==='africa');
  const city=africa.localEntities.find(entity=>entity.id==='utica');
  return {owner:africa.owner,controller:city.controller,title:city.legalSovereign,attacker:city.siege?.actor};
 });
 assert.deepEqual(await check(),{owner:'senate',controller:'senate',title:'senate',attacker:'caesar'});
 await page.locator('#load').click();
 await marker.evaluate(node=>node.click());
 assert.match(await panel.innerText(),/Utica/);
 assert.deepEqual(await check(),{owner:'senate',controller:'senate',title:'senate',attacker:'caesar'});
 assert.deepEqual(errors,[]);
 console.log('Utica opens as a sourced African port; its saved siege keeps city control, legal title and theater ownership separate.');
}finally{await browser.close()}
