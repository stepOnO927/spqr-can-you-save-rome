import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {newGrandGame,upgradeSave,tick,region,adjacent,moveArmy,previewMarch,recruit,holdPosition,strategicRetreat,armySupply,isWar,nationalBudget,researchInnovation,adoptIdea,constructionCheck,startConstruction,collectWarContributions,collectEmergencyProvisions,diplomacy,respondCivilSettlement,setReligiousPolicy} from '../engine.js';
import {IDEAS,researchTerms,ideaAdoptionPlan} from '../development.js';
import {assessment,sendScouts,requestReinforcements,latestRecon} from '../reconnaissance.js';
import {afterActionHtml} from '../recon-ui.js';
import {revealedAchievements} from '../achievement-system.js';
import {orderFleet,queueShip} from '../naval.js';
import {publicSettlementTerms} from '../campaign-outcome.js';

// A player-directed Senate route using only public control, own resources and
// the same dated military assessment that the player sees. This is a repeatable
// stress path, not a substitute for a long human browser campaign.
// SPQR_SENATE_FRONT=italy|iberia compares one-front commitments with dual fronts.
// SPQR_SENATE_REAR_RECRUIT=1 permits a paid Tarraco reserve only for the Iberian
// route when its own field force weakens; the reserve must march to the front.
// SPQR_SENATE_RETREAT=1 uses adjacent friendly retreats for weak or undersupplied
// field armies. SPQR_SENATE_DIPLOMACY=1 offers settlement on public-map terms.
// SPQR_SENATE_RECOVERY=1 permits a low-supply breakout after a fresh report of
// a small opposing force; the report can be wrong and combat stays simulated.
// SPQR_SENATE_CONSERVE=1 refuses reinforcements while local supply is below 50%.
let s=newGrandGame('senate');
const difficulty=process.env.SPQR_SENATE_DIFFICULTY||'standard';
assert.ok(['standard','veteran'].includes(difficulty));
s.difficulty=difficulty;
if(difficulty==='veteran'){
 const command=s.factions.senate;
 command.treasury=Math.max(0,command.treasury-25);
 command.food=Math.max(0,command.food-20);
 command.manpower=Math.max(0,command.manpower-1500);
 command.stability=Math.max(0,command.stability-5);
}
const seed=Number(process.env.SPQR_SENATE_SEED||s.seed),months=Math.max(36,Math.min(240,Number(process.env.SPQR_SENATE_MONTHS)||120));
const posture=process.env.SPQR_SENATE_POSTURE||'cautious';
const investEconomy=process.env.SPQR_SENATE_INVEST==='1';
const commandNavy=process.env.SPQR_SENATE_NAVAL==='1';
const protectLocalRites=process.env.SPQR_SENATE_RITES==='1';
const recovery=process.env.SPQR_SENATE_RECOVERY==='1';
const conserve=process.env.SPQR_SENATE_CONSERVE==='1';
const front=process.env.SPQR_SENATE_FRONT||'dual',retreat=process.env.SPQR_SENATE_RETREAT==='1',seekSettlement=process.env.SPQR_SENATE_DIPLOMACY==='1',rearRecruitment=process.env.SPQR_SENATE_REAR_RECRUIT==='1';
const policy=process.env.SPQR_SENATE_POLICY||'none';
const policies={
 none:null,
 coercive:{research:['legion-training','central-administration','hardline-diplomacy','public-works','estate-organization','ancestral-rites'],adopt:['legion-training','central-administration','hardline-diplomacy','estate-organization','ancestral-rites']},
 civic:{research:['frontier-defense','senatorial-consultation','diplomatic-accommodation','public-works','rhetorical-education'],adopt:['frontier-defense','senatorial-consultation','diplomatic-accommodation','public-works','rhetorical-education']}
};
assert.ok(Object.hasOwn(policies,policy),'policy must be none, coercive or civic');
assert.ok(Number.isSafeInteger(seed)&&seed>0&&['cautious','bold'].includes(posture)&&['dual','italy','iberia'].includes(front));
s.seed=seed;
const log=[],snapshots=[],seenBattles=new Set(),waited=new Map(),retreatOrigins=new Map(),iberianColumns=new Set();
let lastRearRecruitTurn=-Infinity,policyPaid=0;
const policyOrders=[];
let firstCivilResult=null;
const our=id=>region(s,id)?.owner==='senate';
const active=()=>s.armies.filter(a=>a.owner==='senate'&&a.men>=600);
const canAct=a=>a&&!a.move&&!a.siege&&!a.reconPending&&!a.trainingRemaining&&our(a.region);
const act=(label,result)=>{if(result?.ok){log.push(`${s.year}/${s.month} ${label}`);return true}return false};
const route=(from,to)=>{
 const frontier=[[from,[]]],seen=new Set([from]);
 for(let i=0;i<frontier.length;i++){
  const [at,path]=frontier[i];if(at===to)return path;
  for(const edge of adjacent(at,s)){
   if(edge.sea||seen.has(edge.to))continue;
   const owner=region(s,edge.to)?.owner;if(owner!=='senate'&&!isWar(s,'senate',owner))continue;
   seen.add(edge.to);frontier.push([edge.to,[...path,edge.to]]);
  }
 }
 return null;
};
const objective=a=>{
 if(a.id==='pompey'&&our('roma')&&our('italiaN'))return 'italiaN';
 if(a.id==='spain'&&region(s,'t044')?.owner==='caesar')return 't044';
 if(a.id==='italy'&&region(s,'cisalpine')?.owner==='caesar')return 'cisalpine';
 const hostile=s.regions.filter(r=>isWar(s,'senate',r.owner)).map(r=>({r,path:route(a.region,r.id)})).filter(x=>x.path);
 return hostile.sort((a,b)=>a.path.length-b.path.length)[0]?.r.id||null;
};
function command(a){
 if(!canAct(a))return;
 if(front==='italy'&&a.id==='spain'||front==='iberia'&&a.id!=='spain'&&!iberianColumns.has(a.id)){
  if(a.stance!=='hold')act(`${a.id} guards ${a.region}`,holdPosition(s,a.id));
  return;
 }
 if(retreat){
  const pressure=id=>adjacent(id,s).filter(edge=>!edge.sea&&region(s,edge.to)?.owner==='caesar').length;
  const currentSupply=armySupply(s,a),currentPressure=pressure(a.region),turn=s.year*12+s.month,last=retreatOrigins.get(`${a.id}:${a.region}`)??-Infinity;
  if(currentPressure&&(currentSupply<.5||a.morale<43)&&turn-last>=12){
   const destination=adjacent(a.region,s).filter(edge=>!edge.sea&&our(edge.to)).map(edge=>({id:edge.to,supply:armySupply(s,{...a,region:edge.to}),pressure:pressure(edge.to)})).filter(place=>place.supply>=currentSupply-.05&&(place.pressure<currentPressure||place.supply>currentSupply+.2)).sort((x,y)=>x.pressure-y.pressure||y.supply-x.supply)[0];
   const origin=a.region;
   if(destination&&act(`${a.id} retreats to ${destination.id}`,strategicRetreat(s,a.id,destination.id))){retreatOrigins.set(`${a.id}:${origin}`,turn);return}
  }
 }
 const goal=objective(a),path=goal&&route(a.region,goal),next=path?.[0];
 if(!next){if(a.stance!=='hold')act(`${a.id} holds ${a.region}`,holdPosition(s,a.id));return}
 const target=region(s,next),plan=previewMarch(s,a.id,next);
 if(!plan.ok){act(`${a.id} holds while march is unavailable`,holdPosition(s,a.id));return}
 if(target.owner==='senate'){act(`${a.id} repositions to ${next}`,moveArmy(s,a.id,next));return}
 const view=assessment(s,a.id,next),report=view?.report,age=report?.age??Infinity;
 if(age>4||report?.max==null){
  if(act(`${a.id} scouts ${next}`,sendScouts(s,a.id,next)))return;
  act(`${a.id} holds for intelligence`,holdPosition(s,a.id));return;
 }
 const support=active().filter(other=>other.id!==a.id&&canAct(other)&&other.region===a.region&&previewMarch(s,other.id,next).ok);
 const readyMen=a.men+support.reduce((men,other)=>men+other.men,0),limit=posture==='bold'?1.05:0.82;
 if(recovery&&armySupply(s,a)<.5&&a.morale<35&&readyMen>=5000&&report.max<=Math.min(1200,readyMen*.12)){
  for(const unit of [a,...support])act(`${unit.id} breakout attacks ${next} after dated report`,moveArmy(s,unit.id,next));
  return;
 }
 if(report.max>readyMen*limit||a.morale<(posture==='bold'?42:52)){
  if(!(conserve&&view.supply<50)&&a.men<8000&&s.factions.senate.treasury>=40&&act(`${a.id} reinforces before ${next}`,requestReinforcements(s,a.id)))return;
  const key=`${a.id}:${next}`,prior=waited.get(key)||0;waited.set(key,prior+1);
  if(posture==='bold'&&prior>=2&&readyMen>=5000&&a.morale>=50){
   act(`${a.id} accepts reported risk at ${next}`,moveArmy(s,a.id,next));return;
  }
  act(`${a.id} holds against reported strength at ${next}`,holdPosition(s,a.id));return;
 }
 for(const unit of [a,...support])act(`${unit.id} attacks ${next} after dated report`,moveArmy(s,unit.id,next));
 waited.delete(`${a.id}:${next}`);
}
function invest(){
 const f=s.factions.senate,b=nationalBudget(s,'senate'),known=s.development.senate.knownMaterial;
 const foodWork=s.regions.filter(r=>r.owner==='senate'&&(r.buildings.includes('irrigation')||r.construction?.buildingId==='irrigation')).length;
 const cashWork=s.regions.filter(r=>r.owner==='senate'&&(r.buildings.includes('workshop')||r.construction?.buildingId==='workshop')).length;
 const foodNeed=b.foodNet<8&&foodWork<2,cashNeed=(b.projectedNet<5||investEconomy)&&cashWork<2;
 const research=foodNeed&&!known.includes('water-control')?'water-control':cashNeed&&!known.includes('craft-workshops')?'craft-workshops':null;
 if(research&&!s.development.senate.research&&f.treasury>=90)act(`research ${research}`,researchInnovation(s,'senate','material',research));
 const building=foodNeed&&known.includes('water-control')?'irrigation':cashNeed&&known.includes('craft-workshops')?'workshop':null;
 if(building&&f.treasury>=95){
  const sites=s.regions.filter(r=>r.owner==='senate'&&r.loyalty>=55).sort((a,b)=>b.loyalty-a.loyalty);
  const site=sites.find(r=>constructionCheck(s,'senate',r.id,building).ok);
  if(site)act(`build ${building} at ${site.id}`,startConstruction(s,'senate',site.id,building));
 }
}
function investPolicy(elapsed){
 const plan=policies[policy];if(!plan)return;
 const d=s.development.senate,f=s.factions.senate;
 if(!d.research){
  const id=plan.research.find(id=>{const idea=IDEAS.find(item=>item.id===id);return !d.knownIdeas.includes(id)&&idea.prerequisites.every(pre=>d.knownIdeas.includes(pre))&&f.treasury>=researchTerms(s,'senate','idea',id).cost+20});
  if(id){const before=f.treasury,quote=researchTerms(s,'senate','idea',id),result=researchInnovation(s,'senate','idea',id);assert.equal(result.ok,true,`research ${id}: ${result.reason}`);assert.equal(before-f.treasury,quote.cost);policyPaid+=quote.cost;policyOrders.push({elapsed,kind:'research',id,cost:quote.cost});log.push(`${s.year}/${s.month} researches ${id} for ${quote.cost}¤`)}
 }
 if(!d.adoption){
  const id=plan.adopt.find(id=>d.knownIdeas.includes(id)&&!Object.values(d.slots).flat().includes(id));
  if(id){const idea=IDEAS.find(item=>item.id===id),slot=d.slots[idea.category].indexOf(null);
   if(slot>=0){const quote=ideaAdoptionPlan(s,'senate',id,slot);
    if(quote.ok&&f.treasury>=quote.cost+20){const before=f.treasury,result=adoptIdea(s,'senate',id,slot);assert.equal(result.ok,true,`adopt ${id}: ${result.reason}`);assert.equal(before-f.treasury,quote.cost);policyPaid+=quote.cost;policyOrders.push({elapsed,kind:'adopt',id,cost:quote.cost});log.push(`${s.year}/${s.month} adopts ${id} for ${quote.cost}¤`)}
   }
  }
 }
}
function manageNavy(elapsed){
 if(!commandNavy)return;
 const fleet=s.naval.fleets.find(f=>f.id==='senate-adriatic');if(!fleet||!fleet.ships||fleet.reserve)return;
 const trade=s.naval.routes.find(r=>r.id==='adriatic-commerce'),last=trade?.last;
 if(!fleet.port&&(fleet.supply<45||fleet.hull<55)&&our('italiaS')){
  act('Adriatic squadron returns for repair and provisions',orderFleet(s,'senate',fleet.id,'return','italiaS'));
  return;
 }
 if(fleet.port==='italiaS'&&!fleet.order&&fleet.supply>=70&&fleet.hull>=70&&(elapsed<6||['piracy','raid'].includes(last?.reason))){
  act('Adriatic squadron patrols reported-risk waters',orderFleet(s,'senate',fleet.id,'patrol','adriatic'));
 }
 if(['piracy','raid'].includes(last?.reason)&&(fleet.ships.trireme||0)<4&&s.factions.senate.treasury>=160&&!s.naval.queues.some(q=>q.owner==='senate'&&q.port==='italiaS')){
  act('Italy builds a patrol trireme after a recorded trade loss',queueShip(s,'senate','italiaS','trireme'));
 }
}
for(let elapsed=0;elapsed<months&&!s.achievementState.finalized;elapsed++){
 if(s.pendingCivilSettlement){
  assert.equal(respondCivilSettlement(s,false).ok,true);
  log.push(`${s.year}/${s.month} rejects Caesar settlement; war continues`);
 }
 const f=s.factions.senate,b=nationalBudget(s,'senate');
 if(f.treasury<35&&b.projectedNet<0)act('collect war contributions',collectWarContributions(s,'senate'));
 if(f.food<18&&b.foodNet<0)act('collect emergency provisions',collectEmergencyProvisions(s,'senate'));
 investPolicy(elapsed);
 if(protectLocalRites&&s.development.senate.slots.culture.includes('ancestral-rites')&&s.religion.senate.policy==='customary'&&!s.religion.senate.transition&&f.treasury>=35&&s.regions.some(r=>r.owner==='senate'&&r.faiths?.[0]?.id!=='roman-cults'&&r.civicSatisfaction<55)){
  const beforeTreasury=f.treasury,beforeStability=f.stability,result=setReligiousPolicy(s,'senate','local-rites');
  assert.equal(result.ok,true);assert.equal(beforeTreasury-f.treasury,18);assert.equal(beforeStability-f.stability,2);
  act('recognizes local rites as other traditions lose support',result);
 }
 invest();
 manageNavy(elapsed);
 if(our('roma')&&!active().some(a=>a.region==='roma'||a.region==='italiaN'&&a.men>=4500)&&f.treasury>=55&&f.food>=15&&f.manpower>=3000){
  if(recruit(s,'roma','senate'))log.push(`${s.year}/${s.month} recruits a Roman reserve`);
 }
 const now=s.year*12+s.month;
 if(rearRecruitment&&front==='iberia'&&our('hispaniaN')&&now-lastRearRecruitTurn>=12&&f.treasury>=75&&f.food>=15&&f.manpower>=3000&&active().filter(a=>a.id==='spain'||iberianColumns.has(a.id)).reduce((men,a)=>men+a.men,0)<5500){
  const before=s.nextArmy;
  if(recruit(s,'hispaniaN','senate')){iberianColumns.add(`levy${before}`);lastRearRecruitTurn=now;log.push(`${s.year}/${s.month} recruits a Tarraco rear reserve`)}
 }
 for(const a of active().sort((a,b)=>Number(b.id==='pompey')-Number(a.id==='pompey')||b.men-a.men))command(a);
 if(seekSettlement&&!s.campaignOutcome&&elapsed%3===0){
  const terms=publicSettlementTerms(s,'senate','caesar');
  if(terms?.strategicReady&&terms.initial-terms.held>=terms.requiredLosses&&f.treasury>=4&&f.legitimacy>=35&&f.stability>=30){
   const accepted=diplomacy(s,'senate','caesar','settlement');
   log.push(`${s.year}/${s.month} Senate settlement offered: ${accepted?'accepted':'refused'}`);
  }
 }
 tick(s);
 const warResult=s.campaignOutcome||s.civilWarOutcome;
 if(!firstCivilResult&&warResult)firstCivilResult={date:`${warResult.year??s.year}/${warResult.month??s.month}`,kind:warResult.kind,winner:warResult.winner,basis:warResult.basis||null};
 if(!s.achievementState.finalized)assert.deepEqual(revealedAchievements(s),[],'a continued campaign keeps achievements private');
 for(const battle of s.battles||[])if(!seenBattles.has(battle.id)){
  seenBattles.add(battle.id);
  if([battle.attacker.owner,battle.defender.owner].includes('senate')){
   for(const language of ['en','zh'])assert.match(afterActionHtml(battle,'senate',language),language==='zh'?/战后复盘/:/AFTER-ACTION REVIEW/);
   log.push(`${battle.year}/${battle.month} battle ${battle.region}: ${battle.attackerWins?battle.attacker.owner:battle.defender.owner} won`);
  }
 }
 assert.equal(s.regions.length,121);
 assert.ok(s.armies.every(a=>Number.isFinite(a.men)&&a.men>=0));
 assert.ok(Object.values(s.factions).every(faction=>[faction.treasury,faction.food,faction.manpower].every(Number.isFinite)));
 if(elapsed%6===5||s.achievementState.finalized)snapshots.push({date:`${s.year}/${s.month}`,territories:s.regions.filter(r=>r.owner==='senate').length,rome:region(s,'roma').owner,treasury:f.treasury,food:f.food,stability:f.stability,field:active().reduce((men,a)=>men+a.men,0),spainField:active().filter(a=>a.id==='spain'||iberianColumns.has(a.id)).reduce((men,a)=>men+a.men,0),battles:seenBattles.size,ideas:Object.values(s.development.senate.slots).flat().filter(Boolean)});
 if([11,35,71,119,179,239].includes(elapsed)&&!s.achievementState.finalized){
  const evidence=()=>({date:`${s.year}/${s.month}`,armies:s.armies.filter(a=>a.owner==='senate').map(a=>[a.id,a.region,a.men,a.move?.to]),battles:(s.battles||[]).map(b=>b.id),fleet:s.naval.fleets.filter(f=>f.owner==='senate').map(f=>[f.id,f.port,f.zone,f.hull,f.supply,f.order?.kind]),navalReports:s.naval.reports.map(r=>r.id)});
  const before=evidence();
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(evidence(),before);
  log.push(`${s.year}/${s.month} reload`);
 }
}
const navalReports=s.naval.reports.filter(r=>r.owner==='senate'||r.participants?.includes('senate-adriatic'));
if(policy!=='none'&&months>=120)assert.deepEqual(Object.values(s.development.senate.slots).flat().filter(Boolean).sort(),[...policies[policy].adopt].sort(),'a long paid policy route must finish with all five intended active ideas');
const ownedRegions=s.regions.filter(r=>r.owner==='senate'),currentBudget=nationalBudget(s,'senate');
const result={seed,months,difficulty,posture,front,retreat,recovery,conserve,seekSettlement,rearRecruitment,investEconomy,commandNavy,protectLocalRites,ritesPolicy:s.religion.senate.policy,policy,policyPaid,policyOrders,activeIdeas:Object.values(s.development.senate.slots).flat().filter(Boolean),knownIdeas:s.development.senate.knownIdeas,date:`${s.year}/${s.month}`,outcome:s.campaignOutcome?.winner||s.civilWarOutcome?.winner||'ongoing',firstCivilResult,territories:ownedRegions.length,averageLoyalty:Math.round(ownedRegions.reduce((sum,r)=>sum+r.loyalty,0)/ownedRegions.length),lowLoyalty:ownedRegions.filter(r=>r.loyalty<40).length,averageSatisfaction:Math.round(ownedRegions.reduce((sum,r)=>sum+r.civicSatisfaction,0)/ownedRegions.length),budget:currentBudget.projectedNet,wars:s.wars.filter(w=>w.includes('senate')),rome:region(s,'roma').owner,treasury:s.factions.senate.treasury,food:s.factions.senate.food,stability:s.factions.senate.stability,field:active().reduce((men,a)=>men+a.men,0),spainField:active().filter(a=>a.id==='spain'||iberianColumns.has(a.id)).reduce((men,a)=>men+a.men,0),battles:seenBattles.size,navalReports:navalReports.length,navalReportKinds:Object.fromEntries([...new Set(navalReports.map(r=>r.kind))].map(kind=>[kind,navalReports.filter(r=>r.kind===kind).length])),finalSquadron:(()=>{const f=s.naval.fleets.find(f=>f.id==='senate-adriatic');return f&&{port:f.port,zone:f.zone,hull:f.hull,supply:f.supply,ships:f.ships}})(),actions:{scouts:log.filter(x=>x.includes(' scouts ')).length,reinforcements:log.filter(x=>x.includes(' reinforces ')).length,attacks:log.filter(x=>x.includes(' attacks ')||x.includes(' accepts reported risk ')).length,breakoutAttacks:log.filter(x=>x.includes(' breakout attacks ')).length,construction:log.filter(x=>x.includes(' build ')).length,retreats:log.filter(x=>x.includes(' retreats to ')).length,settlementOffers:log.filter(x=>x.includes(' settlement offered:')).length,ritesChanges:log.filter(x=>x.includes('recognizes local rites')).length,rearLevies:log.filter(x=>x.includes('Tarraco rear reserve')).length,navalOrders:log.filter(x=>x.includes('Adriatic squadron')).length,shipbuilding:log.filter(x=>x.includes('patrol trireme')).length,reloads:log.filter(x=>x.endsWith(' reload')).length}};
if(process.env.SPQR_SENATE_DEBUG==='1'){
 const component=new Set(['t037']),queue=['t037'];
 for(let index=0;index<queue.length;index++)for(const edge of adjacent(queue[index],s))if(!edge.sea&&our(edge.to)&&!component.has(edge.to)){component.add(edge.to);queue.push(edge.to)}
 result.debug={
  targetT038:{id:'t038',owner:region(s,'t038').owner,food:region(s,'t038').food,report:latestRecon(s,'senate','t038')},
  lutetiaNeighbors:adjacent('t037',s).filter(edge=>!edge.sea).map(edge=>{const site=region(s,edge.to);return {id:site.id,owner:site.owner,terrain:site.terrain,food:site.food,supply:armySupply(s,{owner:'senate',region:site.id,men:6000})}}),
  component:[...component].map(id=>({id,supply:armySupply(s,{owner:'senate',region:id,men:6000})})),
  frontier:[...new Set([...component].flatMap(id=>adjacent(id,s).filter(edge=>!edge.sea&&!component.has(edge.to)).map(edge=>edge.to)))].map(id=>({id,owner:region(s,id).owner,terrain:region(s,id).terrain,neighbors:adjacent(id,s).filter(edge=>!edge.sea).map(edge=>({id:edge.to,owner:region(s,edge.to).owner}))})),
  armies:s.armies.filter(a=>a.owner==='senate'||a.region==='t038').map(a=>({id:a.id,owner:a.owner,region:a.region,men:a.men,morale:a.morale,supply:armySupply(s,a),reconPending:a.reconPending,move:a.move?.to,siege:a.siege}))
 };
}
if(process.env.SPQR_SENATE_EXPORT)writeFileSync(process.env.SPQR_SENATE_EXPORT,JSON.stringify(s));
console.log(JSON.stringify(process.env.SPQR_SENATE_SUMMARY==='1'?result:{...result,snapshots,log:process.env.SPQR_SENATE_VERBOSE==='1'?log:log.slice(-20)},null,2));
