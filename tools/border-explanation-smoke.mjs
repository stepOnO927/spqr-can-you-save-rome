import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const base=process.env.SPQR_URL||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 const letterId=await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {sendAgreementProposal,advanceAgreementProposals}=await import('/agreement-negotiations.js?v=world-main-merge-1');
  const {syncAgreementLetters}=await import('/epistulae.js?v=world-main-merge-1');
  const state=newGame('caesar');state.seed=6000018;state.relations['caesar:galatia']=15;state.factions.caesar.treasury=100;
  state.regions.find(region=>region.id==='italiaN').owner='galatia';
  const {observeBorderControl}=await import('/control-intelligence.js?v=world-main-merge-1');
  observeBorderControl(state,'caesar','italiaN');
  const sent=sendAgreementProposal(state,'caesar','galatia','military_access',{access:{permittedParty:'caesar',permittedTerritories:['italiaN']}});
  if(!sent.ok)throw Error('Initial limited passage offer failed');
  for(let i=0;i<4;i++)advanceAgreementProposals(state);
  if(state.world.agreementLetters[0].status!=='refused')throw Error('Expected a real refusal');
  syncAgreementLetters(state);
  const letter=state.mail.messages.find(item=>item.context?.kind==='agreement_result'&&item.context.proposalId===sent.id);
  if(!letter)throw Error('Refusal letter missing');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));return letter.id;
 });
 await page.reload();await page.locator('#mail-open').click();await page.locator(`[data-mail-select="${letterId}"]`).click();
 await page.locator('[data-mail-reply="request_border_explanation"]').click();
 assert.match(await page.locator('.mail-letter').innerText(),/已回复/);
 await page.locator('#mail-close').click();await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.inquiries.length,1);assert.equal(saved.inquiries[0].subject,'border_access_reason');
 assert.equal(saved.inquiries[0].theaterId,'italiaN');assert.equal(saved.inquiries[0].status,'pending');
 assert.equal(saved.inquiries[0].claim,undefined);assert.equal(saved.factions.caesar.treasury,95);
 assert.equal(saved.mail.messages.filter(m=>m.context?.kind==='border_explanation_result').length,0);
 assert.deepEqual(errors,[]);
 console.log('Chinese campaign mailbox posts a paid formal border inquiry, saves its scoped request, and keeps the answer sealed in Chrome');
}finally{await browser.close()}
