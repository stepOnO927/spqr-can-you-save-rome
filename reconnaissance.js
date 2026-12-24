import {observationIndex as observedAt,arrivalIndex,intelligenceAge} from './campaign-calendar.js';
import {moraleAfterLoss} from './morale.js';
import {adjacent, army, region, isWar, nationalBudget} from './engine.js';
import {activeEffects} from './development.js?v=20261213';
import {recordEvent} from './campaign-reports.js?v=20261213';
import {armySupply,encircled} from './grand-operations.js?v=20261213';

const draw=s=>{s.reconSeed??=((s.seed??1)^0x9e3779b9)>>>0;s.reconSeed=(Math.imul(s.reconSeed,1664525)+1013904223)>>>0;return s.reconSeed/4294967296};
const scoutBonus=(s,owner)=>Math.min(.2,Math.max(0,activeEffects(s,owner).scoutReliability||0));
// Contact is conditional. Only the terrain and our own policy affect this
// preview, so it cannot distinguish an empty plain from an occupied one.
function probeExposure(effects,target){
 const reduction=target.terrain==='plain'?(effects.plainProbeConcealment||0):0;
 return Math.max(0,55-Math.round(reduction*100));
}
const hasEstimate=r=>Number.isFinite(r.min)&&Number.isFinite(r.max)&&r.min>=0&&r.max>=r.min;
// A wide estimate may overlap two mutually exclusive observations. The
// council needs the conflicting pair even when neither is the lead report.
export function conflictingPair(lead,reports){
 if(!lead||observedAt(lead)==null)return [];
 const current=reports.filter(r=>observedAt(r)===observedAt(lead)&&r.owner===lead.owner&&r.regionId===lead.regionId&&hasEstimate(r));
 for(let i=0;i<current.length;i++){
  const a=current[i];
  for(let j=i+1;j<current.length;j++){
   const b=current[j];
   if(a.source!==b.source&&Math.max(a.min,b.min)>Math.min(a.max,b.max))return [a,b];
  }
 }
 return [];
}
export function reconReports(s,owner,regionId){
 const reports=(s.militaryRecon||[]).filter(r=>r.owner===owner&&r.regionId===regionId&&intelligenceAge(s,r)!=null)
  .sort((a,b)=>observedAt(b)-observedAt(a)||arrivalIndex(b)-arrivalIndex(a));
 const conflicts=new Map();
 return reports.map(report=>{
  const age=intelligenceAge(s,report);
  // Armies can move between monthly observations. Only a separately sourced
  // report from the same observed month can verify or contradict this one.
  const month=observedAt(report);
  if(!conflicts.has(month))conflicts.set(month,conflictingPair(report,reports).length>0);
  const disputed=conflicts.get(month);
  const corroborated=hasEstimate(report)&&reports.some(r=>r.source!==report.source&&observedAt(r)===month&&
   hasEstimate(r)&&Math.max(report.min,r.min)<=Math.min(report.max,r.max));
  const confidence=age>6?'outdated':disputed?'disputed':!hasEstimate(report)?'rumor':report.source==='battle'?(age<=1?'confirmed':'highly credible'):corroborated?'highly credible':'unverified';
  return {...report,observationYear:report.observationYear??report.year,observationMonth:report.observationMonth??report.month,arrivalYear:report.arrivalYear??report.year,arrivalMonth:report.arrivalMonth??report.month,age,confidence,corroborated,disputed,reliability:report.reliability??(report.source==='probe'?'medium':'low')};
 });
}
export function latestRecon(s,owner,regionId){
 return reconReports(s,owner,regionId)[0]||null;
}
export function firstHostileOnRoute(s,armyId,destination,plan){
 const unit=army(s,armyId);
 if(!unit||!plan?.hostile)return null;
 const step=plan.path?.find(x=>region(s,x.id)?.owner!==unit.owner);
 const regionId=step?.id||destination;
 return {regionId,adjacent:adjacent(unit.region,s).some(x=>x.to===regionId&&!x.sea),travelMonths:step?plan.path.slice(0,plan.path.indexOf(step)+1).reduce((total,x)=>total+x.months,0):plan.months};
}
// The council and the order must stop at the same hostile step. Later legs
// may include a crossing that is irrelevant to this first engagement.
export function marchAssessment(s,armyId,destination,plan,threat=firstHostileOnRoute(s,armyId,destination,plan)){
 if(!threat)return null;
 const path=plan.path?.slice(0,plan.path.findIndex(step=>step.id===threat.regionId)+1);
 const intel=assessment(s,armyId,threat.regionId,{...plan,path,months:threat.travelMonths,sea:path?path.some(step=>step.sea):plan.sea});
 return intel?{...intel,orderDate:{year:s.year,month:s.month}}:null;
}

// Sample only delivered reports, before this battle adds its own contact.
// An update can arrive late even when its observation predates the order.
export function intelAtContact(s,unit){
 const intel=unit.attackIntel;
 if(!intel?.orderDate||unit.owner!==s.player)return intel||null;
 const start=arrivalIndex(intel.orderDate);
 if(start==null)return intel;
 const update=reconReports(s,unit.owner,intel.regionId).find(r=>arrivalIndex(r)>start);
 return update?{...intel,enRouteReport:update}:intel;
}
function supplyExposure(s,unit,target,plan){
 if(!s.grandMap||target.owner===unit.owner||plan?.path?.at(-1)?.sea||plan?.sea)return null;
 const approaches=adjacent(target.id,s).filter(edge=>!edge.sea&&region(s,edge.to)?.owner===unit.owner);
 if(approaches.length!==1)return null;
 const approach=region(s,approaches[0].to);
 const hostileFlanks=adjacent(approach.id,s).filter(edge=>!edge.sea&&edge.to!==target.id&&isWar(s,unit.owner,region(s,edge.to)?.owner)).length;
 if(!hostileFlanks)return null;
 return {approachId:approach.id,approachName:[...approach.name],hostileFlanks};
}
// A stack of reports from a single source must not push the contrary
// estimate out of the four entries carried into battle and the review.
function briefingReports(reports){
 const shown=reports.slice(0,4),lead=shown[0];
 if(!lead?.disputed||reports.length<=4)return shown;
 const required=new Set([lead,...conflictingPair(lead,reports)]);
 for(const r of reports)if(required.size<4)required.add(r);
 return reports.filter(r=>required.has(r));
}
export function assessment(s,armyId,regionId,plan=null){
 const unit=army(s,armyId),target=region(s,regionId);
 if(!unit||!target||unit.owner!==s.player)return null;
 const reports=reconReports(s,unit.owner,regionId),report=reports[0]||null;
 const sighting=Object.values(s.knowledge?.[unit.owner]?.[target.owner]?.sightings||{}).filter(x=>x.region===regionId&&intelligenceAge(s,x)!=null)
  .sort((a,b)=>observedAt(b)-observedAt(a))[0];
 const confidence=report?.confidence||(sighting?'rumor':'unknown'),faction=s.factions[unit.owner],food=faction.food;
 const budget=s.grandMap?nationalBudget(s,unit.owner):null;
 const fortReport=reports.find(item=>item.defensive?.fort!=null)||null;
 const localSite=region(s,unit.region),localSupply=armySupply(s,unit),isolated=!!(s.grandMap&&encircled(s,unit));
 const reinforcementProjectedLoss=!unit.move?.sea&&localSupply<.5?Math.max(1,Math.round((unit.men+3000)*(isolated?.06:.02))):0;
 const effects=activeEffects(s,unit.owner);
 const probeAlertPercent=available(s,unit,target)?probeExposure(effects,target):null;
 return {friendly:unit.men,morale:unit.morale,commander:[...unit.commander],probeAlertPercent,doctrineAttack:effects.combatAttack||0,terrain:target.terrain,fort:fortReport?.defensive.fort??null,fortReport,
  regionId,owner:target.owner,report,sighting:sighting?{year:sighting.observationYear??sighting.year,month:sighting.observationMonth??sighting.month,region:sighting.region,age:intelligenceAge(s,sighting)}:null,
  risk:!report||report.age+(plan?.months??1)>6||!['confirmed','highly credible'].includes(confidence)?'high uncertainty':report.max>unit.men?'high':'uncertain',
  food,campaignBudget:budget?{treasury:faction.treasury,unpaidMonths:faction.unpaidMonths||0,food,treasuryNet:budget.projectedNet,foodNet:budget.foodNet}:null,
  // Keep the local route factor separate from national food. The combat
  // simulation multiplies them once; the review must not imply a second loss.
  supply:Math.round(100*localSupply),reinforcementLocalLoyalty:localSite?.owner===unit.owner?localSite.loyalty:null,reinforcementIsolated:isolated,reinforcementProjectedLoss,reinforcementMoraleLoss:reinforcementProjectedLoss?(isolated?5:2):0,travelMonths:plan?.months??1,landing:!!(plan?.path?.at(-1)?.sea??plan?.sea),supplyExposure:supplyExposure(s,unit,target,plan),reinforcementRisk:'possible',reports:briefingReports(reports)};
}
function available(s,unit,target){return !!(unit&&target&&!unit.move&&!unit.siege&&!unit.reconPending&&!unit.trainingRemaining&&unit.men>0&&adjacent(unit.region,s).some(x=>x.to===target.id&&!x.sea)&&isWar(s,unit.owner,target.owner));}
export function sendScouts(s,armyId,regionId,actor=s.player){
 const unit=army(s,armyId),target=region(s,regionId);
 if(!unit||unit.owner!==actor||!available(s,unit,target))return {ok:false,reason:'unavailable'};
 if(s.factions[unit.owner].treasury<4||s.factions[unit.owner].food<2)return {ok:false,reason:'resources'};
 s.factions[unit.owner].treasury-=4;s.factions[unit.owner].food-=2;
 const observedEnemy=s.armies.filter(a=>a.region===regionId&&a.owner!==unit.owner&&!a.move&&a.men>0);
 // Patrols can encounter a column on their own road. Keep it out of the
 // stationary estimate, and snapshot the route before either army moves.
 const approaching=s.armies.some(a=>a.region===regionId&&a.owner===target.owner&&a.men>0&&a.move?.to===unit.region&&!a.move.sea);
 unit.reconPending={regionId,remaining:1,kind:'scouts',...(approaching?{observedApproach:unit.region}:{}),observationYear:s.year,observationMonth:s.month,observedCount:observedEnemy.reduce((n,a)=>n+a.men,0),observedPresence:observedEnemy.length>0,observedFort:target.fort,scoutBonus:scoutBonus(s,unit.owner)};
 return {ok:true,months:1};
}
export function probePositions(s,armyId,regionId,actor=s.player){
 const unit=army(s,armyId),target=region(s,regionId);
 if(!unit||unit.owner!==actor||!available(s,unit,target))return {ok:false,reason:'unavailable'};
 if(s.factions[unit.owner].food<3)return {ok:false,reason:'resources'};
 s.factions[unit.owner].food-=3;
 const enemy=s.armies.filter(a=>a.region===regionId&&a.owner!==unit.owner&&!a.move&&a.men>0),count=enemy.reduce((n,a)=>n+a.men,0);
 const bonus=scoutBonus(s,unit.owner),observed=draw(s)<(count?.72+bonus:.32+bonus),enemyDetected=enemy.some(a=>a.owner===target.owner)&&draw(s)<probeExposure(activeEffects(s,unit.owner),target)/100,loss=Math.min(unit.men-1,Math.round((count?unit.men*.012:unit.men*.003)*draw(s)));
 unit.men-=Math.max(0,loss);unit.morale=moraleAfterLoss(unit.morale,(loss>0?2:0),20);
 if(enemyDetected){
  const alerts=s.militaryAlerts||=[];
  const duplicate=alerts.some(a=>a.owner===target.owner&&a.regionId===regionId&&a.year===s.year&&a.month===s.month);
  if(!duplicate&&target.owner===s.player){
   // The defenders know where they made contact, not which army sent it.
   recordEvent(s,{type:'probeAlert',category:'military',severity:'major',notify:true,
    factionId:s.player,regionId});
  }
  alerts.push({owner:target.owner,regionId,observedFrom:unit.region,year:s.year,month:s.month});
 }
 // A probe is limited contact, not a full battle or free movement.
 unit.reconPending={regionId,remaining:1,kind:'probe',loss};
 const report=makeReport(s,unit,target,'probe',count,observed,enemy,{scoutBonus:bonus});
 return {ok:true,loss,enemyDetected,report};
}
export function delayAttack(s,armyId,regionId,actor=s.player){
 const unit=army(s,armyId),target=region(s,regionId);
 if(!unit||unit.owner!==actor||!available(s,unit,target))return {ok:false,reason:'unavailable'};
 unit.delayedTarget={regionId,year:s.year,month:s.month};return {ok:true,months:1};
}
export function markReconRegion(s,armyId,regionId,actor=s.player){
 const unit=army(s,armyId),target=region(s,regionId);
 if(!unit||unit.owner!==actor||!target||!adjacent(unit.region,s).some(x=>x.to===regionId&&!x.sea))return {ok:false,reason:'unavailable'};
 s.warCouncilMarks||=[];const key=`${actor}:${regionId}`,at=s.warCouncilMarks.findIndex(x=>x.key===key);
 if(at>=0)s.warCouncilMarks.splice(at,1);else s.warCouncilMarks.push({key,owner:actor,regionId,year:s.year,month:s.month});
 return {ok:true,marked:at<0};
}
export function requestReinforcements(s,armyId,actor=s.player){
 const unit=army(s,armyId),site=unit&&region(s,unit.region),f=unit&&s.factions[unit.owner];
 if(!unit||unit.owner!==actor||!site||site.owner!==unit.owner||unit.move||unit.siege||unit.reconPending||unit.trainingRemaining||unit.men<=0)return {ok:false,reason:'unavailable'};
 if(f.treasury<24||f.food<6||f.manpower<3000)return {ok:false,reason:'resources'};
 f.treasury-=24;f.food-=6;f.manpower-=3000;site.loyalty=Math.max(0,site.loyalty-3);
 unit.reconPending={kind:'reinforce',remaining:1,regionId:site.id};
 return {ok:true,months:1};
}
function makeReport(s,unit,target,source,count,detected,enemy,observed=null){
 const bonus=Math.min(.2,Math.max(0,observed?.scoutBonus||0));
 const error=(draw(s)-.5)*(source==='probe'?.55:1.1)*(1-bonus),misinformation=draw(s)<Math.max(.04,(source==='probe'?.13:.25)-bonus*.6);
 const observedCount=misinformation?Math.round(count*(.35+draw(s)*1.6)):count;
 const estimate=detected?Math.max(0,Math.round(observedCount*(1+error)/500)*500):null;
 const spread=(source==='probe'?.32:.55)-bonus*.5;
 const report={owner:unit.owner,armyId:unit.id,regionId:target.id,year:s.year,month:s.month,source,
  observationYear:observed?.observationYear??s.year,observationMonth:observed?.observationMonth??s.month,arrivalYear:s.year,arrivalMonth:s.month,
  min:estimate==null?null:Math.max(0,Math.floor(estimate*(1-spread)/500)*500),max:estimate==null?null:Math.max(500,Math.ceil(estimate*(1+spread)/500)*500),
  confidence:detected?'unverified':'rumor',reliability:source==='probe'?'medium':'low',positions:detected?(enemy.length?'enemy formations suspected in theater':'no formation found on observed route'):'positions unconfirmed',
  defensive:source==='probe'&&detected?{fort:Math.max(0,(observed?.observedFort??target.fort)+(draw(s)<.7?0:draw(s)<.5?-1:1))}:null,
  misinformationRisk:source==='probe'?'moderate':'high'};
 (s.militaryRecon||=[]).unshift(report);s.militaryRecon=s.militaryRecon.slice(0,80);
 return report;
}
export function advanceRecon(s){
 for(const unit of s.armies){if(!unit.reconPending)continue;unit.reconPending.remaining--;
  if(unit.reconPending.remaining>0)continue;
  const {kind,regionId,observationYear,observationMonth,observedCount,observedPresence,observedFort,observedApproach,scoutBonus=0}=unit.reconPending;unit.reconPending=null;
  if(kind==='reinforce'){if(region(s,regionId)?.owner===unit.owner){unit.men+=3000;unit.morale=Math.round((unit.morale*(unit.men-3000)+58*3000)/unit.men);if(unit.owner===s.player)s.log.unshift({year:s.year,month:s.month,en:`Reinforcements joined ${unit.name[0]}.`,zh:`增援已加入${unit.name[1]}。`})}continue}
  if(kind!=='scouts')continue;
  const target=region(s,regionId);if(!target)continue;
  const enemy=observedCount==null?s.armies.filter(a=>a.region===regionId&&a.owner!==unit.owner&&!a.move&&a.men>0):observedPresence?[{}]:[];
  const count=observedCount??enemy.reduce((n,a)=>n+a.men,0),detectionRoll=draw(s),detected=detectionRoll<(count?.65+scoutBonus:.42+scoutBonus);
  const report=makeReport(s,unit,target,'scouts',count,detected,enemy,{observationYear,observationMonth,observedFort,scoutBonus});
  if(observedApproach&&detectionRoll<.65+scoutBonus){
   const home=region(s,observedApproach);
   if(home){
    report.roadWarning={to:home.id,name:[...home.name]};
    if(!enemy.length&&detected)report.positions='no stationary formation sighted';
   }
  }
  if(unit.owner===s.player){
   recordEvent(s,{type:'scoutReturn',category:'intelligence',severity:'routine',factionId:unit.owner,regionId:target.id,armyId:unit.id,observationYear,observationMonth,reportConfidence:report.confidence});
   s.log.unshift({year:s.year,month:s.month,en:`Scouts returned from ${target.name[0]}; their estimate is uncertain.${report.roadWarning?' Possible column on the road to '+report.roadWarning.name[0]+'.':''}`,zh:`斥候从${target.name[1]}返回；估计仍有不确定性。${report.roadWarning?'通往'+report.roadWarning.name[1]+'的道路上疑有行军队伍。':''}`});
  }
 }
}
