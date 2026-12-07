import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave,startExpedition,resumeExpedition} from '../engine.js';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {localEntity} from '../local-polities.js';
import {startLocalCampaign,localRecruit} from '../local-campaign.js';
import {requestWildernessCharter,startWildernessSurvey,advanceWildernessSurveys} from '../frontier-wilderness.js';
import {activeWildernessCharter,militaryAccessStatus} from '../border-access.js?v=world-main-merge-1';
import {footholdSupplyRoute,startFoothold,stockFoothold,advanceFootholds} from '../foothold.js';
import {planRoutes} from '../route-planner.js';
import {observeControl} from '../control-intelligence.js';
import {validPlayableCampaign} from '../local-campaign-save.js';

const date=s=>s.year*12+s.month;
const nextMonth=s=>{if(++s.month>12){s.month=1;s.year++}};
const reload=s=>{assert.equal(validPlayableCampaign(s),true,'invalid campaign before save');return upgradeSave(JSON.parse(JSON.stringify(s)))};
const army=(s,id)=>s.armies.find(unit=>unit.id===id);

// Full monthly engine, no forced arrival or edited movement countdown.
test('campaign acceptance: multi-region expedition, staging, saved border closure and resumed arrival',()=>{
 let s=newGame('caesar');
 const id='xiii';
 const route=planRoutes(s,id,'gaul').routes.find(r=>r.nodes.join(',')==='cisalpine,narbo,gaul');
 assert.ok(route);
 assert.equal(startExpedition(s,id,route.nodes,s.player,{stagingStops:['narbo']}).ok,true);
 const start=date(s);
 const until=(predicate,bound)=>{
  for(let i=0;i<bound&&!predicate();i++){
   const before=date(s);tick(s);assert.equal(date(s),before+1);
   s=reload(s);
  }
  assert.ok(predicate(),'campaign milestone did not occur within '+bound+' months');
 };
 until(()=>army(s,id)?.expedition?.reason==='staging',12);
 assert.equal(army(s,id).region,'narbo');
 const original=s.regions.find(r=>r.id==='gaul').owner;
 s.regions.find(r=>r.id==='gaul').owner='parthia';
 observeControl(s);
 assert.equal(resumeExpedition(s,id).ok,false);
 assert.equal(army(s,id).move,null);
 s=reload(s);
 assert.equal(army(s,id).expedition.reason,'permission');
 s.regions.find(r=>r.id==='gaul').owner=original;
 observeControl(s);
 assert.equal(resumeExpedition(s,id).ok,true);
 until(()=>army(s,id)?.expedition?.status==='completed',12);
 assert.equal(army(s,id).region,'gaul');
 assert.equal(army(s,id).move,null);
 assert.ok(date(s)>start);
 assert.equal(s.borderIncidents.filter(i=>i.armyId===id).length,0);
});

// Isolated calendar simulation: no unrelated AI diplomacy/faction economy.
// The real survey, charter, depot and shipment functions run every month.
// This tests expiry and renewal across year boundaries rather than setting
// the date directly to the last permitted month.
for(const renew of [false,true]) test((renew?'48-month':'36-month')+' wilderness concession: '+(renew?'renewal then expiry':'expiry without renewal'),()=>{
 let s=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});
 startLocalCampaign(s,'generated:narbo');
 const actor=s.player,id='generated-wilderness:gaul';
 const site=()=>localEntity(s,id);
 const host=()=>s.regions.find(r=>r.id===site().theater);
 const owner=host().owner;
 const militia=s.armies.find(a=>a.owner===actor);
 s.factions[actor].treasury=150;s.factions[actor].food=100;s.factions[actor].manpower=1000;
 assert.equal(requestWildernessCharter(s,id).accepted,true);
 const expiry=site().wilderness.charter.until, start=date(s);
 for(let i=0;i<6;i++)assert.equal(localRecruit(s),true);
 // Explicit fixture positioning; full engine marching is covered separately.
 militia.region=site().theater;
 assert.equal(startWildernessSurvey(s,id).ok,true);
 let dispatched=false,delivered=false,renewed=false,expired=false;
 for(let elapsed=1;elapsed<=(renew?48:36);elapsed++){
  nextMonth(s);
  advanceWildernessSurveys(s);
  advanceFootholds(s);
  assert.equal(date(s),start+elapsed);
  assert.equal(site().controller,null);
  assert.equal(site().legalSovereign,owner);
  assert.equal(host().owner,owner);
  if(elapsed===2){
   assert.ok(site().wilderness.surveyedBy[actor]);
   assert.deepEqual(footholdSupplyRoute(s,id,actor).nodes,['narbo','gaul']);
   assert.equal(startFoothold(s,id).ok,true);
  }
  if(elapsed===3){
   assert.equal(site().foothold.level,1);
   assert.equal(stockFoothold(s,id,actor,4).ok,true);
   dispatched=true;
   assert.equal(site().foothold.stockFood,0);
  }
  if(elapsed===4 || elapsed===5){
   if(site().foothold.stockFood===4)delivered=true;
  }
  if(renew&&elapsed===20){
   assert.equal(requestWildernessCharter(s,id).accepted,true);
   assert.equal(site().wilderness.charter.until,date(s)+24);
   renewed=true;
  }
  const active=date(s)<(renewed?start+44:expiry);
  assert.equal(activeWildernessCharter(s,site(),actor),active);
  assert.equal(militaryAccessStatus(s,actor,site().theater).allowed,active);
  assert.equal(militaryAccessStatus(s,actor,'hispaniaN').allowed,false,'charter must not grant onward passage');
  if(!active){
   expired=true;
   assert.equal(site().foothold,null);
   assert.equal(footholdSupplyRoute(s,id,actor),null);
   assert.equal(site().lastFootholdLoss.owner,actor);
  } else if(elapsed>=5){
   assert.equal(site().foothold.stockFood,4);
  }
  if(elapsed%6===0||elapsed===3||elapsed===24){
   const before=structuredClone(site().foothold);
   s=reload(s);
   assert.deepEqual(site().foothold,before,'save changes depot inventory or transit state');
  }
 }
 assert.ok(dispatched&&delivered&&expired);
 assert.equal(renewed,renew);
});
