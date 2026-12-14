// Compare paid development and construction with the same player-directed
// military policy. Orders use public control, own army state and dated reports.
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,tick,nationalBudget,army,region,adjacent,moveArmy,previewMarch,researchInnovation,adoptIdea,startConstruction,constructionCheck,respondCivilSettlement} from '../engine.js';
import {assessment,sendScouts,requestReinforcements} from '../reconnaissance.js';
import {IDEAS,MATERIALS,researchTerms,ideaAdoptionPlan} from '../development.js';

const seeds=(process.env.SPQR_INTEGRATED_SEEDS||'101,503,2027').split(',').map(Number);
const months=Number(process.env.SPQR_INTEGRATED_MONTHS||120);
assert.ok(seeds.every(Number.isInteger)&&Number.isInteger(months)&&months>=36&&months<=240);
const planned=[['material','craft-workshops'],['idea','frontier-defense'],['idea','senatorial-consultation'],['idea','diplomatic-accommodation'],['idea','public-works'],['idea','rhetorical-education']];
const catalog={material:MATERIALS,idea:IDEAS};

function orderMilitary(s,month,orders){
 const canOrder=u=>u&&u.men>=600&&!u.move&&!u.siege&&!u.reconPending&&!u.trainingRemaining;
 const attempt=(label,result)=>{if(result?.ok)orders.push({month,label});return result?.ok};
 if(month===0){attempt('scout-cisalpine',sendScouts(s,'italy','cisalpine'));return}
 if(month===1){attempt('reinforce-italy',requestReinforcements(s,'italy'));return}
 if(month===2){attempt('pompey-to-front',moveArmy(s,'pompey','t011'));return}
 if(month%3!==0)return;
 const leader=['pompey','italy','spain'].map(id=>army(s,id)).find(u=>canOrder(u)&&region(s,u.region)?.owner==='senate');
 const target=leader&&adjacent(leader.region,s).map(edge=>region(s,edge.to)).find(r=>r?.owner==='caesar'&&previewMarch(s,leader.id,r.id).ok);
 if(!target)return;
 const intel=assessment(s,leader.id,target.id),report=intel?.report;
 if(report?.max!=null&&report.age<=3&&report.max<leader.men*.85&&leader.morale>=50){attempt(`attack-${target.id}`,moveArmy(s,leader.id,target.id));return}
 if(!report||report.age>3){attempt(`scout-${target.id}`,sendScouts(s,leader.id,target.id));return}
 if(leader.men<6000)attempt(`reinforce-${leader.id}`,requestReinforcements(s,leader.id));
}

function invest(s,month,orders){
 const d=s.development.senate,f=s.factions.senate;
 if(!d.research){
  const item=planned.find(([branch,id])=>{const card=catalog[branch].find(x=>x.id===id),known=d[branch==='idea'?'knownIdeas':'knownMaterial'];return !known.includes(id)&&card.prerequisites.every(prerequisite=>known.includes(prerequisite))&&f.treasury>=researchTerms(s,'senate',branch,id).cost+45});
  if(item){const before=f.treasury,result=researchInnovation(s,'senate',...item);assert.equal(result.ok,true,`research ${item[1]}: ${result.reason}`);orders.push({month,label:`research-${item[1]}`,paid:before-f.treasury})}
 }
 if(!d.adoption){
  const item=planned.filter(([branch])=>branch==='idea').map(([,id])=>IDEAS.find(x=>x.id===id)).find(card=>d.knownIdeas.includes(card.id)&&!d.slots[card.category].includes(card.id)&&d.slots[card.category].includes(null));
  if(item){const slot=d.slots[item.category].indexOf(null),quote=ideaAdoptionPlan(s,'senate',item.id,slot);
   if(quote.ok&&f.treasury>=quote.cost+45){const before=f.treasury,result=adoptIdea(s,'senate',item.id,slot);assert.equal(result.ok,true,`adopt ${item.id}: ${result.reason}`);orders.push({month,label:`adopt-${item.id}`,paid:before-f.treasury})}
  }
 }
 const built=s.regions.filter(r=>r.owner==='senate').reduce((n,r)=>n+r.buildings.filter(id=>id==='workshop').length+Number(r.construction?.buildingId==='workshop'),0);
 if(built<4&&f.treasury>=65){
  const site=s.regions.find(r=>r.owner==='senate'&&constructionCheck(s,'senate',r.id,'workshop').ok);
  if(site){const before=f.treasury,result=startConstruction(s,'senate',site.id,'workshop');assert.equal(result.ok,true,`workshop ${site.id}: ${result.reason}`);orders.push({month,label:`build-workshop-${site.id}`,paid:before-f.treasury})}
 }
}

function snapshot(s,month){
 const f=s.factions.senate,b=nationalBudget(s,'senate'),owned=s.regions.filter(r=>r.owner==='senate');
 const workshopChecks=owned.map(r=>constructionCheck(s,'senate',r.id,'workshop'));
 const workshopBlockers=workshopChecks.reduce((counts,check)=>(counts[check.ok?'ready':check.reason]=(counts[check.ok?'ready':check.reason]||0)+1,counts),{});
 return {month,date:`${s.year}/${s.month}`,territories:owned.length,rome:region(s,'roma').owner,treasury:f.treasury,food:f.food,stability:f.stability,monthlyTreasury:b.projectedNet,monthlyFood:b.foodNet,battles:s.battles.length,workshops:owned.reduce((n,r)=>n+r.buildings.filter(id=>id==='workshop').length,0),workshopBlockers,materials:{...s.development.senate.materials},active:Object.values(s.development.senate.slots).flat().filter(Boolean),result:s.campaignOutcome?.kind||null,finalized:s.achievementState?.finalized||false};
}

for(const seed of seeds){
 const runs=[false,true].map(paid=>({paid,state:newGrandGame('senate'),orders:[],points:[]}));
 for(const run of runs)run.state.seed=seed;
 for(let month=0;month<months;month++)for(const run of runs){
  let s=run.state;
  if(s.achievementState?.finalized)continue;
  if(s.pendingCivilSettlement){const response=respondCivilSettlement(s,false);assert.equal(response.ok,true);run.orders.push({month,label:'decline-settlement'})}
  orderMilitary(s,month,run.orders);
  if(run.paid)invest(s,month,run.orders);
  tick(s);
  assert.ok([s.factions.senate.treasury,s.factions.senate.food,s.factions.senate.stability].every(Number.isFinite));
  if((month+1)%24===0){const before=snapshot(s,month+1);s=upgradeSave(structuredClone(s));run.state=s;assert.deepEqual(snapshot(s,month+1),before,`save changed ${seed}/${run.paid}/${month+1}`)}
  if([12,36,60,120,180,240].includes(month+1)||month+1===months)run.points.push(snapshot(s,month+1));
 }
 for(const run of runs){
  assert.equal(run.points.at(-1)?.month,months,`campaign ended early in ${seed}/${run.paid}`);
  if(run.paid&&months>=120){
   assert.equal(run.orders.filter(order=>order.label.startsWith('research-')).length,planned.length,'all planned research must be paid for');
   assert.equal(Object.values(run.state.development.senate.slots).flat().filter(Boolean).length,5,'all five idea categories must be active');
   assert.ok(run.points.at(-1).workshops>=3,'the investment route must finish actual workshops');
  }
 }
 console.log(JSON.stringify({seed,runs:runs.map(run=>({paid:run.paid,orders:run.orders,points:run.points}))}));
}
