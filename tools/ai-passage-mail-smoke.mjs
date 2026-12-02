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
 const offer=await page.evaluate(async()=>{
  const {newGame,tick}=await import('/engine.js?v=world-main-merge-1');
  const {observeControl}=await import('/control-intelligence.js?v=world-main-merge-1');
  const state=newGame('galatia');
  state.world.imperium={enabled:false};
  state.difficulty='expert';
  state.factions.caesar.treasury=500;
  state.factions.caesar.food=200;
  for(const army of state.armies.filter(unit=>unit.owner==='caesar'))army.men=15000;
  for(const army of state.armies.filter(unit=>unit.owner==='senate'))army.men=500;
  for(const id of ['italiaN','hispaniaN'])state.regions.find(region=>region.id===id).owner='galatia';
  observeControl(state);
  tick(state);
  const proposal=state.world.agreementLetters.find(letter=>letter.actor==='caesar'&&letter.target==='galatia'&&letter.type==='military_access');
  if(!proposal)throw Error('Expert AI did not send the border owner a passage request');
  for(let i=0;i<3&&proposal.phase!=='awaiting_player';i++)tick(state);
  if(proposal.phase!=='awaiting_player')throw Error('Passage request did not reach the player');
  const letter=state.mail.messages.find(message=>message.context?.kind==='agreement_offer'&&message.context.proposalId===proposal.id);
  if(!letter)throw Error('Passage request missing from the player mailbox');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
  return {letterId:letter.id,proposalId:proposal.id};
 });
 await page.reload();
 await page.locator('#mail-open').click();
 await page.locator(`[data-mail-select="${offer.letterId}"]`).click();
 assert.match(await page.locator('.mail-letter').innerText(),/凯撒派军队.*意大利北部.*不授予其他战区通行权/);
 await page.locator('[data-mail-reply="refuse"]').click();
 assert.match(await page.locator('.mail-letter').innerText(),/已回复/);
 await page.locator('#mail-close').click();
 await page.locator('#new').click();
 await page.locator('[data-slot="save"]').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const request=saved.world.agreementLetters.find(letter=>letter.id===offer.proposalId);
 assert.equal(request.playerDecision,'refused');
 assert.deepEqual(request.access,{permittedParty:'caesar',permittedTerritories:['italiaN']});
 assert.equal(saved.agreements.some(agreement=>agreement.type==='military_access'&&agreement.status==='active'),false);
 assert.notEqual(saved.armies.find(army=>army.id==='xiii').move?.intent,'unauthorized_entry');
 assert.deepEqual(errors,[]);
 console.log('Expert AI passage request, named theater, player refusal and saved decision verified in Chrome');
}finally{
 await browser.close();
}
