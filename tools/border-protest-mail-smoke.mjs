import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));
 await page.goto((process.env.SPQR_URL||'http://127.0.0.1:5173')+'/',{waitUntil:'domcontentloaded'});
 const ids=await page.evaluate(async()=>{
  const {newGame,answerBorderIncident,tick}=await import('/engine.js?v=world-main-merge-1');
  const {recordUnauthorizedCrossing}=await import('/border-access.js?v=world-main-merge-1');
  const state=newGame('numidia'),army=state.armies.find(unit=>unit.owner==='numidia');
  state.armies=state.armies.filter(unit=>unit.owner!=='mauretania');
  const incident=recordUnauthorizedCrossing(state,army,state.regions.find(region=>region.id==='mauretania'));
  if(!answerBorderIncident(state,incident.id,'mauretania','protest').ok)throw Error('Protest failed');
  const letter=state.mail.messages.find(item=>item.id===incident.protestMailId);
  if(!letter)throw Error('Protest courier missing');
  letter.courierRisk=0;letter.arrival=state.year*12+state.month+1;
  tick(state);
  if(letter.delivery!=='received')throw Error('Protest was not delivered');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
  return {letterId:letter.id,incidentId:incident.id};
 });
 await page.reload();
 await page.locator('#mail-open').click();
 await page.locator(`[data-mail-select="${ids.letterId}"]`).click();
 assert.match(await page.locator('.mail-letter').innerText(),/正式抗议/);
 assert.match(await page.locator('.mail-letter').innerText(),/不构成宣战/);
 await page.locator('[data-mail-reply="border_compensate"]').click();
 assert.match(await page.locator('.mail-letter').innerText(),/已回复/);
 await page.locator('#mail-close').click();
 await page.locator('#new').click();
 await page.locator('[data-slot="save"]').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.borderIncidents.find(item=>item.id===ids.incidentId).resolution,'compensation_and_withdrawal');
 assert.equal(saved.mail.messages.find(item=>item.id===ids.letterId).responses[0].choice,'border_compensate');
 assert.deepEqual(errors,[]);
 console.log('Delivered Chinese border protest, in-mail compensation and saved resolution verified in Chrome');
}finally{await browser.close()}
