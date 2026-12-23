import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,region,forecastEconomy,upgradeSave,startExpedition,tick} from '../engine.js?v=world-main-merge-1';
import {templatesFor,reorganizationQuote} from '../legion-designer.js?v=world-main-merge-1';
import {planRoutes} from '../route-planner.js';
import {marchEdge} from '../march-geography.js';
import {marketCarrierLegOpen,marketCarrierRoute,marketCarrierRouteOpen} from '../trade-markets.js?v=world-main-merge-1';
import {inspectState} from '../inspector-diagnostics.js';
import historical from '../historical-territories.js?v=world-main-merge-1';

const route=['parthia','media','hecatompylos','aria','merv'];
const east=route.slice(2);
test('a Parthian expedition reaches Merv over four timed legs, across a save and a year boundary',()=>{
 let s=newGame('parthia');
 const unit=()=>s.armies.find(a=>a.id==='parthiaarmy');
 const plan=planRoutes(s,unit().id,'merv').recommended;
 assert.deepEqual(historical.features.find(f=>f.properties.id==='parthia').properties.regions,route);
 assert.deepEqual(plan.nodes,route);
 assert.equal(forecastEconomy(s).manpower,340);
 assert.equal(marchEdge('media','hecatompylos').pass,'Caspian Gates');
 assert.equal(marchEdge('aria','hecatompylos').terrain,'desert');
 assert.equal(marchEdge('media','merv'),null);
 assert.equal(marchEdge('merv','shanshanOasis'),null);
 assert.ok(startExpedition(s,unit().id,plan.nodes).ok);
 const visited=[unit().region],start=unit().men;
 assert.ok(plan.months>12&&plan.months<24);
 for(let month=1;month<=plan.months;month++){
  tick(s);
  if(month===4)s=upgradeSave(JSON.parse(JSON.stringify(s)));
  if(visited.at(-1)!==unit().region)visited.push(unit().region);
  if(month<plan.months)assert.notEqual(unit().region,'merv');
 }
 assert.deepEqual(visited,route);
 assert.equal(unit().expedition.status,'completed');
 assert.ok(unit().men<start,'exposure and shortages must have a cost');
 assert.deepEqual(inspectState(s),[]);
});

test('the new route cannot supply reorganization until an actual depot exists and stays connected',()=>{
 const s=newGame('parthia'),template=templatesFor(s,'parthia')[0];
 const quote=()=>reorganizationQuote(s,'parthia','parthiaarmy',template.id);
 assert.equal(quote().reason,'supply');
 region(s,'merv').fort=1;
 assert.ok(quote().ok);
 region(s,'aria').owner='egypt';
 assert.equal(quote().reason,'supply');
});

test('older commands split their population once without duplicating intelligence, market goods or forts',()=>{
 const s=newGame('caesar');
 s.regions=s.regions.filter(r=>!east.includes(r.id));
 for(const id of east){
  delete s.markets.regions[id];
  for(const reports of Object.values(s.controlKnowledge))delete reports[id];
 }
 const parent=region(s,'media');
 Object.assign(parent,{owner:'egypt',militaryOccupier:'egypt',legalSovereign:'parthia',administrativeStatus:'occupied',fort:3});
 Object.assign(parent.population,{total:60317,baseline:60283,householdWealth:19});
 const before=structuredClone(parent.population);
 const stock=structuredClone(s.markets.regions.media.goods);
 const saved=upgradeSave(JSON.parse(JSON.stringify(s)));
 for(const key of ['total','baseline','householdWealth']){
  assert.equal(route.slice(1).reduce((n,id)=>n+region(saved,id).population[key],0),before[key]);
 }
 for(const id of east){
  const r=region(saved,id);
  assert.equal(r.owner,'egypt');
  assert.equal(r.legalSovereign,'parthia');
  assert.equal(r.militaryOccupier,'egypt');
  assert.equal(saved.controlKnowledge.caesar[id].owner,'parthia');
  assert.notEqual(r.fort,3);
  assert.ok(Object.values(saved.markets.regions[id].goods).every(item=>item.stock===0));
 }
 assert.deepEqual(saved.markets.regions.media.goods,stock);
 const again=upgradeSave(structuredClone(saved));
 assert.deepEqual(again.regions,saved.regions);
 assert.deepEqual(again.markets.regions,saved.markets.regions);
});

test('pre-expansion caravan manifests and new orders encounter the same actual controller',()=>{
 const s=newGame('parthia');
 const path=['media','silk:parthia','silk:aria','silk:margiana'];
 const manifest={path,legs:path.slice(1).map((to,i)=>({from:path[i],to,network:'silk'}))};
 assert.ok(marketCarrierRouteOpen(s,manifest,'parthia'));
 const journey=marketCarrierRoute(s,'media','merv','parthia');
 assert.deepEqual(journey.path,route.slice(1));
 assert.equal(journey.cost,8);
 region(s,'aria').owner='egypt';
 s.wars.push(['parthia','egypt']);
 assert.equal(marketCarrierLegOpen(s,manifest.legs[1],'parthia'),false);
 assert.equal(marketCarrierRouteOpen(s,manifest,'parthia'),false);
 assert.equal(marketCarrierRouteOpen(s,journey,'parthia'),false);
 const detour=marketCarrierRoute(s,'media','merv','parthia');
 assert.ok(!detour||!detour.path.includes('aria'));
});
