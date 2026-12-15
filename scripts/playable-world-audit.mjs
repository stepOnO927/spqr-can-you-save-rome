import assert from 'node:assert/strict';
import * as roman from '../engine.js?v=world-main-merge-1';
import * as eastern from '../han/engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {playableLocalCities,startLocalCampaign,localRecruit} from '../local-campaign.js?v=world-main-merge-1';
import {PLAYABLE as EASTERN_PLAYABLE} from '../han/data.js?v=world-main-merge-1';
import {neighbours} from '../han/military.js?v=world-main-merge-1';
import {isLiuClan} from '../han/dynasty.js?v=world-main-merge-1';
import {inspectState} from '../inspector-diagnostics.js';
import {validPlayableCampaign} from '../local-campaign-save.js?v=world-main-merge-1';
import {prepareRomanSave} from '../roman-save-load.js';
import {prepareHanSave} from '../han/save-load.js';
import {attachHanWorld,hanWorld} from '../han/world.js?v=world-main-merge-1';

// Identical, reproducible openings from actual campaign setup. Exercise
// monthly simulation, legal military commands, and the same save validators
// the Roman and standalone Han interfaces use.
const outcomes=[];
let simulatedMonths=0,restoredSaves=0,acceptedOrders=0;

function inspect(state,mode,label){
 const findings=inspectState(state,{mode,isLiuClan});
 assert.deepEqual(findings,[],label+' has invalid simulation state');
 const regions=new Set(state.regions.map(r=>r.id));
 for(const unit of state.armies){
  if(unit.move)assert.ok(regions.has(unit.move.to)&&unit.move.to!==unit.region,label+' has invalid movement');
 }
 for(const [id,faction] of Object.entries(state.factions)){
  assert.ok(Number.isFinite(faction.manpower)&&faction.manpower>=0,label+' has invalid manpower: '+id);
 }
}

function romanCampaign(player,difficulty,local=false){
 let state=configureStartingDifficulty(roman.newGame(player),difficulty,false,{localSeed:0x1a0+player.length});
 if(local){
  const city=playableLocalCities(state).find(site=>site.id==='massilia')||playableLocalCities(state)[0];
  assert.ok(city,'seeded local city must be playable');
  startLocalCampaign(state,city.id);
 }
 const actor=state.player,label=actor+'/'+difficulty;
 inspect(state,'roman',label+' opening');
 for(let month=1;month<=36;month++){
  if(local&&month%4===1){
   if(localRecruit(state))acceptedOrders++;
  }else{
   const unit=state.armies.find(a=>a.owner===actor&&a.men>0&&!a.move&&!a.siege);
   if(unit){
    const legal=roman.adjacent(unit.region).filter(edge=>roman.previewMarch(state,unit.id,edge.to).ok);
    if(legal.length&&month%3!==0){
     if(roman.moveArmy(state,unit.id,legal[month%legal.length].to).ok)acceptedOrders++;
    }else if(roman.issueMilitaryOrder(state,unit.id,'rally').ok)acceptedOrders++;
   }
   if(month%4===0){
    const territory=state.regions.find(r=>r.owner===actor);
    if(territory&&roman.recruit(state,territory.id))acceptedOrders++;
   }
  }
  const before=state.year*12+state.month;
  roman.tick(state);simulatedMonths++;
  assert.equal(state.year*12+state.month,before+1,label+' stopped before its campaign ended');
  inspect(state,'roman',label+' month '+month);
  if(month%6===0||state.defeat){
   const snapshot=JSON.parse(JSON.stringify(state));
   assert.ok(validPlayableCampaign(snapshot),label+' cannot be saved');
   state=prepareRomanSave(snapshot,roman.upgradeSave);
   assert.equal(state.player,actor);
   assert.equal(state.year*12+state.month,before+1);
   restoredSaves++;
  }
  if(state.defeat)break;
 }
 outcomes.push({actor,difficulty,mode:'roman',year:state.year,month:state.month,ended:!!state.defeat});
}

function easternCampaign(actor){
 let state=eastern.newHanGame(actor,{difficulty:'expert',seed:49049+actor.length});
 inspect(state,'han',actor+' opening');
 for(let month=1;month<=24;month++){
  const unit=state.armies.find(a=>a.owner===actor&&a.men>0&&!a.move&&!a.forming);
  if(unit){
   const legal=neighbours(unit.region);
   if(legal.length&&eastern.moveArmy(state,unit.id,legal[month%legal.length]).ok)acceptedOrders++;
  }
  const before=state.year*12+state.month;
  eastern.tick(state);simulatedMonths++;
  assert.equal(state.year*12+state.month,before+1,actor+' stopped before its campaign ended');
  inspect(state,'han',actor+' month '+month);
  if(month%6===0||state.finalized){
   state=prepareHanSave(eastern.serialize(state));
   assert.equal(state.player,actor);
   assert.equal(state.year*12+state.month,before+1);
   restoredSaves++;
  }
  if(state.finalized)break;
 }
 outcomes.push({actor,difficulty:'expert',mode:'han',year:state.year,month:state.month,ended:!!state.finalized});
}

function longCampaign(label,state,mode,advance,months,reload){
 let roundTrips=0,elapsed=0;
 const seenWars=new Set(),seenTreaties=new Set();
 for(let i=1;i<=months;i++){
  const before=state.year*12+state.month;
  advance(state);elapsed++;
  assert.equal(state.year*12+state.month,before+1,label+' lost a month');
  inspect(state,mode,`${label} month ${i}`);
  const active=(state.agreements||state.treaties||[]).filter(t=>t.status==null||t.status==='active');
  const commitments=active.map(t=>`${t.type}:${[...t.parties].sort().join(':')}`);
  assert.equal(new Set(commitments).size,commitments.length,label+' has duplicate active agreements');
  for(const key of commitments)seenTreaties.add(key);
  for(const war of state.wars)seenWars.add([...war].sort().join(':'));
  const markets=state.markets||state.tradeMarkets;
  assert.equal(new Set(markets.shipments.map(s=>s.id)).size,markets.shipments.length,label+' reused a shipment ID');
  for(const shipment of markets.shipments){
   assert.ok(Number.isFinite(shipment.escrow)&&shipment.escrow>=0,label+' invalid shipment escrow');
   if(!['traveling','blocked'].includes(shipment.status))assert.equal(shipment.escrow,0,label+' settled shipment retained escrow');
  }
  if(hanWorld(state))assert.equal(hanWorld(state).state.year*12+hanWorld(state).state.month,before+1,label+' eastern clock drifted');
  if(i%24===0||state.finalized){
   const restored=reload(state);
   assert.deepEqual([restored.year,restored.month,restored.player],[state.year,state.month,state.player]);
   assert.deepEqual(restored.wars,state.wars,label+' wars changed on load');
   assert.deepEqual(restored.armies.map(a=>[a.id,a.owner,a.region,a.men]),state.armies.map(a=>[a.id,a.owner,a.region,a.men]),label+' army state changed on load');
   assert.deepEqual(restored.regions.map(r=>[r.id,r.owner]),state.regions.map(r=>[r.id,r.owner]),label+' ownership changed on load');
   for(const [id,f] of Object.entries(state.factions))for(const key of ['treasury','food','grain','manpower'])assert.equal(restored.factions[id][key],f[key],label+' resources changed on load');
   assert.deepEqual((restored.markets||restored.tradeMarkets).shipments,markets.shipments,label+' cargo changed on load');
   state=restored;roundTrips++;
  }
  if(state.finalized)break;
 }
 return {label,months:elapsed,roundTrips,wars:seenWars.size,treaties:seenTreaties.size,ended:!!state.finalized};
}

for(const player of roman.PLAYABLE)romanCampaign(player,'standard');
romanCampaign('caesar','expert');
romanCampaign('senate','hard');
romanCampaign('caesar','beginner');
romanCampaign('senate','travel');
romanCampaign('caesar','standard',true);
romanCampaign('caesar','expert',true);
for(const actor of EASTERN_PLAYABLE)easternCampaign(actor);
assert.ok(acceptedOrders>0&&restoredSaves>0);
const reloadRoman=state=>{
 const candidate=JSON.parse(JSON.stringify(state));
 assert.ok(validPlayableCampaign(candidate));
 return prepareRomanSave(candidate,roman.upgradeSave);
};
const longCampaigns=[];
for(const [player,seed,embedded] of [['caesar',594,false],['senate',929,true]]){
 const state=configureStartingDifficulty(roman.newGame(player),'expert',false,{localSeed:seed});state.seed=seed;
 if(embedded)attachHanWorld(state,{seed});
 longCampaigns.push(longCampaign(player,state,'roman',s=>roman.tick(s,{autoplayPlayer:true}),240,reloadRoman));
}
const local=configureStartingDifficulty(roman.newGame('caesar'),'expert',false,{localSeed:49});local.seed=49;
startLocalCampaign(local,'massilia');
longCampaigns.push(longCampaign('massilia',local,'roman',roman.tick,240,reloadRoman));
for(const actor of ['han','zhizhi','parthia'])longCampaigns.push(longCampaign(actor,eastern.newHanGame(actor,{seed:829,difficulty:'expert'}),'han',eastern.tick,240,s=>prepareHanSave(eastern.serialize(s))));
assert.ok(longCampaigns.every(run=>run.months===240||run.ended));
console.log(JSON.stringify({campaigns:outcomes.length,simulatedMonths,restoredSaves,acceptedOrders,longCampaigns,outcomes},null,2));
