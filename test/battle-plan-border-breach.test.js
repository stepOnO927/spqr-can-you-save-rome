import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,issueMilitaryOrder,tick,upgradeSave} from '../engine.js';
import {proposeAgreement} from '../agreements.js';
import {advanceBattlePlans,approvePlan,approveRecommendation,assignRole,createPlan,editPlan,legalStep,validatePath} from '../battle-plans.js';
import {validPlayableCampaign} from '../local-campaign-save.js';

function campaign() {
  const state=newGame('numidia');
  state.wars.push(['numidia','senate']);
  return state;
}

test('a player must explicitly permit each drawn border breach; AI and default plans remain lawful',()=>{
  const state=campaign(),army=state.armies.find(unit=>unit.owner==='numidia');
  assert.equal(legalStep(state,'numidia','numidia','mauretania').reason,'peace');
  assert.deepEqual(validatePath(state,'numidia','numidia',['mauretania','hispaniaS']).reason,'peace');
  const plan=createPlan(state,'numidia',{mode:'automatic'}).plan;
  assert.equal(assignRole(state,'numidia',plan.id,{armyId:army.id,role:'offensive',path:['mauretania','hispaniaS']}).reason,'peace');
  assert.equal(editPlan(state,'numidia',plan.id,{allowUnauthorized:true}).ok,true);
  assert.deepEqual(validatePath(state,'numidia','numidia',['mauretania','hispaniaS'],{allowUnauthorized:true}).breaches,['mauretania']);
  assert.equal(assignRole(state,'numidia',plan.id,{armyId:army.id,role:'offensive',path:['mauretania']}).reason,'breach_endpoint');
  assert.equal(assignRole(state,'numidia',plan.id,{armyId:army.id,role:'offensive',path:['mauretania','hispaniaS']}).ok,true);
  assert.equal(editPlan(state,'numidia',plan.id,{allowUnauthorized:false}).reason,'existing_breach');
  const saved=upgradeSave(structuredClone(state));
  assert.equal(saved.world.battlePlans.find(item=>item.id===plan.id).allowUnauthorized,true);
  assert.equal(validPlayableCampaign(saved),true);
  assert.equal(createPlan(state,'mauretania',{allowUnauthorized:true,ai:true}).plan.allowUnauthorized,false);
});

test('a consented automatic plan uses the real unauthorized order and pauses after the local skirmish',()=>{
  const state=campaign(),army=state.armies.find(unit=>unit.owner==='numidia');
  const defender=state.armies.find(unit=>unit.owner==='mauretania');
  defender.region='mauretania';defender.men=army.men*3;
  const plan=createPlan(state,'numidia',{mode:'automatic',allowUnauthorized:true}).plan;
  assert.equal(assignRole(state,'numidia',plan.id,{armyId:army.id,role:'offensive',path:['mauretania','hispaniaS']}).ok,true);
  assert.equal(approvePlan(state,'numidia',plan.id).ok,true);
  advanceBattlePlans(state,{issueOrder:issueMilitaryOrder});
  assert.equal(army.move?.intent,'unauthorized_entry');
  assert.equal(plan.roles[0].state.pendingBreach.territory,'mauretania');
  army.move.remaining=1;
  tick(state);
  const incident=state.borderIncidents.find(item=>item.armyId===army.id);
  assert.ok(incident);
  assert.equal(incident.escalation,'skirmish');
  assert.equal(incident.outcome,'repelled');
  assert.equal(state.regions.find(region=>region.id==='mauretania').owner,'mauretania');
  assert.equal(state.wars.some(pair=>pair.includes('numidia')&&pair.includes('mauretania')),false);
  assert.equal(plan.status,'needs_attention');
  assert.equal(plan.attention,'border_incident');
  assert.equal(plan.events[0].incidentId,incident.id);
  const count=state.borderIncidents.length;
  tick(state);
  assert.equal(state.borderIncidents.length,count,'the paused plan does not retry the border breach');
  assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
});

test('assisted recommendations preserve consent and a scoped treaty allows lawful planning',()=>{
  const state=campaign(),army=state.armies.find(unit=>unit.owner==='numidia');
  const plan=createPlan(state,'numidia',{mode:'assisted',allowUnauthorized:true}).plan;
  assert.equal(assignRole(state,'numidia',plan.id,{armyId:army.id,role:'offensive',path:['mauretania','hispaniaS']}).ok,true);
  approvePlan(state,'numidia',plan.id);
  advanceBattlePlans(state,{issueOrder:issueMilitaryOrder});
  assert.equal(plan.recommendations[0].kind,'unauthorized_entry');
  assert.equal(army.move,null);
  assert.equal(approveRecommendation(state,'numidia',plan.id,0,{issueOrder:issueMilitaryOrder}).ok,true);
  assert.equal(army.move?.intent,'unauthorized_entry');
  assert.equal(plan.roles[0].state.pendingBreach.territory,'mauretania');

  const lawful=campaign();
  lawful.relations['mauretania:numidia']=60;
  assert.equal(proposeAgreement(lawful,'numidia','mauretania','military_access',{access:{permittedParty:'numidia',permittedTerritories:['mauretania']}}).ok,true);
  assert.equal(legalStep(lawful,'numidia','numidia','mauretania').unauthorized,undefined);
  assert.equal(legalStep(lawful,'numidia','numidia','mauretania').ok,true);
  assert.equal(validatePath(lawful,'numidia','numidia',['mauretania','hispaniaS']).ok,true);
  assert.equal(legalStep(lawful,'mauretania','mauretania','numidia').ok,false);
});

test('a successful neutral transit can continue to the drawn war objective after the player resumes',()=>{
  const state=campaign(),army=state.armies.find(unit=>unit.owner==='numidia');
  state.armies.find(unit=>unit.owner==='mauretania').men=0;
  const plan=createPlan(state,'numidia',{mode:'automatic',allowUnauthorized:true}).plan;
  assert.equal(assignRole(state,'numidia',plan.id,{armyId:army.id,role:'offensive',path:['mauretania','hispaniaS']}).ok,true);
  approvePlan(state,'numidia',plan.id);
  advanceBattlePlans(state,{issueOrder:issueMilitaryOrder});
  army.move.remaining=1;
  tick(state);
  assert.equal(army.region,'mauretania');
  assert.equal(plan.attention,'border_incident');
  assert.equal(approvePlan(state,'numidia',plan.id).ok,true);
  advanceBattlePlans(state,{issueOrder:issueMilitaryOrder});
  assert.equal(army.move?.to,'hispaniaS');
  assert.equal(army.move?.intent,'attack');
});
