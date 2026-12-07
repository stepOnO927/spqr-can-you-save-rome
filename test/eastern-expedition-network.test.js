import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,startExpedition,resumeExpedition,cancelExpedition,tick,upgradeSave} from '../engine.js';
import {generateOpeningLocalPolities} from '../local-polities.js';
import {proposeAgreement,terminateAgreement} from '../agreements.js';
import {observeControl} from '../control-intelligence.js';
import {planRoutes} from '../route-planner.js';
import {footholdConnected,abandonFoothold} from '../foothold.js';

function easternScenario(){
 const state=newGame('caesar');state.wars=[];state.difficulty='expert';
 generateOpeningLocalPolities(state,'expert',3);
 const army=state.armies.find(unit=>unit.id==='xiii');army.region='syria';army.move=null;army.provisions=1;
 const home=state.regions.find(region=>region.id==='syria');
 home.owner='caesar';home.legalSovereign='caesar';home.administrativeStatus='integrated';
 observeControl(state);
 for(const [host,theaters] of [['senate',['anatolia']],['armenia',['armenia']],['parthia',['parthia','media']]]){
  state.relations[['caesar',host].sort().join(':')]=70;
  assert.equal(proposeAgreement(state,'caesar',host,'military_access',{access:{permittedParty:'caesar',permittedTerritories:theaters}}).ok,true);
 }
 const site=state.regions.find(region=>region.id==='armenia').localEntities.find(entity=>entity.id==='generated:armenia');
 // This alternate-history fixture starts after a local lease and camp have
 // been obtained. The host retains its own legal title and local ruler.
 site.access.caesar=state.year*12+state.month+20;
 site.foothold={owner:'caesar',level:1,stockFood:8,project:null};
 return {state,army,site};
}

test('a leased Armenian depot can stage a lawful Syria-to-Media expedition without revealing host capacity',()=>{
 const {state,army,site}=easternScenario();
 assert.equal(footholdConnected(state,site.id,'caesar'),true);
 const route=planRoutes(state,army.id,'media').routes.find(item=>item.nodes.join(':')==='syria:anatolia:armenia:parthia:media');
 assert.equal(route.status,'treaty');
 const stop=route.brief.staging.find(item=>item.theater==='armenia');
 assert.deepEqual([stop.kind,stop.depotId,stop.storedFood,stop.currentCapacity],['depot',site.id,8,null]);
 assert.equal(stop.currentSupply,'depot_stock');
 assert.equal(startExpedition(state,army.id,route.nodes,'caesar',{stagingStops:['armenia'],stagingAutoLoad:['armenia']}).ok,true);
 for(let month=0;month<18&&army.expedition.reason!=='staging';month++)tick(state);
 assert.equal(army.region,'armenia');assert.equal(army.expedition.reason,'staging');
 assert.equal(army.provisions,8);assert.equal(site.foothold.stockFood,0,'only stored food is loaded');
 assert.equal(state.regions.find(region=>region.id==='armenia').owner,'armenia');
 assert.equal(site.controller,site.id);assert.equal(site.legalSovereign,site.id);
 const saved=upgradeSave(structuredClone(state));
 assert.equal(saved.armies.find(unit=>unit.id===army.id).expedition.reason,'staging');
 assert.equal(saved.regions.find(region=>region.id==='armenia').localEntities.find(entity=>entity.id===site.id).foothold.stockFood,0);
});

test('an expired local lease or empty store cannot be planned as a foreign staging depot',()=>{
 const {state,army,site}=easternScenario();
 const staging=()=>planRoutes(state,army.id,'media').routes.find(item=>item.nodes.includes('armenia')).brief.staging;
 site.access.caesar=state.year*12+state.month;
 assert.equal(staging().some(item=>item.theater==='armenia'),false);
 site.access.caesar+=20;site.foothold.stockFood=0;
 assert.equal(staging().some(item=>item.theater==='armenia'),false);
});

test('a host ending passage after departure stops the expedition before its border',()=>{
 const {state,army,site}=easternScenario();
 const route=planRoutes(state,army.id,'media').routes.find(item=>item.nodes.join(':')==='syria:anatolia:armenia:parthia:media');
 assert.equal(startExpedition(state,army.id,route.nodes,'caesar',{stagingStops:['armenia'],stagingAutoLoad:['armenia']}).ok,true);
 const passage=state.agreements.find(item=>item.type==='military_access'&&item.parties.includes('armenia'));
 assert.equal(terminateAgreement(state,passage.id,'armenia',{mutual:true}).ok,true);
 for(let month=0;month<12&&army.expedition.reason!=='permission';month++)tick(state);
 assert.equal(army.expedition.reason,'permission');
 assert.equal(army.region,'anatolia');
 assert.equal(site.foothold.stockFood,8);
 assert.equal(state.regions.find(region=>region.id==='armenia').owner,'armenia');
});

test('loss of a local depot lease cannot create free rations during an active expedition',()=>{
 const {state,army,site}=easternScenario();
 const route=planRoutes(state,army.id,'media').routes.find(item=>item.nodes.join(':')==='syria:anatolia:armenia:parthia:media');
 assert.equal(startExpedition(state,army.id,route.nodes,'caesar',{stagingStops:['armenia'],stagingAutoLoad:['armenia']}).ok,true);
 site.access.caesar=state.year*12+state.month;
 for(let month=0;month<18&&army.expedition.reason!=='staging';month++)tick(state);
 assert.equal(army.region,'armenia');
 assert.equal(army.expedition.reason,'staging');
 assert.equal(site.foothold,null);
 assert.equal(site.lastFootholdLoss.stockFood,8);
 assert.ok(army.provisions<8);
 const passage=state.agreements.find(item=>item.type==='military_access'&&item.parties.includes('parthia'));
 assert.equal(terminateAgreement(state,passage.id,'parthia',{mutual:true}).ok,true);
 assert.equal(resumeExpedition(state,army.id,'caesar').ok,false);
 assert.equal(army.expedition.reason,'permission');
 assert.equal(army.region,'armenia');
});

test('an expedition can be abandoned at a foreign depot without annexation or a food refund',()=>{
 const {state,army,site}=easternScenario();
 const route=planRoutes(state,army.id,'media').routes.find(item=>item.nodes.join(':')==='syria:anatolia:armenia:parthia:media');
 assert.equal(startExpedition(state,army.id,route.nodes,'caesar',{stagingStops:['armenia']}).ok,true);
 for(let month=0;month<18&&army.expedition.reason!=='staging';month++)tick(state);
 assert.equal(army.region,'armenia');
 assert.equal(army.expedition.reason,'staging');
 assert.equal(site.foothold.stockFood,8);
 assert.equal(cancelExpedition(state,army.id,'caesar').ok,true);
 const food=state.factions.caesar.food;
 assert.equal(abandonFoothold(state,site.id,'caesar').ok,true);
 assert.equal(state.factions.caesar.food,food);
 assert.equal(site.foothold,null);
 assert.equal(site.lastFootholdLoss.stockFood,8);
 assert.equal(site.lastFootholdLoss.reason,'abandoned');
 assert.equal(state.regions.find(region=>region.id==='armenia').owner,'armenia');
 const saved=upgradeSave(structuredClone(state));
 assert.equal(saved.regions.find(region=>region.id==='armenia').localEntities.find(entity=>entity.id===site.id).foothold,null);
});
