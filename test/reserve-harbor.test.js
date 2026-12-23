import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,tick,upgradeSave,nationalBudget} from '../engine.js';
import {advanceNaval,reserveFleet,fleetUpkeepDue} from '../naval.js';

const fleet=s=>s.naval.fleets.find(f=>f.id==='caesar-adriatic');
function evacuation(){
 // Seed 2027 still loses its harbor after the new emergency rally.
 const s=newGrandGame('parthia');s.seed=2027;
 for(let i=0;i<6;i++)tick(s);
 // Isolate unopposed evacuation. The ordinary Adriatic patrol now engages
 // this reserve on departure, covered separately in relay-staging.test.js.
 const patrol=s.naval.fleets.find(f=>f.id==='senate-adriatic');
 Object.assign(patrol,{zone:'western',port:null,order:{kind:'patrol',target:'western',path:[]}});
 assert.equal(fleet(s).reserve,true);
 assert.equal(s.regions.find(r=>r.id===fleet(s).port).owner,'senate');
 return s;
}

test('a displaced AI reserve makes a paid voyage to a rear port and lays up after reload',()=>{
 let s=evacuation();
 tick(s);
 assert.equal(fleet(s).order.kind,'return');
 assert.equal(fleet(s).order.targetPort,'t044');
 assert.equal(fleet(s).order.path.length,4);
 assert.equal(fleet(s).hull,92);
 const active=fleetUpkeepDue(fleet(s));
 for(let i=0;i<4;i++){
  tick(s);
  if(i===1)s=upgradeSave(JSON.parse(JSON.stringify(s)));
  assert.equal(fleet(s).order.kind,'return');
  assert.equal(fleetUpkeepDue(fleet(s)),active);
 }
 tick(s);
 assert.equal(fleet(s).port,'t044');
 assert.ok(fleet(s).reserve);
 assert.ok(fleetUpkeepDue(fleet(s))<active);
 assert.ok(nationalBudget(s,'caesar').projectedNet>=0);
});

test('a short voyage takes priority when cash or stores are low or a friendly garrison protects the port',()=>{
 const initial=evacuation();
 for(const reason of ['cash','stores','garrison']){
  const s=structuredClone(initial);
  if(reason==='cash')s.factions.caesar.treasury=12;
  if(reason==='stores')fleet(s).supply=68;
  if(reason==='garrison')Object.assign(s.armies.find(a=>a.owner==='caesar'),{region:'t003',move:null});
  tick(s);
  assert.equal(fleet(s).order.targetPort,'t003',reason);
 }
});

test('a hostile sighting overrides optional relocation and a human retains command',()=>{
 const s=evacuation(),human=structuredClone(s);
 s.naval.intel.caesar={'senate-adriatic':{owner:'senate',zone:fleet(s).zone,year:s.year,month:s.month,range:[1,2]}};
 const poor=structuredClone(s);
 tick(poor);
 assert.equal(fleet(poor).order.kind,'return');
 // Match the former seed 29 budget so a sortie is affordable.
 s.factions.caesar.treasury=79;
 const quiet=structuredClone(s);quiet.naval.intel.caesar={};
 tick(quiet);
 assert.equal(fleet(quiet).order.kind,'return');
 tick(s);
 assert.equal(fleet(s).order.kind,'intercept');
 human.player='caesar';tick(human);
 assert.equal(fleet(human).order,null);
 assert.equal(fleet(human).reserve,false);
});

function quietJanuary(){
 const s=newGrandGame('parthia');
 s.wars=[];s.naval.routes=[];s.naval.pirates=[];
 s.factions.senate.treasury=500;
 const f=s.naval.fleets.find(x=>x.id==='senate-adriatic');
 assert.ok(reserveFleet(s,'senate',f.id).ok);
 return s;
}

test('January does not duplicate a quiet reserve but an undefended navy can still build',()=>{
 for(const keep of [true,false]){
  const s=quietJanuary();
  if(!keep)s.naval.fleets=s.naval.fleets.filter(f=>f.id!=='senate-adriatic');
  const timber=s.development.senate.materials.timber;
  advanceNaval(s);
  assert.equal(s.naval.queues.some(q=>q.owner==='senate'&&q.type==='light'),!keep);
  assert.equal(s.development.senate.materials.timber,timber-Number(!keep));
 }
});

test('a small operating loss triggers reserve only if the levy buffer is at risk',()=>{
 for(const cash of [45,120]){
  const s=newGrandGame('parthia');
  s.armies=s.armies.filter(a=>a.owner!=='caesar');
  s.naval.routes=[];s.naval.pirates=[];
  s.factions.caesar.treasury=cash;
  assert.equal(nationalBudget(s,'caesar').projectedNet,-2);
  advanceNaval(s);
  assert.equal(!!fleet(s).reserve,cash===45);
  assert.equal(nationalBudget(s,'caesar').projectedNet,cash===45?6:-2);
 }
});

test('a debtor can lay up against a sighting but must still contest a blockade at home',()=>{
 for(const blockade of [false,true]){
  const s=newGrandGame('parthia'),f=fleet(s);
  s.armies=s.armies.filter(a=>a.owner!=='caesar');
  s.naval.routes=[];s.naval.pirates=[];
  s.factions.caesar.treasury=-10;
  s.naval.intel.caesar={'senate-adriatic':{owner:'senate',zone:f.zone,year:s.year,month:s.month,range:[1,2],source:'sighting'}};
  if(blockade){
   const enemy=s.naval.fleets.find(x=>x.id==='senate-adriatic');
   enemy.zone=f.zone;enemy.port=null;enemy.reserve=false;
   enemy.order={kind:'blockade',target:f.port,targetPort:f.port,path:[]};
  }
  advanceNaval(s);
  assert.equal(!!f.reserve,!blockade);
  if(blockade)assert.equal(f.order?.kind,'intercept');
 }
});

test('reserve routing accounts for Fleet Coordination through the docking turn',()=>{
 const initial=evacuation();
 for(const [active,stores,port] of [[false,70,'t003'],[true,69,'t003'],[true,70,'t044']]){
  const s=structuredClone(initial);
  if(active)s.development.caesar.slots.military[0]='fleet-coordination';
  fleet(s).supply=stores;
  tick(s);
  assert.equal(fleet(s).order.targetPort,port);
 }
});
