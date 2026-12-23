import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave,previewMarch,startExpedition,region,moveArmy,resumeExpedition,sendInquiry} from '../engine.js?v=world-main-merge-1';
import {inspectState} from '../inspector-diagnostics.js';
import {planRoutes} from '../route-planner.js';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {activeAgreement,proposeAgreement} from '../agreements.js?v=world-main-merge-1';
import {SOUTHERN_COURTS,SOUTHERN_ROAD} from '../southern-route.js';
import {quoteTrade,placeTradeOrder} from '../trade-markets.js?v=world-main-merge-1';
import {newScenario} from '../scenarios.js';

const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
const campaign=player=>configureStartingDifficulty(newGame(player,{eurasia:true,seed:1}),'standard',false,{localSeed:1});
function grant(s,court){
 const actor=s.player;
 s.relations[[actor,court].sort().join(':')]=70;
 const permittedTerritories=s.regions.filter(r=>r.owner===court).map(r=>r.id);
 const p=proposeAgreement(s,actor,court,'military_access',{access:{permittedParty:actor,permittedTerritories}});
 assert.equal(p.ok,true,court);
 return p.agreement;
}

test('Southern Route is opt-in, with reproducible courts and independent commanders',()=>{
 for(const [player,count] of [['caesar',28],['han',33]]){
  const classic=reload(newGame(player));
  assert.equal(classic.regions.length,count);
  assert.ok(!classic.factions.puli&&!classic.eurasia);
  assert.equal(sendInquiry(classic,player,'puli').ok,false);
 }
 const start=seed=>newScenario('eurasia','caesar',{seed});
 const s=start(13);
 assert.equal(s.regions.length,38);
 assert.ok(s.world.leadership.han.length&&!s.hanWorld);
 const signature=state=>SOUTHERN_COURTS.map(({id,seat})=>{
  const unit=state.armies.find(a=>a.id===id+'Guard');
  assert.equal(unit.region,seat);
  assert.equal(unit.owner,region(state,seat).owner);
  assert.notEqual(unit.characterId,state.world.leadership[id][0]);
  return [unit.commander,unit.men];
 });
 assert.deepEqual(signature(s),signature(start(13)));
 assert.notDeepEqual(signature(s),signature(start(14)));
 assert.deepEqual(signature(reload(s)),signature(s));
 assert.ok(sendInquiry(s,'caesar','puli').ok);
 assert.ok(s.inquiries[0].remaining>5);
 assert.deepEqual(inspectState(s),[]);
});

test('Pamir snow is paid for, does not advance distance and survives a winter save',()=>{
 let s=campaign('parthia'),a=s.armies.find(a=>a.id==='parthiaarmy');
 a.region='bactra';s.month=8;
 assert.equal(previewMarch(s,a.id,'puli').reason,'peace');
 for(const c of SOUTHERN_COURTS)grant(s,c.id);
 const quote=previewMarch(s,a.id,'puli');
 assert.deepEqual([quote.km,quote.winterWait,quote.months],[743,3,11]);
 assert.deepEqual(quote.frontierCost,{food:8,treasury:6});
 const leg=planRoutes(s,a.id,'shache').recommended.brief.marchSupply.legs[0];
 assert.deepEqual([leg.months,leg.winterWait,leg.food],[quote.months,3,quote.provisionCost]);
 assert.ok(moveArmy(s,a.id,'puli').ok);
 for(let i=1;i<=quote.months;i++){
  const progress=a.move.progress,remaining=a.move.remaining;
  tick(s);
  if([12,1,2].includes(s.month)){
   assert.equal(a.move.blocked,'snow');
   assert.equal(a.move.progress,progress);
   assert.equal(a.move.remaining,remaining-1);
   if(s.month===1){s=reload(s);a=s.armies.find(a=>a.id==='parthiaarmy')}
  }else if(i<quote.months)assert.ok(a.move.progress>progress);
  assert.equal(a.region,i===quote.months?'puli':'bactra');
 }
 assert.equal(region(s,'puli').owner,'puli');
 assert.ok(a.men>0&&a.men<4200);
 assert.deepEqual(inspectState(s),[]);
});

test('an expiring pass cannot cover the winter months and rejection spends nothing',()=>{
 const s=campaign('parthia'),a=s.armies.find(a=>a.id==='parthiaarmy');
 a.region='bactra';s.month=8;
 grant(s,'yuezhi');const permit=grant(s,'puli');
 permit.expiresAt=s.year*12+s.month+10;
 const before=structuredClone(s);
 const plan=planRoutes(s,a.id,'puli').recommended;
 assert.equal(plan.status,'expiring');
 assert.equal(startExpedition(s,a.id,plan.nodes).ok,false);
 assert.deepEqual(s,before);
});

test('a delayed Roman column halts before losing permission, then needs the entire supply chain',()=>{
 const s=campaign('senate'),a=s.armies.find(a=>a.id==='italy');
 a.region='syria';
 for(const court of ['parthia',...SOUTHERN_COURTS.map(c=>c.id),'shanshan','han'])grant(s,court);
 const plan=planRoutes(s,a.id,'shache').recommended;
 assert.deepEqual(plan.nodes,['syria','parthia','media','hecatompylos','aria',...SOUTHERN_ROAD.slice(0,4)]);
 assert.ok(startExpedition(s,a.id,plan.nodes).ok);
 const stops=[a.region];
 for(let i=0;i<45&&a.move;i++){
  tick(s);
  if(a.region!==stops.at(-1))stops.push(a.region);
 }
 assert.deepEqual(stops,plan.nodes.slice(0,-1));
 assert.equal(a.expedition.reason,'permission');
 assert.equal(a.region,'puli');
 for(let i=0;i<4;i++)tick(s);
 for(const court of ['puli','shache'])grant(s,court);
 assert.equal(resumeExpedition(s,a.id).ok,false);
 assert.equal(a.expedition.reason,'supply');
 for(const court of ['parthia','yuezhi'])grant(s,court);
 for(let i=0;i<12&&a.region!=='shache';i++)tick(s);
 assert.equal(a.expedition.status,'completed');
 assert.equal(a.region,'shache');
 assert.equal(region(s,'shache').owner,'shache');
 assert.ok(moveArmy(s,a.id,'puli').ok);
 for(let i=0;i<12&&a.move;i++)tick(s);
 assert.equal(a.region,'puli');
 assert.deepEqual(inspectState(s),[]);
});

test('a staged expedition can reach Guanzhong via the southern courts without annexing a single host',()=>{
 let s=campaign('senate'),a=s.armies.find(a=>a.id==='italy');
 a.region='syria';
 const courts=['parthia',...SOUTHERN_COURTS.map(c=>c.id),'shanshan','han'];
 const road=['syria','parthia','media','hecatompylos','aria',...SOUTHERN_ROAD,'hanHexi','hanGuanzhong'];
 const owners=()=>road.map(id=>region(s,id).owner);
 const initial=owners(),men=a.men,visited=[a.region];
 // An alternate-history political opening only. Renewals use the normal
 // acceptance rules and the relationships that emerged during the journey.
 for(const court of courts)s.relations[['senate',court].sort().join(':')]=70;
 let months=0,renewals=0;
 while(visited.length<road.length&&months<100){
  for(const court of courts){
   if(activeAgreement(s,'senate',court,'military_access'))continue;
   const access={permittedParty:'senate',permittedTerritories:s.regions.filter(r=>r.owner===court).map(r=>r.id)};
   assert.ok(proposeAgreement(s,'senate',court,'military_access',{access}).ok,court);
   if(months)renewals++;
  }
  if(!a.move){
   const target=road[visited.length];
   const order=startExpedition(s,a.id,[a.region,target]);
   if(!order.ok){
    assert.equal(order.reason,'route_unconfirmed');
    const forecast=planRoutes(s,a.id,target).recommended;
    if(forecast.status!=='expiring')assert.equal(previewMarch(s,a.id,target).reason,'snow');
    assert.ok(!a.move);
   }
  }
  tick(s);months++;
  if([29,54].includes(months)){s=reload(s);a=s.armies.find(a=>a.id==='italy')}
  if(a.region!==visited.at(-1))visited.push(a.region);
  assert.deepEqual(owners(),initial);
 }
 assert.deepEqual(visited,road);
 assert.ok(renewals>=courts.length&&months>36);
 assert.ok(a.men>0&&a.men<men);
 assert.deepEqual(inspectState(s),[]);
});

test('a caravan does not grant military access or reveal a hidden occupation through customs',()=>{
 const s=campaign('parthia');
 s.relations['han:parthia']=45;
 assert.ok(proposeAgreement(s,'han','parthia','trade').ok);
 const request={seller:'han',buyer:'parthia',origin:'hanGuanzhong',destination:'parthia',commodity:'silk',quantity:1};
 const quote=quoteTrade(s,request);
 assert.ok(quote.ok&&quote.route.includes('bactra')&&!quote.route.includes('silk:bactra'));
 assert.ok(quote.tariffs.some(t=>t.owner==='yuezhi'));
 const a=s.armies.find(a=>a.id==='parthiaarmy');a.region='merv';
 assert.equal(previewMarch(s,a.id,'bactra').reason,'peace');
 region(s,'bactra').owner='egypt';s.wars.push(['han','egypt']);
 assert.deepEqual(quoteTrade(s,request).tariffs,quote.tariffs);
 const actual=placeTradeOrder(s,request);
 assert.ok(actual.ok&&!actual.shipment.route.includes('bactra'));
});
