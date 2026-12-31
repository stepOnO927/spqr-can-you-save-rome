import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,isWar,diplomacy,issueMilitaryOrder,sendInquiry,upgradeSave,proposeRestitution} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {restitutionOptions} from '../three-court-settlement.js';
import {inspectState} from '../inspector-diagnostics.js';
import {resolveWithPeaceRecords} from '../turn-peace.js';

test('ratification binds just the signatories until resolution ends without adding a permanent truce',()=>{
 const s=newGame('caesar');
 resolveWithPeaceRecords(s,()=>{
  assert.ok(diplomacy(s,'caesar','senate','peace',{acceptedTerms:true}));
  assert.equal(diplomacy(s,'senate','caesar','war'),false);
  assert.equal(diplomacy(s,'caesar','senate','war'),false);
  assert.equal(diplomacy(s,'egypt','armenia','war'),true);
 });
 assert.equal(isWar(s,'senate','caesar'),false);
 assert.equal(diplomacy(s,'senate','caesar','war'),true);
});

// Replay player actions from the scenario opening. No edits to legal titles,
// wars, army positions, courier decisions, calendar or AI random stream.
test('an Armenian campaign can lose the first Senate vote, restore Mesopotamia on the second and withdraw',()=>{
 const player='armenia',claimant='parthia',enemy='senate';
 let s=configureStartingDifficulty(newGame(player),'travel',false,{localSeed:1});
 const unit=s.armies.find(a=>a.owner===player).id;
 const territory=()=>s.regions.find(r=>r.id==='parthia');
 const legion=()=>s.armies.find(a=>a.id===unit);
 const offers=()=>s.world.restitutionConferences||[];
 const advance=()=>{assert.ok(!s.defeat&&!s.victory);tick(s)};
 const reload=()=>{s=upgradeSave(JSON.parse(JSON.stringify(s)))};
 for(let month=1;month<=2;month++){
  assert.ok(issueMilitaryOrder(s,unit,'reinforce',unit).ok);
  advance();
 }
 assert.ok(diplomacy(s,player,claimant,'war'));
 assert.ok(issueMilitaryOrder(s,unit,'attack','parthia').ok);
 let sent=0;
 for(let month=3;month<=22;month++){
  if(territory().owner===player&&isWar(s,player,claimant)){
   assert.equal(territory().legalSovereign,claimant);
   if(sendInquiry(s,player,claimant,'peace').ok)sent++;
  }
  advance();
 }
 assert.equal(sent,3);
 assert.equal(isWar(s,player,claimant),false);
 assert.equal(territory().owner,player);
 assert.equal(territory().militaryOccupier,player);
 assert.ok(diplomacy(s,player,enemy,'war'));
 assert.ok(restitutionOptions(s,player,enemy).some(r=>r.id==='parthia'));
 for(const result of ['refused','concluded']){
  const before=s.factions[player].treasury;
  const offer=proposeRestitution(s,player,enemy,'parthia');
  assert.ok(offer.ok);
  assert.equal(before-s.factions[player].treasury,4);
  reload();
  assert.equal(offers()[0].id,offer.conference.id);
  for(let elapsed=0;elapsed<4;elapsed++){
   assert.equal(offers()[0].status,'pending');
   assert.equal(territory().owner,player);
   assert.ok(isWar(s,player,enemy));
   advance();
  }
  assert.equal(offers()[0].status,result);
  assert.equal(offers()[0].responses.parthia.decision,'accept');
  if(result==='refused'){
   assert.equal(offers()[0].responses.senate.decision,'refuse');
   assert.equal(territory().owner,player);
   assert.ok(isWar(s,player,enemy));
  }
 }
 assert.equal(offers()[0].responses.senate.decision,'accept');
 assert.equal(isWar(s,player,enemy),false);
 assert.equal(territory().owner,claimant);
 assert.equal(territory().legalSovereign,claimant);
 assert.equal(territory().militaryOccupier,null);
 assert.equal(territory().administrativeStatus,'integrated');
 assert.equal(s.world.territorialSettlements.filter(x=>x.conferenceId===offers()[0].id).length,1);
 assert.equal(legion().region,'parthia');
 assert.ok(issueMilitaryOrder(s,unit,'retreat','armenia').ok);
 for(let m=0;m<12&&legion().move;m++)advance();
 reload();
 assert.equal(legion().region,'armenia');
 assert.equal(territory().owner,claimant);
 assert.deepEqual(inspectState(s),[]);
});
