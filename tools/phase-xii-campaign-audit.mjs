import assert from 'node:assert/strict';
import {advanceObservedMonth} from './observed-month.mjs';
import {newGrandGame,upgradeSave,holdPosition,adjacent,moveArmy,previewMarch,recruit,region,reserveFleet} from '../engine.js';
import {requestReinforcements} from '../reconnaissance.js';

const horizon=process.argv.includes('--ten-year')?120:36;
const paired=process.argv.includes('--paired');
const args=process.argv.slice(2).filter(x=>!x.startsWith('--'));
const repeatSeed=Number(args[0]);
if((paired||args.length)&&(!Number.isSafeInteger(repeatSeed)||repeatSeed<1||repeatSeed>4294967295))throw Error('Expected a positive 32-bit seed');
for(const faction of ['caesar','senate'])for(const strategy of [...['aggressive','defensive','low-recruitment'],...(faction==='caesar'?['reinforced-italy','frontier-defense','forward-defense','no-levies']:[])]){
 if(paired){
  if(!['aggressive','defensive','low-recruitment'].includes(strategy))continue;
 }else if(repeatSeed&&(faction!=='caesar'||!(args[1]?[args[1]]:['defensive','low-recruitment']).includes(strategy)))continue;
 let s=newGrandGame(faction),months=0,holds=0,loads=0,attacks=0,recruits=0,reinforcements=0;
 if(repeatSeed)s.seed=repeatSeed;
 const startSeed=s.seed;
 const reserveComparison=process.env.SPQR_RALLY_RESERVE==='1'&&faction==='caesar'&&['defensive','low-recruitment'].includes(strategy);
 if(reserveComparison)assert.ok(reserveFleet(s,faction,'caesar-adriatic').ok);
 const homeland=new Set(s.regions.filter(r=>r.owner===faction).map(r=>r.id));
 if(['reinforced-italy','frontier-defense','forward-defense','no-levies'].includes(strategy))assert.equal(reserveFleet(s,'caesar','caesar-adriatic').ok,true);
 let debtMonths=0,hunger=0,decision=null;
 for(let turn=0;turn<horizon&&!s.achievementState.finalized;turn++){
  if(strategy==='reinforced-italy'){
   const legion=s.armies.find(a=>a.id==='xiii');
   if(turn===0&&moveArmy(s,'xiii','italiaN').ok)attacks++;
   else if((turn===1||turn===2)&&legion&&requestReinforcements(s,legion.id).ok)reinforcements++;
   else if(turn>2&&legion?.men>=600&&!legion.move&&!legion.siege){const target=['roma','italiaS'].find(id=>region(s,id).owner!=='caesar');if(target&&moveArmy(s,legion.id,target).ok)attacks++}
  }
  // After the static defense, test a mobile defense restricted to
  // recapturing occupied home territory. Only reinforce existing units.
  if(strategy==='forward-defense'){
   // Screen Ravenna and the Narbo corridor, never advance on Rome.
   homeland.add('italiaN');homeland.add('t060');
  }
  if(['frontier-defense','forward-defense'].includes(strategy))for(const unit of s.armies.filter(a=>a.owner===faction&&!a.move&&!a.siege&&!a.reconPending)){
   if(strategy==='forward-defense'&&unit.men<6500){
    if(s.factions[faction].treasury>=45&&requestReinforcements(s,unit.id).ok){reinforcements++;continue}
    if(unit.men<5000){
     if(unit.stance!=='hold'&&holdPosition(s,unit.id).ok)holds++;
     continue;
    }
   }
   const target=adjacent(unit.region,s).map(link=>region(s,link.to)).find(r=>homeland.has(r?.id)&&r.owner!==faction&&s.wars.some(w=>w.includes(faction)&&w.includes(r.owner))&&previewMarch(s,unit.id,r.id).ok);
   if(target&&moveArmy(s,unit.id,target.id).ok){attacks++;continue}
   if(unit.men<4000&&s.factions[faction].treasury>=45&&requestReinforcements(s,unit.id).ok){reinforcements++;continue}
   if(unit.stance!=='hold'&&holdPosition(s,unit.id).ok)holds++;
  }
  if(strategy==='defensive')for(const unit of s.armies){
   if(unit.owner===faction&&unit.stance!=='hold'&&holdPosition(s,unit.id).ok)holds++;
  }
  if(['aggressive','no-levies'].includes(strategy))for(const unit of s.armies.filter(a=>a.owner===faction&&!a.move&&!a.siege&&a.men>=600)){
   const target=adjacent(unit.region,s).map(link=>region(s,link.to)).find(r=>r?.owner!==faction&&s.wars.some(w=>w.includes(faction)&&w.includes(r.owner))&&previewMarch(s,unit.id,r.id).ok);
   if(target&&moveArmy(s,unit.id,target.id).ok)attacks++;
  }
  if((strategy==='aggressive'&&turn%6===0||strategy==='low-recruitment'&&turn%12===0)&&s.factions[faction].treasury>=24){const home=s.regions.find(r=>r.owner===faction);if(home&&recruit(s,home.id,faction))recruits++}
  assert.ok(advanceObservedMonth(s));months++;
  if(s.factions[faction].treasury<0)debtMonths++;
  if(s.factions[faction].food<0)hunger++;
  if(!decision&&s.campaignOutcome)decision={month:months,winner:s.campaignOutcome.winner,kind:s.campaignOutcome.kind};
  if(months%6===0){
   const snapshot=state=>[state.year,state.month,state.factions[faction].treasury,state.factions[faction].food,
    state.regions.map(r=>[r.id,r.owner]),state.armies.map(a=>[a.id,a.region,a.men,a.stance]),state.achievementState.finalized];
   const before=snapshot(s);
   s=upgradeSave(JSON.parse(JSON.stringify(s)));loads++;
   assert.deepEqual(snapshot(s),before);
  }
  assert.equal(s.regions.length,121);assert.ok(s.armies.every(a=>Number.isFinite(a.men)&&a.men>=0));
  assert.ok(Object.values(s.factions).every(f=>Number.isFinite(f.treasury)&&Number.isFinite(f.food)&&Number.isFinite(f.manpower)));
  assert.ok(s.factions[faction].stability>=0&&s.factions[faction].stability<=100);
 }
 assert.ok(months===horizon||s.achievementState.finalized);
 if(strategy==='no-levies')assert.ok(attacks>0&&!recruits&&!reinforcements);
 if(['defensive','frontier-defense','forward-defense'].includes(strategy))assert.ok(holds>0);
 if(strategy==='aggressive')assert.ok(attacks>0);
 if(strategy==='low-recruitment')assert.ok(recruits<=horizon/12);
 if(process.env.SPQR_DIAGNOSE_RETREATS==='1'){
  const defenses=s.battles.filter(b=>b.defender.owner===faction&&!b.meeting);
  const troops=s.armies.filter(a=>a.owner===faction).reduce((sum,a)=>sum+a.men,0);
  const outcome=s.campaignOutcome;
  console.log(JSON.stringify({faction,strategy,reserveComparison,seed:startSeed,months,troops,
   defenses:defenses.length,prepared:defenses.filter(b=>b.defender.preparationPercent?.length).length,
   belowHalfSupply:defenses.filter(b=>b.defender.supply<.5).length,
   isolatedLosses:defenses.filter(b=>b.defender.cutOffInRout).length,
   outcome:outcome?.basis||outcome?.kind||s.achievementState.result||'ongoing',
   replacement:outcome?.replacement||null}));
 }
 const own=s.regions.filter(r=>r.owner===faction).length;
 if(paired){
  const {treasury,food,stability}=s.factions[faction];
  console.log(JSON.stringify({seed:startSeed,faction,strategy,months,loads,attacks,holds,recruits,decision,
   result:s.achievementState.result||'open',own,rome:region(s,'roma').owner,treasury,food,stability,debtMonths,hunger}));
  continue;
 }
 console.log(`${faction} ${strategy}: ${s.year}/${s.month}, seed ${startSeed}, months ${months}, holds ${holds}, reloads ${loads}, territories ${own}, Rome ${region(s,'roma').owner}, southern Italy ${region(s,'italiaS').owner}, attacks ${attacks}, recruits ${recruits}, reinforcements ${reinforcements}, treasury ${s.factions[faction].treasury}, food ${s.factions[faction].food}, outcome ${s.achievementState.result||s.campaignOutcome?.kind||'ongoing'}${horizon===120?', debt months '+debtMonths:''}`);
}
if(!repeatSeed){
const spectator=newGrandGame('egypt');let observed=0;
for(let month=0;month<36&&!spectator.achievementState.finalized;month++)if(advanceObservedMonth(spectator))observed++;
assert.equal(spectator.regions.length,121);
console.log(`egypt spectator: months ${observed}, Caesar ${spectator.regions.filter(r=>r.owner==='caesar').length} territories, Senate ${spectator.regions.filter(r=>r.owner==='senate').length}, Rome ${region(spectator,'roma').owner}, outcome ${spectator.achievementState.result||spectator.campaignOutcome?.kind||'ongoing'}`);
}
