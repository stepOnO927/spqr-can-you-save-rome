import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));
 await page.goto((process.env.SPQR_URL||'http://127.0.0.1:5173')+'/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {recordUnauthorizedCrossing}=await import('/border-access.js?v=world-main-merge-1');
  const state=newGame('mauretania'),army=state.armies.find(unit=>unit.owner==='numidia'),guard=state.armies.find(unit=>unit.owner==='mauretania');
  guard.region='mauretania';guard.move=null;guard.men=12000;army.men=3000;
  const target=state.regions.find(region=>region.id==='mauretania');
  recordUnauthorizedCrossing(state,army,target);
  const second=recordUnauthorizedCrossing(state,army,target);
  if(second.escalation!=='crisis'||state.wars.some(pair=>pair.includes('numidia')&&pair.includes('mauretania')))throw Error('Fixture is not a local diplomatic crisis');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.goto((process.env.SPQR_URL||'http://127.0.0.1:5173')+'/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#border-incidents').click();
 assert.match(await page.locator('#command-detail').innerText(),/重复越境或重大局部伤亡已造成外交危机/);
 assert.match(await page.locator('#command-detail').innerText(),/宣战仍须政府决定/);
 await page.locator('[data-border-response="escalate"]').last().click();
 await page.locator('#save').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.wars.some(pair=>pair.includes('numidia')&&pair.includes('mauretania')),true);
 assert.equal(saved.borderIncidents.filter(item=>item.attacker==='numidia'&&item.defender==='mauretania').every(item=>item.resolution==='war'),true);
 assert.deepEqual(errors,[]);
 console.log('Repeated crossings create a visible Chinese diplomatic crisis; player war decision resolves both local cases and survives save in Chrome');
}finally{await browser.close()}
