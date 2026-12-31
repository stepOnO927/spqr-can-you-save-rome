import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const base=process.env.SPQR_URL||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];page.on('pageerror',error=>errors.push(error.message));

async function installRefusal(){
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
 return letterId;
}

async function savedState(){
 await page.locator('#mail-close').click();await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
}

try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await installRefusal();
 assert.match(await page.locator('.mail-letter').innerText(),/不授予通行权/);
 await page.locator('[data-mail-reply="propose_border_nonaggression"]').click();
 let state=await savedState();
 assert.equal(state.world.agreementLetters.length,2);
 assert.equal(state.world.agreementLetters[1].type,'non_aggression');
 assert.equal(state.world.agreementLetters[1].status,'pending');
 assert.equal(state.world.agreementLetters[0].alternativeProposalId,state.world.agreementLetters[1].id);
 assert.equal(state.factions.caesar.treasury,96);
 assert.equal(state.agreements.some(item=>item.type==='military_access'||item.type==='non_aggression'),false);

 await installRefusal();
 await page.locator('[data-mail-reply="abandon_passage_request"]').click();
 state=await savedState();
 assert.equal(state.world.agreementLetters.length,1);
 assert.equal(state.world.agreementLetters[0].abandonedUntil,state.year*12+state.month+3);
 assert.equal(state.factions.caesar.treasury,98);
 assert.equal(state.agreements.some(item=>item.type==='military_access'),false);
 assert.deepEqual(errors,[]);
 console.log('Chinese refusal mail sends a real non-aggression alternative without passage, and separately records a three-month theater pause in Chrome');
}finally{await browser.close()}
