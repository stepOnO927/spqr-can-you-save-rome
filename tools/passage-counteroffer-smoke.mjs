import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const base=process.env.SPQR_URL||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 const letterId=await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {sendAgreementProposal,advanceAgreementProposals}=await import('/agreement-negotiations.js?v=world-main-merge-1');
  const {syncAgreementLetters}=await import('/epistulae.js?v=world-main-merge-1');
  const state=newGame('caesar');
  state.seed=6000018;
  state.relations['caesar:galatia']=15;
  state.factions.caesar.treasury=100;
  state.regions.find(region=>region.id==='italiaN').owner='galatia';
  const {observeBorderControl}=await import('/control-intelligence.js?v=world-main-merge-1');
  observeBorderControl(state,'caesar','italiaN');
  const sent=sendAgreementProposal(state,'caesar','galatia','military_access',{access:{permittedParty:'caesar',permittedTerritories:['italiaN']}});
  if(!sent.ok)throw Error('Initial scoped offer was rejected before dispatch');
  for(let i=0;i<4;i++)advanceAgreementProposals(state);
  if(state.world.agreementLetters[0].status!=='refused')throw Error('Expected a refused passage request');
  syncAgreementLetters(state);
  const letter=state.mail.messages.find(item=>item.context?.kind==='agreement_result'&&item.context.proposalId===sent.id);
  if(!letter)throw Error('Refusal letter was not delivered');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
  return letter.id;
 });
 await page.reload();
 await page.locator('#mail-open').click();
 await page.locator(`[data-mail-select="${letterId}"]`).click();
 assert.match(await page.locator('.mail-letter').innerText(),/重新申请相同的限区通行/);
 await page.locator('[data-mail-reply="war_council"]').click();
 assert.match(await page.locator('[data-tab="military"]').getAttribute('class'),/active/);
 await page.locator('#mail-open').click();
 await page.locator(`[data-mail-select="${letterId}"]`).click();
 await page.locator('[data-mail-reply="offer_passage_compensation"]').click();
 assert.match(await page.locator('.mail-letter').innerText(),/已回复/);
 await page.locator('#mail-close').click();
 await page.locator('#new').click();
 await page.locator('[data-slot="save"]').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const [original,counter]=saved.world.agreementLetters;
 assert.equal(original.status,'refused');
 assert.equal(original.counterproposalId,counter.id);
 assert.equal(counter.status,'pending');
 assert.equal(counter.compensation,10);
 assert.deepEqual(counter.access,{permittedParty:'caesar',permittedTerritories:['italiaN']});
 assert.equal(saved.factions.caesar.treasury,96);
 assert.equal(saved.factions.galatia.treasury,60);
 assert.deepEqual(errors,[]);
 console.log('Refused passage letter opens route planning, sends a scoped compensated counteroffer, and saves without premature payment in Chrome');
}finally{
 await browser.close();
}
