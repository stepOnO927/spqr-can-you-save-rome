import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {newGrandGame,upgradeSave,tick,army,region,adjacent,moveArmy,previewMarch,recruit,holdPosition,strategicRetreat,armySupply,reserveFleet,orderFleet,nationalBudget,setTax,collectWarContributions,collectEmergencyProvisions,seizeAerarium,diplomacy,respondCivilSettlement,researchInnovation,adoptIdea,constructionCheck,startConstruction} from '../engine.js';
import {assessment,sendScouts,probePositions,requestReinforcements} from '../reconnaissance.js';
import {afterActionHtml} from '../recon-ui.js';
import {campaignEndingHtml} from '../achievement-ui.js';
import {endCampaign,revealedAchievements} from '../achievement-system.js';
import {normalizeProfile,recordCampaign} from '../legacy/legacy-core.js';
import {publicSettlementTerms} from '../campaign-outcome.js';
import {portZone,seaRoute} from '../naval.js';

// A changing-orders Caesar stress test. Every decision uses the public
// political map, own armies/resources, or the same dated report a player sees.
// This is an automated player path, not evidence of human-play balance.
// SPQR_ADAPTIVE_PRIORITY=cash compares workshop-first investment with the
// default food-first route while preserving the same military orders and seed.
// SPQR_ADAPTIVE_FISCAL=1 tries two months of high tax only during a cash
// deficit with adequate public support, then waits at least a year.
// SPQR_ADAPTIVE_RETREAT=1 lets weak armies fall back using only their own
// strength, morale, supply, and publicly visible political control.
// SPQR_ADAPTIVE_DEFEND_MONTHS holds the starting fronts before seeking an
// offensive objective, testing a cautious player policy on the same seed.
// SPQR_ADAPTIVE_OPENING_PUSH=1 accepts the first Italian offensive risk with
// Caesar's own 7,200-man, high-morale army instead of awaiting scout results.
// SPQR_ADAPTIVE_RECRUIT_THRESHOLD tests whether earlier paid replacement
// levies protect field strength better than waiting until an army collapses.
// SPQR_ADAPTIVE_LINK_UP holds XIII on the Italian frontier until VIII reaches
// the same position, avoiding a single-legion push into the Senate's interior.
// SPQR_ADAPTIVE_CORRIDOR takes the eastern inland road toward Rome, a route
// visible on the campaign map, rather than the shortest central path.
// SPQR_ADAPTIVE_TEMPO accepts early attacks by a strong, supplied formation
// without repeatedly pausing for scouting. It still uses only public control.
// SPQR_ADAPTIVE_FLEET_SHELTER sails to Narbo before laying up the coastal fleet.
// SPQR_ADAPTIVE_GARRISON raises a paid local levy to hold Rome after capture.
// SPQR_ADAPTIVE_ROUTE_SAFETY allows a same-distance port approach and avoids
// recently lost or revisited cells using only visible geography and battles.
// SPQR_ADAPTIVE_REAR_GUARD keeps VIII at owned Narbo, testing the cost of
// protecting a known western port instead of linking both legions in Italy.
// SPQR_ADAPTIVE_EARLY_ITALIAN_REINFORCE pays for XIII's first available
// Ariminum replacement before the visible frontier can face a counterattack.
let s=newGrandGame('caesar');
const difficulty=process.env.SPQR_ADAPTIVE_DIFFICULTY||'standard';
assert.ok(['standard','veteran'].includes(difficulty));
s.difficulty=difficulty;
let veteranPenalty=null;
if(difficulty==='veteran'){
 const command=s.factions.caesar;
 const penalty={treasury:Number(process.env.SPQR_ADAPTIVE_VETERAN_CASH??25),food:Number(process.env.SPQR_ADAPTIVE_VETERAN_FOOD??20),manpower:Number(process.env.SPQR_ADAPTIVE_VETERAN_MANPOWER??1500),stability:Number(process.env.SPQR_ADAPTIVE_VETERAN_STABILITY??5)};
 assert.ok(Object.values(penalty).every(value=>Number.isFinite(value)&&value>=0));
 veteranPenalty=penalty;
 command.treasury=Math.max(0,command.treasury-penalty.treasury);
 command.food=Math.max(0,command.food-penalty.food);
 command.manpower=Math.max(0,command.manpower-penalty.manpower);
 command.stability=Math.max(0,command.stability-penalty.stability);
}
const selectedSeed=Number(process.env.SPQR_ADAPTIVE_SEED||s.seed);
assert.ok(Number.isSafeInteger(selectedSeed)&&selectedSeed>0);
s.seed=selectedSeed;
const limit=Math.max(36,Math.min(120,Number(process.env.SPQR_ADAPTIVE_MONTHS)||120));
const front=process.env.SPQR_ADAPTIVE_FRONT||'west';
assert.ok(['west','italy'].includes(front));
const invest=process.env.SPQR_ADAPTIVE_INVEST==='1';
const policyIdea=process.env.SPQR_ADAPTIVE_POLICY_IDEA||'';
assert.ok(['','legion-training','tax-farming','central-administration','merchant-patronage','public-legal-reference'].includes(policyIdea));
const requirePolicy=process.env.SPQR_ADAPTIVE_REQUIRE_POLICY==='1';
assert.ok(!requirePolicy||policyIdea,'a required policy comparison needs a selected idea');
const fiscal=process.env.SPQR_ADAPTIVE_FISCAL==='1';
const retreat=process.env.SPQR_ADAPTIVE_RETREAT==='1';
const priority=process.env.SPQR_ADAPTIVE_PRIORITY||'food';
assert.ok(['food','cash'].includes(priority));
const detailedAudit=process.env.SPQR_ADAPTIVE_AUDIT==='1';
const defendMonths=Number(process.env.SPQR_ADAPTIVE_DEFEND_MONTHS||0);
assert.ok(Number.isInteger(defendMonths)&&defendMonths>=0&&defendMonths<=24);
const openingPush=process.env.SPQR_ADAPTIVE_OPENING_PUSH==='1';
const linkUp=process.env.SPQR_ADAPTIVE_LINK_UP==='1';
const corridor=process.env.SPQR_ADAPTIVE_CORRIDOR==='1';
const tempo=process.env.SPQR_ADAPTIVE_TEMPO==='1';
const fleetShelter=process.env.SPQR_ADAPTIVE_FLEET_SHELTER==='1';
const garrisonRome=process.env.SPQR_ADAPTIVE_GARRISON==='1';
const routeSafety=process.env.SPQR_ADAPTIVE_ROUTE_SAFETY==='1';
const rearGuard=process.env.SPQR_ADAPTIVE_REAR_GUARD==='1';
const earlyItalianReinforce=process.env.SPQR_ADAPTIVE_EARLY_ITALIAN_REINFORCE==='1';
const recruitThreshold=Number(process.env.SPQR_ADAPTIVE_RECRUIT_THRESHOLD||5000);
assert.ok(Number.isInteger(recruitThreshold)&&recruitThreshold>=5000&&recruitThreshold<=20000);
const log=[],snapshots=[],battleDetails=[],frontChanges=[],seenBattles=new Set(),orders=new Map(),goals=new Map(),retreatOrigins=new Map(),garrisonIds=new Set(),routeVisits=new Map();
let lastRecruitTurn=-Infinity,lastTaxBurstTurn=-Infinity,highTaxUntil=-Infinity,groupedAssaultBattles=0,earlyItalianReinforced=false;
let elapsedMonths=0,policyActiveMonths=0;
const act=(label,result)=>{if(result?.ok){log.push(`${s.year}/${s.month} ${label}`);return true}return false};
const owner=id=>region(s,id)?.owner;
const ours=()=>s.armies.filter(unit=>unit.owner==='caesar'&&unit.men>=600);
const fieldMen=()=>s.armies.filter(unit=>unit.owner==='caesar').reduce((total,unit)=>total+unit.men,0);
const ready=unit=>unit&&!unit.move&&!unit.siege&&!unit.reconPending&&!unit.trainingRemaining&&owner(unit.region)==='caesar';
const savedEvidence=state=>({date:`${state.year}/${state.month}`,battleIds:(state.battles||[]).map(battle=>battle.id),armies:state.armies.filter(unit=>unit.owner==='caesar').map(unit=>({id:unit.id,region:unit.region,men:unit.men,move:unit.move,siege:unit.siege,reconPending:unit.reconPending})),reports:(state.militaryRecon||[]).filter(report=>report.owner==='caesar').map(report=>({regionId:report.regionId,source:report.source,observationYear:report.observationYear,observationMonth:report.observationMonth,min:report.min,max:report.max})),outcome:state.campaignOutcome?.winner||state.civilWarOutcome?.winner||null});
const routeDistance=(from,to)=>{
 const queue=[[from,0]],seen=new Set([from]);
 for(let i=0;i<queue.length;i++){
  const [at,depth]=queue[i];if(at===to)return depth;
  for(const edge of adjacent(at,s))if(!edge.sea&&!seen.has(edge.to)){seen.add(edge.to);queue.push([edge.to,depth+1])}
 }
 return Infinity;
};
const nearestHostile=from=>s.regions.filter(site=>site.owner==='senate').sort((a,b)=>routeDistance(from,a.id)-routeDistance(from,b.id))[0]?.id;
function objectiveFor(unit){
 if(unit.id==='xiii'&&owner('roma')!=='caesar')return 'roma';
 if(unit.id==='xiii'&&owner('t016')!=='caesar')return 't016';
 if(unit.id==='viii'&&front==='italy'&&owner('roma')!=='caesar')return 'roma';
 if(unit.id==='viii'&&front==='west'&&owner('hispaniaN')!=='caesar')return 'hispaniaN';
 const held=goals.get(unit.id);
 if(held&&owner(held)==='senate')return held;
 const next=nearestHostile(unit.region);
 if(next)goals.set(unit.id,next);
 return next;
}
function nextStep(unit,goal){
 if(!goal||goal===unit.region)return null;
 const current=routeDistance(unit.region,goal),options=adjacent(unit.region,s).filter(edge=>!edge.sea).map(edge=>region(s,edge.to)).filter(site=>site&&['caesar','senate','rebels'].includes(site.owner)&&routeDistance(site.id,goal)<current+(routeSafety?1:0)&&previewMarch(s,unit.id,site.id).ok);
 if(!routeSafety)return options.sort((a,b)=>routeDistance(a.id,goal)-routeDistance(b.id)||Number(b.owner==='caesar')-Number(a.owner==='caesar'))[0]||null;
 const visitKey=`${unit.id}:${unit.region}`;if(!routeVisits.has(visitKey))routeVisits.set(visitKey,elapsedMonths);
 const score=site=>{
  const last=routeVisits.get(`${unit.id}:${site.id}`),revisit=last!=null&&elapsedMonths-last<8?30:0;
  const recentLoss=(s.battles||[]).some(battle=>battle.region===site.id&&[battle.attacker.owner,battle.defender.owner].includes('caesar')&&(battle.attackerWins?battle.attacker.owner:battle.defender.owner)!=='caesar'&&((s.year-battle.year)*12+s.month-battle.month)<=6)?30:0;
  const report=site.owner==='caesar'?null:assessment(s,unit.id,site.id)?.report;
  const reportedThreat=report?.age<=5&&report.max!=null?Math.max(0,report.max-unit.men*1.1)/300:0;
  return routeDistance(site.id,goal)*10+(site.owner==='caesar'?-2:0)+(site.port?-12:0)+(site.terrain==='hills'?2:0)+revisit+recentLoss+reportedThreat;
 };
 return options.sort((a,b)=>score(a)-score(b)||a.id.localeCompare(b.id))[0]||null;
}
function command(unit){
 if(!ready(unit))return;
 if(rearGuard&&unit.id==='viii'&&unit.region==='narbo'&&owner('narbo')==='caesar'){
  if(unit.stance!=='hold')act(`${unit.id} guards Narbo`,holdPosition(s,unit.id));return;
 }
 if(garrisonIds.has(unit.id)&&unit.region==='roma'&&owner('roma')==='caesar'){
  if(unit.stance!=='hold')act(`${unit.id} guards Rome`,holdPosition(s,unit.id));return;
 }
 if(elapsedMonths<defendMonths){if(unit.stance!=='hold')act(`${unit.id} holds ${unit.region} during opening defense`,holdPosition(s,unit.id));return}
 if(linkUp&&unit.id==='xiii'&&unit.region==='italiaN'&&owner('roma')==='senate'&&army(s,'viii')?.men>=2500&&army(s,'viii')?.region!=='italiaN'){
  if(unit.stance!=='hold')act(`${unit.id} holds Italian frontier for VIII`,holdPosition(s,unit.id));
  return;
 }
 if(retreat){
  const pressure=id=>adjacent(id,s).filter(edge=>!edge.sea&&owner(edge.to)==='senate').length;
  const currentPressure=pressure(unit.region),currentSupply=armySupply(s,unit),turn=s.year*12+s.month;
  const last=unit.lastStrategicRetreat?unit.lastStrategicRetreat.year*12+unit.lastStrategicRetreat.month:-Infinity;
  const repeated=retreatOrigins.get(`${unit.id}:${unit.region}`);
  if(currentPressure>0&&unit.morale>=30&&(currentSupply<.55||currentPressure>=2&&(unit.men<3000||unit.morale<45))&&turn-last>=3&&(repeated==null||turn-repeated>=12)){
   const destination=adjacent(unit.region,s).filter(edge=>!edge.sea&&owner(edge.to)==='caesar').map(edge=>({id:edge.to,supply:armySupply(s,{...unit,region:edge.to}),pressure:pressure(edge.to)})).filter(site=>site.supply>=currentSupply-.05&&(site.pressure<currentPressure||site.supply>currentSupply+.2)).sort((a,b)=>a.pressure-b.pressure||b.supply-a.supply)[0];
   const origin=unit.region;
   if(destination&&act(`${unit.id} retreats to ${destination.id} (morale ${unit.morale}, supply ${currentSupply.toFixed(2)})`,strategicRetreat(s,unit.id,destination.id))){retreatOrigins.set(`${unit.id}:${origin}`,turn);return}
  }
 }
 const goal=objectiveFor(unit),corridorRoute={italiaN:'t013',t013:'t012',t012:'t014',t014:'roma'};
 const corridorTarget=corridor&&unit.id==='xiii'&&owner('roma')==='senate'&&corridorRoute[unit.region];
 const target=corridorTarget&&previewMarch(s,unit.id,corridorTarget).ok?region(s,corridorTarget):nextStep(unit,goal);
 if(!target){if(unit.stance!=='hold')act(`${unit.id} holds ${unit.region}`,holdPosition(s,unit.id));return}
 if(target.owner==='caesar'){act(`${unit.id} repositions ${target.id}`,moveArmy(s,unit.id,target.id));return}
 if(openingPush&&unit.id==='xiii'&&elapsedMonths===0&&unit.region==='cisalpine'&&target.id==='italiaN'&&unit.men>=6000&&unit.morale>=70){
  if(act(`${unit.id} accepts opening Italian uncertainty at ${target.id}`,moveArmy(s,unit.id,target.id)))return;
 }
 const partners=ours().filter(other=>other.id!==unit.id&&ready(other)&&other.region===unit.region&&previewMarch(s,other.id,target.id).ok);
 const combined=[unit,...partners],combinedMen=combined.reduce((total,member)=>total+member.men,0);
 const attackTogether=label=>{for(const member of combined)act(`${member.id} ${label} ${target.id}`,moveArmy(s,member.id,target.id))};
 const intel=assessment(s,unit.id,target.id),report=intel?.report;
 if(tempo&&elapsedMonths<12&&combinedMen>=6000&&combined.every(member=>member.morale>=60&&armySupply(s,member)>=.65)){
  attackTogether('presses early offensive despite uncertain enemy strength');return;
 }
 if(!report||report.age>3){
  if(ours().some(other=>other.id!==unit.id&&other.reconPending?.kind==='scouts'&&other.reconPending.regionId===target.id))return;
  if(act(`${unit.id} scouts ${target.id}`,sendScouts(s,unit.id,target.id)))return;
  if(act(`${unit.id} probes ${target.id}`,probePositions(s,unit.id,target.id)))return;
  if(combinedMen>=6000&&combined.every(member=>member.morale>=45))attackTogether('accepts combined unscouted risk');
  else if(unit.men>=4500&&unit.morale>=50)act(`${unit.id} accepts unscouted risk ${target.id}`,moveArmy(s,unit.id,target.id));
  return;
 }
 if(report.max!=null&&report.max>unit.men*.95&&unit.men<7500&&s.factions.caesar.treasury>=24&&s.factions.caesar.food>=12){
  if(act(`${unit.id} reinforces near ${target.id}`,requestReinforcements(s,unit.id)))return;
 }
 const waited=orders.get(`${unit.id}:${target.id}`)||0;
 if(report.max!=null&&report.max<=combinedMen*1.15&&combined.every(member=>member.morale>=42)||waited>=2&&combinedMen>=5000&&combined.every(member=>member.morale>=55)){
  attackTogether(`attacks (${intel.risk})`);orders.delete(`${unit.id}:${target.id}`);
 }else orders.set(`${unit.id}:${target.id}`,waited+1);
}
function maintainEconomy(){
 if(!invest)return;
 const faction=s.factions.caesar,knowledge=s.development.caesar,budget=nationalBudget(s,'caesar');
 const foodWorks=s.regions.filter(site=>site.owner==='caesar'&&['irrigation','grain-mill'].some(id=>site.buildings.includes(id)||site.construction?.buildingId===id)).length;
 const craftWorks=s.regions.filter(site=>site.owner==='caesar'&&(site.buildings.includes('workshop')||site.construction?.buildingId==='workshop')).length;
 const needFood=budget.foodNet<1&&foodWorks<3;
 const needCash=budget.projectedNet<-2&&craftWorks<4;
 const cashFirst=priority==='cash'&&needCash;
 const research=cashFirst&&!knowledge.knownMaterial.includes('craft-workshops')?'craft-workshops':needFood&&!knowledge.knownMaterial.includes('water-control')?'water-control':!needFood&&needCash&&!knowledge.knownMaterial.includes('craft-workshops')?'craft-workshops':null;
 if(research&&!knowledge.research&&faction.treasury>=70)act(`research ${research}`,researchInnovation(s,'caesar','material',research));
 const building=cashFirst&&knowledge.knownMaterial.includes('craft-workshops')?'workshop':needFood&&knowledge.knownMaterial.includes('water-control')?'irrigation':!needFood&&needCash&&knowledge.knownMaterial.includes('craft-workshops')?'workshop':null;
 if(!building||faction.treasury<60)return;
 const safety=site=>Math.min(12,routeDistance(site.id,nearestHostile(site.id)));
 const sites=s.regions.filter(site=>site.owner==='caesar'&&site.loyalty>=50).sort((a,b)=>safety(b)-safety(a)||b.loyalty-a.loyalty);
 const site=sites.find(candidate=>constructionCheck(s,'caesar',candidate.id,building).ok);
 if(site)act(`build ${building} ${site.id}`,startConstruction(s,'caesar',site.id,building));
}
function manageTax(){
 if(!fiscal)return;
 const turn=s.year*12+s.month,f=s.factions.caesar;
 if(f.tax==='high'&&turn>=highTaxUntil){assert.equal(setTax(s,'caesar','normal'),true);log.push(`${s.year}/${s.month} end emergency high taxation`);return}
 const owned=s.regions.filter(site=>site.owner==='caesar'),average=(key)=>owned.reduce((sum,site)=>sum+(site[key]??site.loyalty),0)/Math.max(1,owned.length);
 if(f.tax!=='high'&&turn-lastTaxBurstTurn>=12&&f.treasury<70&&nationalBudget(s,'caesar').projectedNet<-5&&f.stability>=45&&average('loyalty')>=65&&average('civicSatisfaction')>=60){
  assert.equal(setTax(s,'caesar','high'),true);lastTaxBurstTurn=turn;highTaxUntil=turn+2;log.push(`${s.year}/${s.month} begin two-month emergency taxation`);
 }
}
function maintainPolicy(){
 if(!policyIdea)return;
 const d=s.development.caesar,f=s.factions.caesar;
 if(Object.values(d.slots).some(slots=>slots.includes(policyIdea))||d.adoption)return;
 if(!d.knownIdeas.includes(policyIdea)){
  if(!d.research&&f.treasury>=35)act(`research idea ${policyIdea}`,researchInnovation(s,'caesar','idea',policyIdea));
  return;
 }
 if(f.treasury>=15)act(`adopt idea ${policyIdea}`,adoptIdea(s,'caesar',policyIdea,0));
}

if(fleetShelter)act('sail Adriatic fleet to Narbo for safer reserve',orderFleet(s,'caesar','caesar-adriatic','return','narbo'));
else act('reserve Adriatic fleet',reserveFleet(s,'caesar','caesar-adriatic'));
for(let elapsed=0;elapsed<limit&&!s.achievementState.finalized;elapsed++){
 elapsedMonths=elapsed;
 if(fleetShelter){
  const coastal=s.naval.fleets.find(f=>f.id==='caesar-adriatic');
  if(coastal?.port&&owner(coastal.port)==='caesar'&&!coastal.reserve&&!coastal.order)act(`reserve Adriatic fleet at ${coastal.port}`,reserveFleet(s,'caesar',coastal.id));
  if(coastal&&!coastal.reserve&&(!coastal.order||coastal.order.kind==='return'&&owner(coastal.order.targetPort)!=='caesar')){
   const ports=s.regions.filter(site=>site.owner==='caesar'&&site.port).map(site=>({id:site.id,path:seaRoute(coastal.zone,portZone(site.id))})).filter(site=>site.path).sort((a,b)=>a.path.length-b.path.length);
   const nearest=ports[0];
   if(nearest&&nearest.id!==coastal.order?.targetPort)act(`reroute Adriatic fleet to owned ${nearest.id}`,orderFleet(s,'caesar',coastal.id,'return',nearest.id));
  }
 }
 if(s.pendingCivilSettlement){
  assert.deepEqual(revealedAchievements(s),[]);
  assert.equal(respondCivilSettlement(s,false).ok,true,'the active Caesar route declines a proposed surrender and continues');
  log.push(`${s.year}/${s.month} rejects Senate settlement offer`);
 }
 const f=s.factions.caesar,budget=nationalBudget(s,'caesar');
 if(f.treasury<35&&budget.projectedNet<0)act('collect war contributions',collectWarContributions(s,'caesar'));
 if(f.food<18&&budget.foodNet<0)act('collect emergency provisions',collectEmergencyProvisions(s,'caesar'));
 if(owner('roma')==='caesar'&&!s.aerariumSeizure&&f.treasury<55)act('take the Aerarium',seizeAerarium(s,'caesar'));
 manageTax();
 maintainEconomy();
 maintainPolicy();
 const italianLegion=army(s,'xiii');
 if(earlyItalianReinforce&&!earlyItalianReinforced&&italianLegion?.region==='italiaN'&&italianLegion.men<7000&&ready(italianLegion))earlyItalianReinforced=act('pay for XIII replacements at Ariminum',requestReinforcements(s,'xiii'));
 const turn=s.year*12+s.month;
 if(fieldMen()<recruitThreshold&&f.treasury>=24&&f.food>=12&&f.manpower>=3000&&turn-lastRecruitTurn>=6){
  const sites=s.regions.filter(site=>site.owner==='caesar'&&site.loyalty>=45&&site.food>0).sort((a,b)=>{
   const aFront=nearestHostile(a.id),bFront=nearestHostile(b.id);
   return (b.loyalty+b.food*3-(bFront?routeDistance(b.id,bFront)*4:0))-(a.loyalty+a.food*3-(aFront?routeDistance(a.id,aFront)*4:0));
  });
  for(const site of sites)if(recruit(s,site.id,'caesar')){lastRecruitTurn=turn;log.push(`${s.year}/${s.month} recruit a replacement at ${site.id}`);break}
 }
 if(garrisonRome&&owner('roma')==='caesar'&&f.treasury>=30&&f.food>=12&&f.manpower>=3000&&!ours().some(unit=>garrisonIds.has(unit.id)&&unit.region==='roma')&&ours().some(unit=>unit.region==='roma'&&unit.men>=4500)){
  const before=new Set(s.armies.map(unit=>unit.id));
  if(recruit(s,'roma','caesar')){
   const guard=s.armies.find(unit=>!before.has(unit.id)&&unit.owner==='caesar'&&unit.region==='roma');
   if(guard){garrisonIds.add(guard.id);log.push(`${s.year}/${s.month} recruit Rome garrison ${guard.id}`)}
  }
 }
 const terms=publicSettlementTerms(s,'caesar','senate');
 if(elapsed%3===0&&terms?.strategicReady&&terms.initial-terms.held>=terms.requiredLosses&&f.treasury>=4&&f.legitimacy>=35&&f.stability>=30){
  const accepted=diplomacy(s,'caesar','senate','settlement');
  log.push(`${s.year}/${s.month} settlement offered: ${accepted?'accepted':'refused'}`);
 }
 for(const unit of ours().sort((a,b)=>Number(b.id==='xiii')-Number(a.id==='xiii')||Number(b.id==='viii')-Number(a.id==='viii')||b.men-a.men))command(unit);
 const turnBudget=detailedAudit?nationalBudget(s,'caesar'):null;
 const controlBefore=new Map(s.regions.map(site=>[site.id,site.owner]));
 tick(s);
 if(policyIdea&&Object.values(s.development.caesar.slots).some(slots=>slots.includes(policyIdea)))policyActiveMonths++;
 for(const site of s.regions)if(controlBefore.get(site.id)!==site.owner)frontChanges.push({date:`${s.year}/${s.month}`,region:site.id,from:controlBefore.get(site.id),to:site.owner});
 for(const battle of s.battles||[])if(!seenBattles.has(battle.id)){
  seenBattles.add(battle.id);
  if(battle.attacker.owner==='caesar'&&battle.attacker.formations?.length>1)groupedAssaultBattles++;
  if([battle.attacker.owner,battle.defender.owner].includes('caesar')){
   battleDetails.push({date:`${battle.year}/${battle.month}`,region:battle.region,winner:battle.attackerWins?battle.attacker.owner:battle.defender.owner,attacker:{owner:battle.attacker.owner,men:battle.attacker.men,morale:battle.attacker.morale,supply:battle.attacker.supply,losses:battle.lossA},defender:{owner:battle.defender.owner,men:battle.defender.men,morale:battle.defender.morale,supply:battle.defender.supply,losses:battle.lossD},terrain:battle.terrain,roll:battle.roll});
   for(const language of ['en','zh'])assert.match(afterActionHtml(battle,'caesar',language),language==='zh'?/战后复盘/:/AFTER-ACTION REVIEW/);
   log.push(`${battle.year}/${battle.month} battle ${battle.region}: ${battle.attackerWins?battle.attacker.owner:battle.defender.owner} won`);
  }
 }
 assert.equal(s.regions.length,121);
 assert.ok(s.armies.every(unit=>Number.isFinite(unit.men)&&unit.men>=0));
 assert.ok(Object.values(s.factions).every(faction=>[faction.treasury,faction.food,faction.manpower].every(Number.isFinite)));
 if(detailedAudit||elapsed%6===5||s.achievementState.finalized)snapshots.push({date:`${s.year}/${s.month}`,territories:s.regions.filter(site=>site.owner==='caesar').length,rome:owner('roma'),treasury:f.treasury,food:f.food,tax:f.tax,stability:f.stability,activeIdeas:Object.values(s.development.caesar.slots).flat().filter(Boolean),averageLoyalty:Math.round(s.regions.filter(site=>site.owner==='caesar').reduce((sum,site)=>sum+site.loyalty,0)/Math.max(1,s.regions.filter(site=>site.owner==='caesar').length)),net:nationalBudget(s,'caesar').projectedNet,foodNet:nationalBudget(s,'caesar').foodNet,field:fieldMen(),battles:seenBattles.size,armies:['xiii','viii'].map(id=>{const unit=army(s,id);return unit?{id,region:unit.region,siteOwner:owner(unit.region),men:unit.men,move:unit.move?.to||null,siege:unit.siege?.regionId||null,recon:!!unit.reconPending,training:unit.trainingRemaining||0}:null}),...(detailedAudit?{turnBudget:{tax:turnBudget.tax,armyUpkeep:turnBudget.armyUpkeep,navyUpkeep:turnBudget.navyUpkeep,buildingIncome:turnBudget.buildingIncome,buildingUpkeep:turnBudget.buildingUpkeep,ideaUpkeep:turnBudget.ideaUpkeep,projectedNet:turnBudget.projectedNet,foodProduction:turnBudget.foodProduction,foodConsumption:turnBudget.foodConsumption,foodNet:turnBudget.foodNet}}:{})});
 if([11,35,71].includes(elapsed)&&!s.achievementState.finalized){
  const before=savedEvidence(s);
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(savedEvidence(s),before);
  log.push(`${s.year}/${s.month} reload`);
 }
 if(!s.achievementState.finalized)assert.deepEqual(revealedAchievements(s),[]);
}
if(requirePolicy)assert.ok(policyActiveMonths>0,`${policyIdea} never became active, so this route cannot measure its equipped effect`);
const result={seed:selectedSeed,difficulty,veteranPenalty,front,invest,policyIdea,policyActiveMonths,priority,fiscal,retreat,defendMonths,openingPush,linkUp,corridor,tempo,fleetShelter,garrisonRome,routeSafety,rearGuard,earlyItalianReinforce,earlyItalianReinforced,recruitThreshold,date:`${s.year}/${s.month}`,finalized:s.achievementState.finalized,outcome:s.achievementState.finalized?s.achievementState.result:s.campaignOutcome?.winner||'ongoing',civilWarWinner:s.campaignOutcome?.winner||s.civilWarOutcome?.winner||null,endingMethod:s.achievementState.summary?.method||null,civilWarKind:s.campaignOutcome?.kind||s.civilWarOutcome?.kind||null,territories:s.regions.filter(site=>site.owner==='caesar').length,rome:owner('roma'),treasury:s.factions.caesar.treasury,food:s.factions.caesar.food,field:fieldMen(),battles:seenBattles.size,groupedAssaultBattles,snapshots,battleDetails,frontChanges,log};
if(process.env.SPQR_ADAPTIVE_FINALIZE==='1'&&s.victory&&!s.achievementState.finalized){
 assert.deepEqual(revealedAchievements(s),[],'continuing after victory must keep achievements private');
 const finished=endCampaign(s,'retired');assert.equal(finished.ok,true);
 assert.equal(s.achievementState.result,'victory');
 const earned=revealedAchievements(s),englishEnding=campaignEndingHtml(s,'en'),chineseEnding=campaignEndingHtml(s,'zh');
 assert.match(englishEnding,/History in Your Hands/);
 assert.match(chineseEnding,/执掌历史/);
 for(const {definition} of earned){
  assert.ok(englishEnding.includes(definition.name[0]),`English ending omits ${definition.id}`);
  assert.ok(chineseEnding.includes(definition.name[1]),`Chinese ending omits ${definition.id}`);
 }
 const profile=normalizeProfile({}),awarded=recordCampaign(profile,s),coins=profile.coins;
 assert.ok(awarded.includes('victory'));
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(endCampaign(restored,'retired').ok,false);
 assert.deepEqual(recordCampaign(profile,restored),[]);
 assert.equal(profile.coins,coins);
 result.continuedUnfinalized=true;
 result.finalized=true;
 result.finalReview={revealed:revealedAchievements(restored).map(item=>item.id),coinsClaimed:coins-150,repeatClaim:0};
}
if(process.env.SPQR_ADAPTIVE_OUTPUT)writeFileSync(process.env.SPQR_ADAPTIVE_OUTPUT,JSON.stringify(result,null,2));
if(process.env.SPQR_ADAPTIVE_SAVE_OUTPUT)writeFileSync(process.env.SPQR_ADAPTIVE_SAVE_OUTPUT,JSON.stringify(s));
console.log(JSON.stringify(result,null,2));
