import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave,startExpedition} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {activeAgreement,proposeAgreement} from '../agreements.js?v=world-main-merge-1';
import {planRoutes} from '../route-planner.js';
import {localContactQuote,offerLocalContact,localEntity,advanceLocalTrade,advanceLocalEntities} from '../local-polities.js';
import {localDiscoveryLevel,localRulerKnown} from '../local-discovery.js?v=world-main-merge-1';
import {inviteMarketClerk,marketHireQuote} from '../local-market-hire.js';
import {officeCandidates,appointOffice} from '../office-system.js?v=world-main-merge-1';
import {initializeCursus} from '../cursus-honorum.js?v=world-main-merge-1';
import {localCareerPortraitUrl} from '../local-ruler-portrait.js';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';
import {MARCH_CONFIG} from '../march-geography.js';

const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
const start=(actor,seed)=>configureStartingDifficulty(newGame(actor,{eurasia:true,seed}),'expert',false,{localSeed:seed});
const army=(s,id)=>s.armies.find(a=>a.id===id);
const now=s=>s.year*12+s.month;
function grant(s,court){
 const permittedTerritories=s.regions.filter(r=>r.owner===court).map(r=>r.id);
 const access={permittedParty:s.player,permittedTerritories};
 assert.ok(proposeAgreement(s,s.player,court,'military_access',{access}).ok);
}
function approach(s,id,kind){
 const e=localEntity(s,id);
 for(let i=0;i<7&&['busy','cooldown'].includes(localContactQuote(s,id,s.player,kind).reason);i++)tick(s);
 const q=localContactQuote(s,id,s.player,kind),cash=s.factions[s.player].treasury;
 assert.ok(q.ok,kind+' '+q.reason);
 assert.ok(offerLocalContact(s,id,s.player,kind).ok);
 assert.equal(s.factions[s.player].treasury,cash-q.cost);
 assert.equal(e.pending.actor,s.player);
 for(let i=0;i<5&&e.pending;i++)tick(s);
 assert.equal(e.lastOutcome.proposal,kind);
 return e.lastOutcome.accepted;
}

function discover(seed){
 let s=start('senate',seed);
 const id='generated:media',before=localEntity(s,id);
 // An established Roman theater and favorable Parthian relations. No local
 // reports, agreements, store changes or local decision rolls injected.
 army(s,'italy').region='syria';
 assert.equal(s.regions.find(r=>r.id==='syria').owner,'senate');
 assert.equal(localDiscoveryLevel(s,'senate',id),0);
 assert.equal(marketHireQuote(s,id).reason,'unknown');
 s.relations['parthia:senate']=70;
 grant(s,'parthia');
 const route=planRoutes(s,'italy','media').recommended;
 assert.deepEqual(route.nodes,['syria','parthia','media']);
 assert.ok(startExpedition(s,'italy',route.nodes).ok);
 for(let i=0;i<20&&army(s,'italy').move;i++)tick(s);
 assert.equal(army(s,'italy').region,'media');
 assert.equal(localEntity(s,id),before);
 assert.equal(localDiscoveryLevel(s,'senate',id),4);
 s=reload(s);
 const e=localEntity(s,id);
 assert.ok(localRulerKnown(s,'senate',e));
 assert.deepEqual(e.ruler,before.ruler);
 assert.equal(e.legalSovereign,id);
 assert.equal(approach(s,id,'trade'),true);
 assert.equal(approach(s,id,'access'),true);
 assert.equal(e.lastTrade.armyId,'italy');
 assert.ok(e.marketHire.contacts.senate<=now(s));
 return s;
}

test('a Roman column discovers a tribal court, earns an introduction and appoints its nominee after the journey',()=>{
 let s=discover(22);
 const id='generated:media',before=localEntity(s,id);
 const cash=s.factions.senate.treasury,q=marketHireQuote(s,id);
 assert.equal(before.type,'tribe');
 assert.deepEqual(q.route,['media','parthia','syria']);
 assert.equal(q.months,6);assert.equal(q.cost,12);
 assert.ok(!('ambition' in q.clerk));
 assert.ok(inviteMarketClerk(s,id).ok);
 assert.equal(inviteMarketClerk(s,id).reason,'travel');
 assert.equal(s.factions.senate.treasury,cash-q.cost);
 for(let i=0;i<q.months;i++){
  assert.equal(marketHireQuote(s,id).remaining,q.months-i);
  tick(s);
  if(i===1)s=reload(s);
 }
 s=reload(s);
 const e=localEntity(s,id),person=e.marketHire.personId;
 assert.equal(e.marketHire.replies.senate.outcome,'accepted');
 assert.equal(e.controller,id);assert.equal(e.legalSovereign,id);
 assert.deepEqual(e.ruler,before.ruler);
 assert.equal(s.regions.find(r=>r.id==='media').owner,'parthia');
 assert.equal(s.world.characters[person].location,'syria');
 assert.deepEqual(s.world.dynasties.catalog[person].name,q.clerk.name);
 assert.equal(initializeCursus(s).talents.filter(t=>t.id===person).length,1);
 assert.ok(localCareerPortraitUrl(s,person));
 assert.equal(localCareerPortraitUrl(s,person,'parthia'),null);
 assert.ok(officeCandidates(s,'senate','administration').includes(person));
 assert.ok(appointOffice(s,'administration',person).ok);
 s=reload(s);
 assert.equal(s.world.offices.senate.administration,person);
 assert.equal(inviteMarketClerk(s,id).reason,'recruited');
 assert.deepEqual(inspectState(s),[]);
});

test('a microstate may refuse a paid invitation and the answer survives a reload',()=>{
 let s=discover(5);
 const id='generated:media';
 assert.equal(localEntity(s,id).type,'microstate');
 const q=inviteMarketClerk(s,id);assert.ok(q.ok);
 for(let i=0;i<q.months;i++)tick(s);
 s=reload(s);
 const book=localEntity(s,id).marketHire;
 assert.equal(book.replies.senate.outcome,'refused');
 assert.ok(!book.personId);
 assert.deepEqual(inviteMarketClerk(s,id),{ok:false,reason:'cooldown',remaining:12});
 assert.deepEqual(inspectState(s),[]);
});

test('a one-month closure interrupts the escort without premature disclosure or a free replacement',()=>{
 let s=discover(22);
 const id='generated:media',q=inviteMarketClerk(s,id);
 assert.ok(q.ok);
 const policy=s.borderPolicies.parthia.civilian;
 s.borderPolicies.parthia.civilian='closed';
 tick(s);
 assert.deepEqual(marketHireQuote(s,id),{ok:false,reason:'travel',remaining:q.months-1});
 s=reload(s);s.borderPolicies.parthia.civilian=policy;
 for(let i=1;i<q.months;i++)tick(s);
 const b=localEntity(s,id).marketHire;
 assert.equal(b.replies.senate.outcome,'interrupted');
 assert.ok(!b.personId);
 assert.deepEqual(inspectState(s),[]);
});

test('remote agreements supply only a lawful stationary column with spare carrying capacity',()=>{
 const s=start('senate',22),id='generated:media',e=localEntity(s,id),a=army(s,'italy');
 a.region='media';s.month=3;s.relations['parthia:senate']=70;
 e.tradeRights={senate:now(s)+24};e.food=30;
 const budget=s.factions.senate,food=budget.food;
 a.provisions=0;advanceLocalTrade(s);
 assert.equal(e.food,30);
 grant(s,'parthia');
 const cash=budget.treasury;
 const cap=Math.ceil(a.men/1000*MARCH_CONFIG.provisionCapacityPerThousand);
 s.month=6;a.provisions=cap-1;advanceLocalTrade(s);
 assert.equal(e.food,30);
 s.month=9;a.provisions=0;a.move={to:'parthia'};advanceLocalTrade(s);
 assert.equal(e.food,30);
 s.month=12;a.move=null;advanceLocalTrade(s);advanceLocalTrade(s);
 assert.equal(e.food,28);assert.equal(a.provisions,2);
 assert.equal(budget.food,food);assert.equal(budget.treasury,cash-3);
});

test('a signed compact alone cannot generate a clerk, an expired grant cannot pay for an escort and a forged mission is reported',()=>{
 const s=start('caesar',1),id='generated:narbo',e=localEntity(s,id);
 e.tradeRights={caesar:now(s)+24};e.access={caesar:now(s)+24};
 assert.equal(inviteMarketClerk(s,id).reason,'delivery');
 assert.equal(localEntity(reload(s),id).marketHire,undefined);
 s.month=3;advanceLocalTrade(s);
 e.access.caesar=now(s)+2;
 assert.equal(inviteMarketClerk(s,id).reason,'expiring');
 e.access.caesar=now(s)+20;
 const q=inviteMarketClerk(s,id);assert.ok(q.ok);
 advanceLocalEntities(s);
 assert.equal(e.marketHire.mission.remaining,2);
 e.marketHire.mission.route.push('hanGuanzhong');
 assert.ok(inspectState(s).some(f=>f.code==='invalid-market-hire'));
});

test('Han reaches a previously unknown oasis community, trades and respects its refusal of access and protection',()=>{
 let s=start('han',3);
 const id='generated:merv',unit='hanHexiGarrison',courts=['shanshan','qiemo','yutian','shache','puli','yuezhi','parthia'];
 assert.equal(localDiscoveryLevel(s,'han',id),0);
 const leader=localEntity(s,id).ruler.id;
 for(const c of courts){s.relations[['han',c].sort().join(':')]=70;grant(s,c)}
 const plan=planRoutes(s,unit,'merv').recommended;
 assert.ok(startExpedition(s,unit,plan.nodes).ok);
 for(let i=0;i<62&&army(s,unit).region!=='merv';i++){
  if(!army(s,unit).move&&army(s,unit).expedition.reason==='permission'){
   for(const c of courts)if(!activeAgreement(s,'han',c,'military_access'))grant(s,c);
  }
  tick(s);
 }
 assert.equal(army(s,unit).region,'merv');
 s=reload(s);
 assert.equal(localEntity(s,id).ruler.id,leader);
 assert.equal(localDiscoveryLevel(s,'han',id),4);
 assert.equal(approach(s,id,'trade'),true);
 assert.equal(approach(s,id,'access'),false);
 assert.equal(approach(s,id,'protectorate'),false);
 s=reload(s);
 assert.equal(localEntity(s,id).lastTrade.armyId,unit);
 assert.equal(localEntity(s,id).controller,id);
 assert.equal(inviteMarketClerk(s,id).reason,'passage');
 assert.deepEqual(inspectState(s),[]);
});
