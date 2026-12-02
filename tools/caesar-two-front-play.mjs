// A second Caesarian command policy for long balance comparisons. It commands
// both starting legions from public territory and dated field intelligence.
// This is an automated decision policy, not a stand-in for manual browser play.
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,tick,region,adjacent,moveArmy,previewMarch,holdPosition,isWar,nationalBudget,collectWarContributions,collectEmergencyProvisions,diplomacy,respondCivilSettlement,reserveFleet} from '../engine.js';
import {assessment,sendScouts,requestReinforcements} from '../reconnaissance.js';
import {afterActionHtml} from '../recon-ui.js';
import {revealedAchievements} from '../achievement-system.js';
import {publicSettlementTerms} from '../campaign-outcome.js';

let state=newGrandGame('caesar');
const seed=Number(process.env.SPQR_CAESAR_SEED||state.seed),months=Number(process.env.SPQR_CAESAR_MONTHS||120);
const bold=process.env.SPQR_CAESAR_POSTURE==='bold',seekSettlement=process.env.SPQR_CAESAR_DIPLOMACY==='1';
assert.ok(Number.isSafeInteger(seed)&&seed>0&&Number.isInteger(months)&&months>=36&&months<=120);
state.seed=seed;
const actions=[],seenBattles=new Set(),waited=new Map(),snapshots=[];
assert.equal(reserveFleet(state,'caesar','caesar-adriatic').ok,true);
actions.push(`${state.year}/${state.month} reserves idle Adriatic squadron`);
const ours=id=>region(state,id)?.owner==='caesar';
const active=()=>state.armies.filter(a=>a.owner==='caesar'&&a.men>=600);
const ready=a=>a&&!a.move&&!a.siege&&!a.reconPending&&!a.trainingRemaining&&ours(a.region);
function route(from,to){
 const queue=[[from,[]]],seen=new Set([from]);
 for(let i=0;i<queue.length;i++){
  const [at,path]=queue[i];if(at===to)return path;
  for(const edge of adjacent(at,state)){
   if(edge.sea||seen.has(edge.to))continue;
   const owner=region(state,edge.to)?.owner;
   if(owner!=='caesar'&&!isWar(state,'caesar',owner))continue;
   seen.add(edge.to);queue.push([edge.to,[...path,edge.to]]);
  }
 }
 return null;
}
function objective(a){
 const priorities=a.id==='xiii'?['italiaN','t013','t012','t014','roma','t016']:a.id==='viii'?['t048','t049','hispaniaN','hispaniaS']:[];
 const first=priorities.find(id=>region(state,id)?.owner==='senate'&&route(a.region,id));
 if(first)return first;
 return state.regions.filter(r=>r.owner==='senate').map(r=>({id:r.id,path:route(a.region,r.id)})).filter(x=>x.path).sort((x,y)=>x.path.length-y.path.length)[0]?.id||null;
}
function act(label,result){if(result?.ok){actions.push(`${state.year}/${state.month} ${label}`);return true}return false}
function command(a){
 if(!ready(a))return;
 const goal=objective(a),path=goal&&route(a.region,goal),next=path?.[0];
 if(!next){if(a.stance!=='hold')act(`${a.id} holds ${a.region}`,holdPosition(state,a.id));return}
 const plan=previewMarch(state,a.id,next);
 if(!plan.ok){act(`${a.id} holds, march unavailable`,holdPosition(state,a.id));return}
 if(ours(next)){act(`${a.id} repositions to ${next}`,moveArmy(state,a.id,next));return}
 const view=assessment(state,a.id,next),report=view?.report,age=report?.age??Infinity;
 if(age>4||report?.max==null){
  const scouts=sendScouts(state,a.id,next);
  if(act(`${a.id} scouts ${next}`,scouts))return;
  const key=`${a.id}:${next}`,prior=waited.get(key)||0;waited.set(key,prior+1);
  // An exhausted treasury cannot buy fresh reports indefinitely. The audit
  // policy can accept the explicit uncertainty after waiting; it never reads
  // the hidden enemy army that would make this choice artificially safe.
  if(scouts.reason==='resources'&&prior>=2&&a.morale>=45&&a.men>=3000&&(!report?.max||report.max<a.men*1.5)){
   act(`${a.id} accepts unscouted risk at ${next}`,moveArmy(state,a.id,next));return;
  }
  act(`${a.id} waits for intelligence (${scouts.reason})`,holdPosition(state,a.id));return;
 }
 const support=active().filter(other=>other.id!==a.id&&ready(other)&&other.region===a.region&&previewMarch(state,other.id,next).ok);
 const strength=a.men+support.reduce((men,other)=>men+other.men,0),limit=bold?1.05:.82;
 if(report.max>strength*limit||a.morale<(bold?42:52)){
  const funds=state.factions.caesar;
  if(a.men<8000&&funds.treasury>=40&&funds.food>=6&&act(`${a.id} reinforces before ${next}`,requestReinforcements(state,a.id)))return;
  const key=`${a.id}:${next}`,prior=waited.get(key)||0;waited.set(key,prior+1);
  if(bold&&prior>=2&&strength>=4500&&a.morale>=48){act(`${a.id} accepts reported risk at ${next}`,moveArmy(state,a.id,next));return}
  act(`${a.id} holds against reported strength at ${next}`,holdPosition(state,a.id));return;
 }
 for(const unit of [a,...support])act(`${unit.id} attacks ${next} after dated report`,moveArmy(state,unit.id,next));
 waited.delete(`${a.id}:${next}`);
}
for(let turn=0;turn<months&&!state.achievementState.finalized;turn++){
 if(state.pendingCivilSettlement){const accepted=seekSettlement;assert.equal(respondCivilSettlement(state,accepted).ok,true);actions.push(`${state.year}/${state.month} ${accepted?'accepts':'rejects'} Senate settlement`)}
 const funds=state.factions.caesar,budget=nationalBudget(state,'caesar');
 if(funds.treasury<35&&budget.projectedNet<0)act('collects wartime contributions',collectWarContributions(state,'caesar'));
 if(funds.food<18&&budget.foodNet<0)act('gathers emergency provisions',collectEmergencyProvisions(state,'caesar'));
 for(const a of active().sort((x,y)=>Number(y.id==='xiii')-Number(x.id==='xiii')||y.men-x.men))command(a);
 if(seekSettlement&&turn%3===0&&!state.campaignOutcome){
  const terms=publicSettlementTerms(state,'caesar','senate');
  if(terms?.strategicReady&&terms.initial-terms.held>=terms.requiredLosses&&funds.treasury>=4&&funds.legitimacy>=35&&funds.stability>=30){
   const accepted=diplomacy(state,'caesar','senate','settlement');actions.push(`${state.year}/${state.month} proposes settlement: ${accepted?'accepted':'refused'}`);
  }
 }
 tick(state);
 for(const battle of state.battles||[])if(!seenBattles.has(battle.id)){
  seenBattles.add(battle.id);
  if([battle.attacker.owner,battle.defender.owner].includes('caesar')){
   assert.match(afterActionHtml(battle,'caesar','en'),/AFTER-ACTION REVIEW/);
   assert.match(afterActionHtml(battle,'caesar','zh'),/战后复盘/);
   actions.push(`${battle.year}/${battle.month} battle ${battle.region}: ${battle.attackerWins?battle.attacker.owner:battle.defender.owner} won`);
  }
 }
 assert.equal(state.regions.length,121);
 assert.ok(state.armies.every(a=>Number.isFinite(a.men)&&a.men>=0));
 assert.ok(Object.values(state.factions).every(f=>[f.treasury,f.food,f.manpower].every(Number.isFinite)));
 if(!state.achievementState.finalized)assert.deepEqual(revealedAchievements(state),[]);
 if([11,35,71].includes(turn)&&!state.achievementState.finalized){
  const before={armies:state.armies.filter(a=>a.owner==='caesar').map(a=>[a.id,a.region,a.men,a.move?.to]),battles:seenBattles.size,resources:[funds.treasury,funds.food]};
  state=upgradeSave(JSON.parse(JSON.stringify(state)));
  assert.deepEqual({armies:state.armies.filter(a=>a.owner==='caesar').map(a=>[a.id,a.region,a.men,a.move?.to]),battles:seenBattles.size,resources:[state.factions.caesar.treasury,state.factions.caesar.food]},before);
  actions.push(`${state.year}/${state.month} reload`);
 }
 if(turn%6===5)snapshots.push({date:`${state.year}/${state.month}`,territories:state.regions.filter(r=>r.owner==='caesar').length,treasury:state.factions.caesar.treasury,food:state.factions.caesar.food,field:active().reduce((men,a)=>men+a.men,0),battles:seenBattles.size});
}
console.log(JSON.stringify({seed,months,bold,seekSettlement,date:`${state.year}/${state.month}`,result:state.achievementState.result||state.campaignOutcome?.winner||state.civilWarOutcome?.winner||'ongoing',territories:state.regions.filter(r=>r.owner==='caesar').length,treasury:state.factions.caesar.treasury,food:state.factions.caesar.food,field:active().reduce((men,a)=>men+a.men,0),battles:seenBattles.size,actions:{scouts:actions.filter(x=>x.includes(' scouts ')).length,reinforcements:actions.filter(x=>x.includes(' reinforces ')).length,attacks:actions.filter(x=>x.includes(' attacks ')||x.includes(' accepts reported risk ')||x.includes(' accepts unscouted risk ')).length,settlementOffers:actions.filter(x=>x.includes(' proposes settlement: ')).length,reloads:actions.filter(x=>x.endsWith(' reload')).length},snapshots,log:process.env.SPQR_CAESAR_VERBOSE==='1'?actions:actions.slice(-20)},null,2));
