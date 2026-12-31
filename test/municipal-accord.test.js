import {order} from '../living.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,sendInquiry,answerPeaceOffer,diplomacy,upgradeSave,tick,replyToLetter} from '../engine.js?v=world-main-merge-1';
import {transferTerritory} from '../territory.js';
import {proposeMunicipalAccord,municipalQuote,advanceMunicipalAccords,validMunicipalAccords,considerMunicipalAccord} from '../municipal-accord.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {sendLetter,receivedMail} from '../epistulae.js?v=world-main-merge-1';
import {localEntityRevenue} from '../local-polities.js?v=world-main-merge-1';
function city(s){const r=s.regions.find(r=>r.id==='italiaN');return {s,r,t:r.localEntities.find(t=>t.id==='ariminum'),f:s.factions.caesar,g:s.factions.senate}}
function setup(player='caesar'){
 const s=newGame(player,{seed:13}),{r,t}=city(s);transferTerritory(s,r.id,'caesar');
 diplomacy(s,'caesar','senate','peace',{acceptedByPlayer:true,titleAsset:{kind:'theater',id:r.id}});
 t.seed=1;r.loyalty=68;
 return city(s);
}
const restored=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
function step(s,n=1){for(let i=0;i<n;++i){if(++s.month>12){s.month=1;s.year++}advanceMunicipalAccords(s,sendLetter)}}
const offer=(s,r,t)=>proposeMunicipalAccord(s,r,t,'caesar');
const vote=s=>receivedMail(s).find(m=>m.context?.kind==='municipal_vote');
test('a first paid municipal order opens the district ledger in either view, a failed order never enrolls the player',()=>{
 for(const action of ['accord','relief']){
  let s=newGame('caesar',{seed:13});
  const params={id:'italiaN',townId:'ariminum'};
  assert.equal(order(s,action,params),false);assert.equal(s.living,undefined);
  transferTerritory(s,params.id,'caesar');
  if(action==='accord')assert.ok(diplomacy(s,'caesar','senate','peace',{acceptedByPlayer:true,titleAsset:{kind:'theater',id:params.id}}));
  const f=s.factions.caesar,cash=f.treasury,food=f.food;
  assert.equal(order(s,action,{...params,townId:'utica'}),false);assert.equal(s.living,undefined);
  assert.ok(order(s,action,params));assert.equal(order(s,action,params),false);
  assert.equal(f.treasury,cash-(action==='accord'?14:2));assert.equal(f.food,food-4);
  assert.equal(s.living.news.length,1);assert.match(s.living.news[0].zh,/阿里米努姆/);
  s=restored(s);
  const keys=['treasury','food','manpower'],before=keys.map(k=>s.factions.caesar[k]);
  tick(s);s=restored(s);
  assert.deepEqual(s.living.change,keys.map((k,i)=>Math.round(s.factions.caesar[k]-before[i])));
 }
});

test('a district treaty needs separate votes, pays both recipients, retains the militia and leaves the next council free',()=>{
 const {s,r,t,f,g}=setup(),next=r.localEntities.find(x=>x.id==='iguvium');
 const old=[f.treasury,f.food,g.treasury,t.treasury,t.food,t.militia],income=localEntityRevenue(s,'caesar');
 t.seed=31;
 assert.equal(t.controller,'senate');
 assert.ok(offer(s,r,t).ok);
 assert.deepEqual([f.treasury,f.food],[old[0]-14,old[1]-4]);
 assert.equal(offer(s,r,t).reason,'pending');
 assert.equal(offer(s,r,next).reason,'district_busy');
 for(const p of ['council','outbound','outbound','return','return']){
  step(s);assert.equal(t.municipalAccord.phase,p);
  assert.ok(validPlayableCampaign(s));assert.ok(validMunicipalAccords(restored(s)));
  assert.equal(t.controller,'senate');assert.equal(t.legalSovereign,'senate');
  assert.equal(g.treasury,old[2]);
 }
 step(s);advanceMunicipalAccords(s,sendLetter);
 assert.equal(t.municipalAccord.phase,'concluded');
 assert.deepEqual([f.treasury,f.food,g.treasury,t.treasury,t.food,t.militia],
  [old[0]-14,old[1]-4,old[2]+8,old[3]+4,old[4]+4,old[5]]);
 assert.deepEqual([t.controller,t.legalSovereign,t.militaryOccupier,t.administrativeStatus],['caesar','caesar',null,'integrated']);
 assert.equal(localEntityRevenue(s,'caesar'),income+2);
 assert.equal(s.world.territorialSettlements.length,2);
 assert.deepEqual(s.world.territorialSettlements.at(-1).signatories,['caesar','senate','ariminum']);
 assert.equal(next.controller,'senate');assert.equal(next.legalSovereign,'senate');
 assert.ok(municipalQuote(s,r,next).ok);
 const copy=restored(s);
 assert.equal(receivedMail(copy).filter(x=>x.context?.kind==='municipal_result').length,1);
 assert.equal(city(copy).t.controller,'caesar');
 assert.ok(validPlayableCampaign(copy));
});
test('a real peace courier prompts a funded AI request and never speaks for the player or the second town',()=>{
 let s=newGame('senate',{seed:13});
 transferTerritory(s,'italiaN','caesar');s.seed=1;
 assert.ok(sendInquiry(s,'caesar','senate','peace',{titleAsset:{kind:'theater',id:'italiaN'}}).ok);
 for(let i=1;i<=8;i++){
  tick(s);assert.ok(validPlayableCampaign(s));s=restored(s);
  const {r,t}=city(s);
  if(i===1)assert.ok(answerPeaceOffer(s,'caesar','accept').ok);
  assert.equal(r.legalSovereign,i<2?'senate':'caesar');
  assert.equal(t.legalSovereign,i<8?'senate':'caesar');
  assert.equal(r.localEntities.find(x=>x.id==='iguvium').legalSovereign,'senate');
  if(i===2)assert.equal(t.municipalAccord.phase,'council');
  if(i===6){
   assert.equal(t.municipalAccord.phase,'decision');
   assert.ok(replyToLetter(s,vote(s).id,'accept',{}).ok);
  }
 }
 assert.equal(s.world.territorialSettlements.length,2);
});
test('a lawful theater, a surviving sovereign, peace, local authority and actual reserves are required',()=>{
 for(const change of [
  ({r})=>delete r.titleTreaty,({r})=>r.titleTreaty.from='egypt',({r})=>r.legalSovereign='senate',
  ({r})=>r.administrativeStatus='occupied',({s})=>s.wars.push(['caesar','senate']),
  ({s})=>s.regions.forEach(x=>{if(x.owner==='senate')x.owner='egypt'}),
  ({t})=>t.controller='egypt',({t})=>t.siege={},({t})=>t.foothold={owner:'egypt'},
  ({t})=>t.pending={},({t})=>t.administrationProject={},({f})=>f.treasury=13,({f})=>f.food=3
 ]){
  const x=setup();change(x);const before=JSON.stringify(x.s);
  assert.equal(offer(x.s,x.r,x.t).ok,false);assert.equal(JSON.stringify(x.s),before);
 }
});
test('a council refusal, sovereign refusal or missing reply returns the reserve once and enforces a cooling period',()=>{
 for(const [seed,outcome] of [[1450,'council_refused'],[1,'refused'],[8,'unanswered']]){
  const {s,r,t,f,g}=setup(),before=[f.treasury,f.food,g.treasury,t.treasury,t.food];
  t.seed=seed;assert.ok(offer(s,r,t).ok);step(s,6);
  const copy=restored(s),x=city(copy);advanceMunicipalAccords(copy,sendLetter);
  assert.equal(x.t.municipalAccord.phase,outcome);
  assert.deepEqual([x.f.treasury+2,x.f.food,x.g.treasury,x.t.treasury,x.t.food],before);
  assert.equal(x.t.controller,'senate');assert.equal(copy.world.territorialSettlements.length,1);
  const q=municipalQuote(copy,x.r,x.t);assert.equal(q.reason,'cooldown');
  step(copy,q.months);assert.ok(municipalQuote(copy,x.r,x.t).ok);
 }
});
test('recapture, succession, renewed war, changed title, siege or defection void even a sealed acceptance',()=>{
 for(const change of [
  ({s,r})=>{transferTerritory(s,r.id,'senate');transferTerritory(s,r.id,'caesar')},
  ({s})=>s.world.dynasticGenerations={senate:1},({s})=>s.world.dynasticGenerations={caesar:1},
  ({s})=>s.world.warGenerations={'caesar:senate':1},({s})=>s.wars.push(['senate','caesar']),
  ({t})=>t.legalSovereign='egypt',({t})=>t.siege={actor:'egypt'},({t})=>t.controller='egypt'
 ]){
  const x=setup(),{s,r,t,f}=x,old=[f.treasury,f.food];t.seed=31;
  assert.ok(offer(s,r,t).ok);step(s,5);assert.equal(t.municipalAccord.decision,'accept');
  change(x);advanceMunicipalAccords(s,sendLetter,{reconcileOnly:true});
  assert.equal(t.municipalAccord.phase,'lapsed');step(s,2);
  assert.deepEqual([f.treasury+2,f.food],old);assert.equal(s.world.territorialSettlements.length,1);
 }
});
test('an AI court can send the same funded municipal proposal to the player, who can veto, accept or let it expire',()=>{
 for(const choice of ['accept','refuse','timeout']){
  const x=setup('senate'),{s,t,r,f}=x;
  f.treasury=37;f.food=24;
  assert.equal(considerMunicipalAccord(s,'caesar'),false);
  f.treasury=38;
  assert.ok(considerMunicipalAccord(s,'caesar'));assert.equal(f.treasury,24);
  assert.equal(considerMunicipalAccord(s,'caesar'),false);
  step(s,3);assert.equal(vote(s),undefined);step(s);
  const copy=restored(s),letter=vote(copy);assert.ok(letter);
  assert.match(letter.body[0],/Ariminum/);assert.match(letter.body[1],/8 金/);
  assert.deepEqual(letter.options,['accept','refuse']);
  if(choice==='timeout')step(copy,6);
  else{
   assert.ok(replyToLetter(copy,letter.id,choice,{}).ok);
   assert.equal(replyToLetter(copy,letter.id,'accept',{}).ok,false);
   step(copy);assert.equal(city(copy).t.controller,'senate');
   assert.ok(validPlayableCampaign(copy));
  }
  const final=restored(copy);step(final);
  assert.equal(city(final).t.municipalAccord.phase,{accept:'concluded',refuse:'refused',timeout:'unanswered'}[choice]);
  assert.equal(city(final).t.controller,choice==='accept'?'caesar':'senate');
  assert.equal(replyToLetter(final,letter.id,'accept',{}).ok,false);
 }
});
test('malformed proposals, stolen mail and unbacked ratifications cannot be imported',()=>{
 const {s,r,t}=setup('senate');offer(s,r,t);step(s,4);
 for(const bad of [{town:'iguvium'},{district:'roma'},{mailId:'mail:12345678'},{sent:88},{treaty:42},{holder:'egypt'},{decision:'accept'},{phase:'return'}, {phase:'concluded',closed:-583}]){
  const copy=structuredClone(s);Object.assign(city(copy).t.municipalAccord,bad);
  assert.equal(validPlayableCampaign(copy),false);
  assert.throws(()=>upgradeSave(copy),/municipal accord/);
 }
 const m=vote(s);m.context.polityId='iguvium';
 assert.equal(replyToLetter(s,m.id,'accept',{}).ok,false);
 assert.equal(validMunicipalAccords(s),false);
});
test('ordinary monthly orders and annual boundary preserve the decision and avoid double payment on reload',()=>{
 let {s,r,t}=setup('senate');
 s.month=10;
 assert.ok(offer(s,r,t).ok);
 for(let m=1;m<=6;m++){
  tick(s);assert.ok(validPlayableCampaign(s));s=restored(s);
  if(m===4)assert.ok(replyToLetter(s,vote(s).id,'accept',{}).ok);
  assert.equal(city(s).t.controller,m===6?'caesar':'senate');
 }
 assert.equal(s.year,-48);
 assert.equal(s.world.territorialSettlements.filter(x=>x.kind==='municipal_accord').length,1);
});
