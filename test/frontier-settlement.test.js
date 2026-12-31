import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave,isWar,diplomacy,tick} from '../engine.js?v=world-main-merge-1';
import {transferTerritory} from '../territory.js';
import {receivedMail,replyToLetter} from '../epistulae.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {restitutionQuote,proposeRestitution,advanceRestitutions,answerRestitution,
  syncRestitutionLetters,proposeRestitutionsAI,validRestitutionConferences,
  visibleRestitution,signatories,lapseChangedRestitutions} from '../three-court-settlement.js';

const place=(s,id)=>s.regions.find(r=>r.id===id);
const conference=s=>s.world.restitutionConferences[0];
const load=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
const settlePeace=(s,a,b)=>diplomacy(s,a,b,'peace',{acceptedTerms:true});
function advance(s,settle=settlePeace){
  if(++s.month>12){s.month=1;s.year++}
  advanceRestitutions(s,{settlePeace:settle});
  syncRestitutionLetters(s);
}
function frontier(player='caesar'){
  const s=newGame(player);
  s.seed=12345678;
  s.factions.senate.food=10;
  for(const [id,claimant] of [['italiaN','armenia'],['hispaniaN','mauretania']]){
    place(s,id).legalSovereign=claimant;
    assert.ok(transferTerritory(s,id,'caesar','military').ok);
  }
  return s;
}
const offer=s=>proposeRestitution(s,'caesar','senate','italiaN',['hispaniaN']);
const unchanged=s=>{
  assert.ok(isWar(s,'caesar','senate'));
  for(const id of ['italiaN','hispaniaN'])assert.equal(place(s,id).owner,'caesar');
  assert.equal(s.world.territorialSettlements?.length||0,0);
};
function returned(s){
  for(const r of Object.values(conference(s).responses))Object.assign(r,{phase:'done',decision:'accept',remaining:0});
}

test('four courts exchange three independent letters and ratify both restorations together after reload',()=>{
  let s=frontier();
  const funds=s.factions.caesar.treasury,positions=s.armies.map(a=>[a.id,a.owner,a.region]);
  const c=offer(s).conference;
  assert.deepEqual(signatories(c),['caesar','senate','armenia','mauretania']);
  assert.equal(s.factions.caesar.treasury,funds-6);
  assert.equal(offer(s).reason,'pending');
  for(let m=1;m<=4;m++){
    advance(s);
    assert.ok(validPlayableCampaign(s));
    s=load(s);
    if(m<4)unchanged(s);
  }
  assert.equal(conference(s).status,'concluded');
  assert.equal(isWar(s,'caesar','senate'),false);
  const events=s.world.territorialSettlements;
  assert.equal(events.length,2);
  for(const [i,[region,claimant]] of [['italiaN','armenia'],['hispaniaN','mauretania']].entries()){
    const r=place(s,region);
    assert.deepEqual([r.owner,r.legalSovereign,r.militaryOccupier,r.administrativeStatus],[claimant,claimant,null,'integrated']);
    assert.equal(events[i].conferenceId,c.id);
    assert.deepEqual(events[i].signatories,signatories(c));
    assert.equal(r.titleTreaty.to,claimant);
  }
  assert.deepEqual(s.armies.map(a=>[a.id,a.owner,a.region]),positions);
  advance(s);
  assert.equal(events.length,2);
  assert.equal(s.factions.caesar.treasury,funds-6);
});

test('one claimant receives one letter covering both theaters, even on a player-controlled court',()=>{
  let s=frontier('armenia');
  place(s,'hispaniaN').legalSovereign='armenia';
  const funds=s.factions.caesar.treasury,c=offer(s).conference;
  assert.equal(s.factions.caesar.treasury,funds-4);
  assert.deepEqual(Object.keys(c.responses),['senate','armenia']);
  assert.equal(visibleRestitution(c,'armenia'),false);
  advance(s);
  assert.equal(visibleRestitution(c,'armenia'),false);
  advance(s);
  assert.ok(visibleRestitution(c,'armenia'));
  syncRestitutionLetters(s);
  s=load(s);
  const letters=receivedMail(s).filter(m=>m.context?.conferenceId===c.id);
  assert.equal(letters.length,1);
  assert.match(letters[0].body[0],/Northern Italy.*Hispania Citerior/);
  assert.match(letters[0].body[1],/意大利北部.*西班牙/);
  assert.ok(replyToLetter(s,letters[0].id,'accept',{answerRestitution}).ok);
  assert.equal(answerRestitution(s,c.id,'armenia','refuse').ok,false);
  advance(s);unchanged(s);
  advance(s);assert.equal(conference(s).status,'concluded');
  assert.equal(place(s,'hispaniaN').owner,'armenia');
});

test('a fourth court can veto the whole offer or allow the decision period to expire',()=>{
  for(const decision of ['refuse','wait']){
    const s=frontier('mauretania'),c=offer(s).conference;
    advance(s);advance(s);
    assert.equal(c.responses.mauretania.phase,'awaiting_decision');
    assert.equal(visibleRestitution(c,'numidia'),false);
    if(decision==='refuse'){
      const letter=receivedMail(s).find(m=>m.context?.conferenceId===c.id);
      assert.ok(replyToLetter(s,letter.id,'refuse',{answerRestitution}).ok);
    }
    for(let i=0;i<6;i++)advance(s);
    assert.equal(c.status,decision==='refuse'?'refused':'no_reply');
    unchanged(s);
  }
});

test('each term and every court is rechecked before peace, including same-month recapture',()=>{
  for(const change of [
    s=>{place(s,'hispaniaN').legalSovereign='egypt'},
    s=>{transferTerritory(s,'hispaniaN','senate','military');transferTerritory(s,'hispaniaN','caesar','military')},
    s=>{s.world.dynasticGenerations={mauretania:1}},
    s=>{s.world.warGenerations={'caesar:senate':1}},
    s=>{s.wars.push(['mauretania','armenia'])},
    s=>{s.wars.push(['mauretania','senate'])},
    s=>{place(s,'hispaniaS').owner='numidia'}
  ]){
    const s=frontier(),c=offer(s).conference;
    returned(s);change(s);
    advance(s,()=>assert.fail('invalid treaty reached peace handler'));
    assert.equal(c.status,'lapsed');unchanged(s);
  }
});

test('one missing reply, one refusal or failed peace cannot transfer a subset',()=>{
  for(const reason of ['no_reply','refuse','peace']){
    const s=frontier(),c=offer(s).conference;
    returned(s);
    if(reason!=='peace')c.responses.mauretania.decision=reason;
    advance(s,()=>false);
    assert.equal(c.status,reason==='peace'?'lapsed':reason==='refuse'?'refused':'no_reply');
    unchanged(s);
  }
});

test('duplicate, unaffordable, hostile or ineligible terms spend nothing and cannot surrender the last seat',()=>{
  for(const extra of [['italiaN'],['roma'],['cisalpine'],['missing'],null]){
    const s=frontier(),cost=s.factions.caesar.treasury;
    assert.equal(proposeRestitution(s,'caesar','senate','italiaN',extra).ok,false);
    assert.equal(s.factions.caesar.treasury,cost);
  }
  const s=frontier();
  s.factions.caesar.treasury=5;
  assert.equal(offer(s).reason,'treasury');
  s.wars.push(['armenia','mauretania']);
  assert.equal(offer(s).reason,'hostile_claimants');
  s.wars.pop();
  for(const id of ['gaul','narbo','cisalpine'])place(s,id).owner='senate';
  assert.equal(restitutionQuote(s,'caesar','senate','italiaN',['hispaniaN']).reason,'last_seat');
  assert.equal(s.factions.caesar.treasury,5);
});

test('forged extra terms and missing, duplicate or unsealed responses fail both save gates',()=>{
  for(const corrupt of [
    c=>c.extraTerms.push({...c.extraTerms[0]}), c=>c.extraTerms[0]=null,
    c=>c.extraTerms[0].claimant='senate',c=>c.extraTerms[0].region='unknown',
    c=>delete c.responses.mauretania,c=>c.responses.egypt={phase:'done',decision:'accept'},
    c=>c.responses.senate.phase='return', c=>c.responses.armenia.decision='accept',
    c=>c.controlRevisions.hispaniaN=-1,c=>delete c.controlRevisions
  ]){
    const s=frontier();corrupt(offer(s).conference);
    assert.equal(validRestitutionConferences(s),false);
    assert.equal(validPlayableCampaign(s),false);
    assert.throws(()=>load(s),/territorial conference/);
  }
  const s=frontier(),legacy=proposeRestitution(s,'caesar','senate','italiaN').conference;
  delete legacy.controlRevisions;
  assert.ok(validRestitutionConferences(load(s)));
});

test('a hard court can fund a package but keeps its reserve and excludes a human proposer',()=>{
  for(const [actor,budget,count] of [['senate',30,4],['senate',12,3],['caesar',30,0]]){
    const s=frontier(actor);s.difficulty='hard';s.month=3;
    Object.assign(s.factions.caesar,{food:5,treasury:budget});
    proposeRestitutionsAI(s,{strategicRoll:()=>0});
    const c=s.world.restitutionConferences?.[0];
    assert.equal(c?signatories(c).length:0,count);
    assert.equal(s.factions.caesar.treasury,budget-(count?2*(count-1):0));
  }
});

test('ratification updates direct farms and governors without annexing client villages or moving third-party armies',()=>{
  const s=frontier(),r=place(s,'italiaN');
  const farm=structuredClone(place(s,'cisalpine').localEntities.find(e=>e.id==='ravenna-farms'));
  Object.assign(farm,{id:'test-hamlet',theater:r.id,legalSovereign:'armenia',controller:'caesar'});
  const client={...structuredClone(farm),id:'client-farm',sponsor:'local-patron'};
  const occupied={...structuredClone(farm),id:'foreign-farm',controller:'egypt'};
  (r.localEntities||=[]).push(farm,client,occupied);
  const food=farm.village.storedFood;
  s.world.localGovernors={italiaN:{faction:'caesar'},hispaniaN:{faction:'mauretania'}};
  const outside=s.armies.find(a=>a.owner==='egypt');
  s.wars.push(['egypt','armenia']);
  outside.siege={region:r.id};
  const c=offer(s).conference;returned(s);advance(s);
  assert.equal(c.status,'concluded');
  assert.equal(farm.controller,'armenia');
  assert.equal(farm.village.storedFood,food);
  assert.equal(farm.administrativeStatus,'integrated');
  assert.equal(client.controller,'caesar');
  assert.equal(occupied.controller,'egypt');
  assert.equal(s.world.localGovernors.italiaN,undefined);
  assert.equal(s.world.localGovernors.hispaniaN.faction,'mauretania');
  assert.equal(outside.siege.region,r.id);
});

test('the main campaign advances one round of couriers without leaking an undelivered decision',()=>{
  let s=frontier();
  const c=offer(s).conference;
  tick(s);
  s=load(s);
  assert.equal(conference(s).id,c.id);
  assert.equal(conference(s).status,'pending');
  for(const id of ['armenia','mauretania','senate']){
    assert.equal(conference(s).responses[id].remaining,1);
    assert.equal(visibleRestitution(conference(s),id),false);
  }
  unchanged(s);
});

test('a claimant retiring late in the month expires the offer before saving',()=>{
  const s=frontier(),c=offer(s).conference;
  delete s.factions.mauretania;
  lapseChangedRestitutions(s);
  assert.equal(c.status,'lapsed');
  assert.ok(validRestitutionConferences(s));
  unchanged(s);
});
