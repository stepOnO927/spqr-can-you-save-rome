import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, tick, sendInquiry, answerPeaceOffer, diplomacy, upgradeSave, isWar} from '../engine.js';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {transferTerritory} from '../territory.js';
import {localEntity} from '../local-polities.js';
import {canSettlePeaceTerms,proposedTitleText} from '../peace-terms.js?v=world-main-merge-1';
import {eligibleTitleAssets, titleAssetQuote, recognitionDemand} from '../peace-titles.js';
import {syncPeaceLetters,receivedMail} from '../epistulae.js';

test('a peace letter can request only title to a place already controlled by its sender', () => {
  const state = newGame('caesar');
  const asset = {kind: 'theater', id: 'italiaN'};
  assert.equal(titleAssetQuote(state, 'caesar', 'senate', asset).ok, false);
  transferTerritory(state, 'italiaN', 'caesar');
  assert.equal(titleAssetQuote(state, 'caesar', 'senate', asset).ok, true);
  assert.ok(eligibleTitleAssets(state, 'caesar', 'senate').some(place => place.id === asset.id));
  assert.equal(sendInquiry(state, 'caesar', 'senate', 'peace', {titleAsset: asset}).ok, true);
  const letter = state.inquiries[0];
  assert.deepEqual(letter.titleAsset, asset);
  assert.equal(state.regions.find(place => place.id === asset.id).legalSovereign, 'senate');
  assert.equal(diplomacy(state, 'caesar', 'senate', 'peace', {acceptedByPlayer: true, titleAsset: letter.titleAsset}), true);
  const place = state.regions.find(region => region.id === asset.id);
  assert.equal(place.legalSovereign, 'caesar');
  assert.equal(place.owner, 'caesar');
  assert.equal(place.titleTreaty.from, 'senate');
  assert.equal(state.world.territorialSettlements.length, 1);
  assert.equal(state.wars.some(pair => pair.includes('caesar') && pair.includes('senate')), false);
});

test('a delivered recognition cannot survive a recapture or a new court during the return trip',()=>{
 for(const change of ['recapture','succession']){
  let s=newGame('senate');s.seed=1;
  transferTerritory(s,'italiaN','caesar');
  const asset={kind:'theater',id:'italiaN'};
  assert.ok(sendInquiry(s,'caesar','senate','peace',{titleAsset:asset}).ok);
  tick(s);
  assert.ok(answerPeaceOffer(s,'caesar','accept').ok);
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  const letter=s.inquiries.find(l=>l.titleAsset);
  assert.ok(canSettlePeaceTerms(s,letter));
  if(change==='recapture'){
   transferTerritory(s,'italiaN','senate','restoration');
   transferTerritory(s,'italiaN','caesar');
  }else (s.world.dynasticGenerations||={}).caesar=1;
  assert.equal(canSettlePeaceTerms(s,letter),false);
  tick(s);
  assert.equal(letter.peaceSettlement,'not_concluded');
  assert.equal(s.regions.find(r=>r.id==='italiaN').legalSovereign,'senate');
  assert.ok(isWar(s,'caesar','senate'));
 }
});

test('recognition tracks town control separately and preserves legacy letters',()=>{
 const s=newGame('caesar'),town=localEntity(s,'ariminum');
 Object.assign(town,{controller:'caesar',militaryOccupier:'caesar',administrativeStatus:'occupied'});
 const titleAsset={kind:'local',id:town.id};
 assert.ok(sendInquiry(s,'caesar','senate','peace',{titleAsset}).ok);
 const letter=s.inquiries[0];
 assert.match(proposedTitleText(s,titleAsset,'zh'),/法理归属.*城镇/);
 assert.match(proposedTitleText(s,titleAsset,'en'),/title.*town/);
 transferTerritory(s,'italiaN','caesar');
 assert.ok(canSettlePeaceTerms(s,letter));
 town.controlRevision=(town.controlRevision||0)+2;
 assert.equal(canSettlePeaceTerms(s,letter),false);
 delete letter.titleBasis;
 assert.ok(canSettlePeaceTerms(s,letter));
});

function administeredFront(){
 const s=newGame('egypt');s.month=11;s.difficulty='expert';
 transferTerritory(s,'narbo','senate');
 Object.assign(s.regions.find(r=>r.id==='narbo'),{loyalty:68,controlSince:{year:-49,month:2},administrativeStatus:'administered'});
 Object.assign(s.armies.find(a=>a.owner==='senate'),{region:'narbo',men:16000,provisions:90});
 return s;
}

test('the annual AI review sends a real title demand without surrendering the occupied region',()=>{
 const s=administeredFront();
 tick(s);
 const letter=s.inquiries.find(l=>l.titleAsset);
 assert.equal(letter.actor,'senate');assert.equal(letter.target,'caesar');
 assert.deepEqual(letter.titleAsset,{kind:'theater',id:'narbo'});
 assert.equal(letter.status,'pending');
 assert.equal(letter.peaceTerms,undefined);
 assert.ok(isWar(s,'senate','caesar'));
 const r=s.regions.find(r=>r.id==='narbo');
 assert.equal(r.owner,'senate');assert.equal(r.legalSovereign,'caesar');
 assert.equal(r.administrativeStatus,'administered');
 assert.ok(canSettlePeaceTerms(s,letter));
});

test('recognition demands respect local administration, time, garrison, cores and a two-year respite',()=>{
 const s=administeredFront(),demand=()=>recognitionDemand(s,'senate','caesar');
 const r=s.regions.find(r=>r.id==='narbo'),a=s.armies.find(a=>a.owner==='senate'&&a.region==='narbo');
 assert.equal(demand().id,'narbo');
 for(const [obj,k,val] of [[r,'administrativeStatus','occupied'],[r,'loyalty',39],[r,'controlSince',{year:-49,month:6}],
  [a,'men',999],[a,'move',{to:'gaul'}],[a,'siege',{region:r.id}],[r,'id','cisalpine'],[r,'legalSovereign','egypt'],[s,'difficulty','standard']]){
  const old=obj[k];obj[k]=val;assert.equal(demand(),null,k);obj[k]=old;
 }
 s.inquiries=[{actor:'senate',target:'caesar',subject:'peace',titleAsset:demand(),sentYear:-50,sentMonth:1,status:'refused'}];
 assert.equal(demand(),null);
 s.year=-48;s.month=1;
 assert.equal(demand().id,'narbo');
});

test('a title demand uses reported seats even when actual enemy control differs',()=>{
 const s=administeredFront();
 const seats=s.regions.filter(r=>r.owner==='caesar');
 for(const r of seats)r.owner='parthia';
 assert.equal(recognitionDemand(s,'senate','caesar').id,'narbo');
 for(const r of seats){
  r.owner='caesar';
  s.controlKnowledge.senate[r.id]={owner:'parthia',year:s.year,month:s.month};
 }
 assert.equal(recognitionDemand(s,'senate','caesar'),null);
});

test('an earlier war without an eligible demand cannot monopolize the yearly council',()=>{
 const s=administeredFront();
 s.wars.unshift(['senate','armenia']);
 tick(s);
 assert.deepEqual(s.inquiries.filter(l=>l.titleAsset).map(l=>[l.target,l.titleAsset.id]),[['caesar','narbo']]);
});

test('an unattended campaign negotiates title to Hecatompylos across a save without scripting wars or captures',()=>{
 const seed=3;
 let s=configureStartingDifficulty(newGame('egypt',{seed}),'expert',false,{localSeed:seed});
 const place=()=>s.regions.find(r=>r.id==='hecatompylos');
 const agreements=()=>s.world.territorialSettlements?.filter(x=>x.asset.id===place().id)??[];
 const offers=()=>s.inquiries?.filter(l=>l.actor==='senate'&&l.target==='parthia'&&l.titleAsset?.id===place().id)??[];
 const restore=()=>{
  const copy=JSON.parse(JSON.stringify(s));
  assert.ok(validPlayableCampaign(copy));
  s=upgradeSave(copy);
 };
 for(let month=1;month<=76;month++){
  tick(s);
  if(month%24===0)restore();
  if(month<71)continue;
  assert.equal(offers().length,1);
  assert.equal(place().owner,'senate');
  assert.equal(offers()[0].titleBasis.controlRevision,place().controlRevision);
  if(month<76){
   assert.equal(offers()[0].status,'pending');
   assert.equal(place().legalSovereign,'parthia');
   assert.equal(place().administrativeStatus,'administered');
   assert.ok(isWar(s,'senate','parthia'));
   assert.equal(agreements().length,0);
  }
 }
 assert.equal(offers()[0].peaceSettlement,'concluded');
 restore();
 assert.equal(agreements().length,1);
 assert.equal(agreements()[0].from,'parthia');
 assert.equal(agreements()[0].to,'senate');
 assert.equal(place().owner,'senate');
 assert.equal(place().legalSovereign,'senate');
 assert.equal(place().administrativeStatus,'integrated');
 assert.equal(place().militaryOccupier,null);
 assert.equal(isWar(s,'senate','parthia'),false);
});

test('a treaty can recognize a town separately from its host theater', () => {
  const state = newGame('caesar'), town = localEntity(state, 'ariminum');
  town.controller = 'caesar'; town.militaryOccupier = 'caesar'; town.administrativeStatus = 'occupied';
  assert.equal(diplomacy(state, 'caesar', 'senate', 'peace', {acceptedByPlayer: true, titleAsset: {kind: 'local', id: town.id}}), true);
  assert.equal(town.legalSovereign, 'caesar');
  assert.equal(state.regions.find(region => region.id === 'italiaN').legalSovereign, 'senate');
  assert.equal(state.regions.find(region => region.id === 'italiaN').owner, 'senate');
});

test('a stale territorial term cannot settle a war or grant title', () => {
  const state = newGame('caesar'), asset = {kind: 'theater', id: 'italiaN'};
  transferTerritory(state, asset.id, 'caesar');
  assert.equal(sendInquiry(state, 'caesar', 'senate', 'peace', {titleAsset: asset}).ok, true);
  transferTerritory(state, asset.id, 'senate', 'restoration');
  assert.equal(diplomacy(state, 'caesar', 'senate', 'peace', {acceptedByPlayer: true, titleAsset: asset}), false);
  assert.equal(state.regions.find(region => region.id === asset.id).legalSovereign, 'senate');
  assert.equal(state.wars.some(pair => pair.includes('caesar') && pair.includes('senate')), true);
});

test('a player-accepted title term takes effect only after the courier returns', () => {
  const state = newGame('senate'), asset = {kind: 'theater', id: 'italiaN'};
  transferTerritory(state, asset.id, 'caesar');
  state.seed = 1;
  assert.equal(sendInquiry(state, 'caesar', 'senate', 'peace', {titleAsset: asset}).ok, true);
  tick(state);
  const letter = state.inquiries.find(item => item.actor === 'caesar' && item.subject === 'peace');
  assert.equal(letter.status, 'awaiting_decision');
  syncPeaceLetters(state);
  assert.match(receivedMail(state).find(mail=>mail.id===letter.mailId).body[1],/意大利北部.*法理归属.*回信送达前/);
  assert.equal(state.regions.find(place => place.id === asset.id).legalSovereign, 'senate');
  assert.equal(answerPeaceOffer(state, 'caesar', 'accept').ok, true);
  assert.equal(state.regions.find(place => place.id === asset.id).legalSovereign, 'senate');
  tick(state);
  assert.equal(letter.status, 'answered');
  assert.equal(state.regions.find(place => place.id === asset.id).legalSovereign, 'caesar');
});
