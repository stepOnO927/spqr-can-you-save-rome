import assert from 'node:assert/strict';
import test from 'node:test';
import {newHanGame,tick,moveArmy,serialize,loadHanSave} from '../han/engine.js';
import {access,civilianAccess,aiMilitary,answerProposal,declareWar,propose,relation,revokePassage,setRelation,treaty} from '../han/frontier.js';
import {tradeAccess} from '../han/silk-road.js';
import {supplyFor,marchMonths} from '../han/military.js';
import {reportedNeighbors} from '../han/experience.js';
import {advanceDate,monthIndex} from '../han/util.js';

const guest='kangju',host='sogd_samarkand';
const start=()=>newHanGame(guest,{seed:49});
const force=s=>s.armies.find(a=>a.owner===guest);
const request=s=>propose(s,guest,host,'military_access');
const reload=s=>loadHanSave(serialize(s));
const current=s=>treaty(s,'military_access',guest,host);
const status=s=>access(s,guest,host);

test('contact and passage selectors keep the reported neighbor until a new sighting',()=>{
 const s=start(),before=reportedNeighbors(s);
 assert.ok(before.includes(host));assert.ok(!before.includes('parthia'));
 s.regions.find(r=>r.id===host).owner='parthia';
 s.factions[host].defeated=true;
 assert.deepEqual(reportedNeighbors(s),before);
 s.intel[guest][host]={month:monthIndex(s),owner:'parthia',armies:[]};
 assert.ok(reportedNeighbors(s).includes('parthia'));
 assert.ok(!reportedNeighbors(s).includes(host));
});

test('a caravan or a market treaty and even excellent relations do not grant a foreign army passage or full supply',()=>{
 let s=start();
 assert.equal(status(s),false);
 assert.equal(request(s).proposal.status,'rejected');
 setRelation(s,guest,host,10);
 for(const type of ['caravan','market']){
  assert.equal(propose(s,guest,host,type).proposal.status,'accepted');
  assert.ok(tradeAccess(s,guest,host));
  assert.ok(civilianAccess(s,guest,host));
  assert.equal(status(s),false);
 }
 s=reload(s);
 setRelation(s,guest,host,90);
 const army=force(s),capacity=()=>supplyFor(s,{...army,region:host},{access:(a,b)=>access(s,a,b)}).capacity;
 const before=capacity();
 assert.equal(moveArmy(s,army.id,host).reason,'no_access');
 assert.ok(!army.move);
 const grant=request(s);
 assert.equal(grant.proposal.status,'accepted');
 assert.equal(relation(s,guest,host),90);
 assert.equal(current(s).expiresAt,monthIndex(s)+12);
 assert.equal(request(s).reason,'exists');
 assert.equal(access(s,host,guest),false);
 assert.equal(access(s,guest,'dayuan'),false);
 assert.ok(capacity()>before);
 assert.equal(moveArmy(s,army.id,host).ok,true);
 s=reload(s);
 assert.ok(status(s));assert.equal(access(s,host,guest),false);
 for(let i=0;i<12;i++)tick(s);
 assert.equal(force(s).region,host);
 assert.equal(s.regions.find(r=>r.id===host).owner,host);
 assert.equal(status(s),false);
 assert.ok(!current(s));
 assert.ok(treaty(s,'caravan',guest,host));
 assert.equal(status(reload(s)),false);
});

test('trade with an oasis cannot cross the Protectorate threshold, even in the opposite direction',()=>{
 const s=newHanGame('han',{seed:49});
 s.protectorate.oasis.shanshan.han=49;
 const guard=s.armies.find(a=>a.owner==='han'&&a.region==='dunhuang');
 assert.equal(propose(s,'han','shanshan','caravan').proposal.status,'accepted');
 assert.equal(propose(s,'han','shanshan','market').proposal.status,'accepted');
 assert.equal(s.protectorate.oasis.shanshan.han,49);
 assert.equal(moveArmy(s,guard.id,'shanshan').reason,'no_access');
 assert.ok(civilianAccess(s,'han','shanshan'));
 s.protectorate.oasis.shanshan.han=50;
 assert.ok(moveArmy(s,guard.id,'shanshan').ok);
 const reverse=newHanGame('han',{seed:49});
 reverse.protectorate.oasis.shanshan.han=49;
 const p=propose(reverse,'shanshan','han','caravan').proposal;
 assert.ok(answerProposal(reverse,p.id,true).ok);
 assert.equal(access(reverse,'han','shanshan'),false);
});

test('expiry is checked against arrival, and withdrawal of permission en route preserves the commercial pact',()=>{
 const s=start();setRelation(s,guest,host,80);
 assert.equal(propose(s,guest,host,'caravan').proposal.status,'accepted');
 assert.equal(request(s).proposal.status,'accepted');
 const army=force(s);
 while(current(s).expiresAt-monthIndex(s)>marchMonths(s,army,host))advanceDate(s);
 assert.equal(status(s),true);
 assert.equal(moveArmy(s,army.id,host).reason,'no_access');
 const copy=start();setRelation(copy,guest,host,70);
 propose(copy,guest,host,'caravan');request(copy);
 assert.ok(moveArmy(copy,force(copy).id,host).ok);
 assert.equal(revokePassage(copy,guest,host).ok,false);
 copy.player=host;
 const prior=relation(copy,guest,host);
 assert.ok(revokePassage(copy,guest,host).ok);
 assert.equal(revokePassage(copy,guest,host).ok,false);
 assert.equal(relation(copy,guest,host),prior-5);
 copy.player=guest;
 const loaded=reload(copy),order=force(loaded);
 const duration=order.move.months;
 for(let i=0;i<duration;i++)tick(loaded);
 assert.equal(order.region,guest);
 assert.ok(!order.move);
 assert.ok(treaty(loaded,'caravan',guest,host));
 assert.equal(status(loaded),false);
});

test('bad passage records do not survive import, war cancels the permit and does not reinstate it at peace',()=>{
 const s=start();setRelation(s,guest,host,80);request(s);
 for(const change of [t=>t.expiresAt++,t=>t.since++,t=>t.parties=[host,host],t=>t.parties[0]='unknown',(_,x)=>x.treaties.push({...current(x)})]){
  const x=structuredClone(s);change(current(x),x);
  assert.throws(()=>reload(x),/Invalid military passage/);
 }
 assert.ok(declareWar(s,guest,host).ok);
 assert.equal(status(s),false);assert.ok(!current(s));
 s.wars=[];assert.equal(status(s),false);
});

test('a cut-off withdrawing AI uses a recent report to request passage and marches both legs after consent',()=>{
 for(const scenario of ['absent','stale','granted','refused']){
  const s=newHanGame('han',{seed:49}),army=force(s);
  army.region='sogd_bukhara';army.withdrawing=true;
  setRelation(s,guest,host,60);
  s.intel[guest]={};
  if(scenario!=='absent')s.intel[guest][host]={owner:host,armies:[],month:monthIndex(s)-(scenario==='stale'?7:0)};
  s.player=host;
  const plan=()=>aiMilitary(s,guest,{issueMove:(a,to)=>moveArmy(s,a.id,to,{owner:guest})});
  plan();plan();
  const requests=s.proposals.filter(p=>p.type==='military_access');
  assert.ok(!army.move);
  if(['absent','stale'].includes(scenario)){assert.equal(requests.length,0);continue}
  assert.equal(requests.length,1);
  assert.equal(requests[0].status,'pending');
  assert.ok(answerProposal(s,requests[0].id,scenario==='granted').ok);
  plan();
  if(scenario==='refused'){assert.ok(!army.move);assert.equal(status(s),false);continue}
  assert.equal(army.move.to,host);
  assert.equal(army.region,'sogd_bukhara');
  for(let i=0;i<10&&army.region!==guest;i++)tick(s);
  assert.equal(army.region,guest);
  assert.equal(s.regions.find(r=>r.id===host).owner,host);
 }
});
