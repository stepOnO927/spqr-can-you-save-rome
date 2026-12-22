import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,tick,upgradeSave} from '../engine.js';
import {shipConstructionPlan,queueShip,advanceNaval,appointNavalJob,SHIPS} from '../naval.js';
import {researchInnovation,researchTerms} from '../development.js';
import {ideasPanel,developmentPanel} from '../development-ui.js';

const port='italiaS',owner='senate';
const quote=(s,type)=>shipConstructionPlan(s,owner,port,type);
function setup(){
 const s=newGrandGame(owner);
 s.wars=[];
 s.factions.senate.treasury=500;
 return s;
}

test('paid shipbuilding research changes subsequent orders only and survives reload',()=>{
 let s=setup();
 assert.equal(quote(s,'merchant').months,3);
 const terms=researchTerms(s,owner,'material','improved-shipbuilding');
 assert.ok(researchInnovation(s,owner,'material','improved-shipbuilding').ok);
 assert.equal(s.factions[owner].treasury,500-terms.cost);
 for(let m=0;m<terms.months-1;m++)tick(s);
 assert.equal(quote(s,'merchant').months,3);
 tick(s);
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 const plan=quote(s,'merchant'),f=s.factions[owner],d=s.development[owner];
 assert.equal(plan.months,2);
 const before=[f.treasury,f.manpower,d.materials.timber];
 assert.deepEqual(queueShip(s,owner,port,'merchant'),{ok:true,months:2});
 assert.deepEqual([f.treasury,f.manpower,d.materials.timber],before.map((x,i)=>x-[17,45,2][i]));
 assert.equal(quote(s,'merchant').reason,'capacity');
 s=upgradeSave(structuredClone(s));
 advanceNaval(s);
 assert.equal(s.naval.queues.find(q=>q.port===port).remaining,1);
 advanceNaval(s);
 assert.ok(!s.naval.queues.some(q=>q.port===port));
});

test('a supervisor and improved methods use the same one-month minimum for all six hulls',()=>{
 const s=setup(),d=s.development[owner];
 d.knownMaterial.push('improved-shipbuilding','naval-equipment');
 const officer=Object.values(s.world.characters).find(p=>p.faction===owner&&p.alive&&p.loyalty>=35&&!s.armies.some(a=>a.characterId===p.id));
 const appointment=appointNavalJob(s,owner,'supervisor',port,officer.id);
 assert.ok(appointment.ok);
 for(let i=0;i<appointment.months;i++)advanceNaval(s);
 for(const [type,ship] of Object.entries(SHIPS)){
  const copy=structuredClone(s),plan=quote(copy,type);
  assert.ok(plan.supervisor>0);
  assert.equal(plan.months,Math.max(1,ship.months-1-plan.supervisor));
  assert.equal(queueShip(copy,owner,port,type).months,plan.months);
 }
});
test('a blocked quote lists missing resources without spending them or committing work',()=>{
 const s=setup(),d=s.development[owner];
 d.materials.timber=1;d.materials.metal=0;
 s.factions.senate.treasury=5;s.factions.senate.manpower=100;
 const before=structuredClone(s);
 const plan=quote(s,'quinquereme');
 assert.equal(plan.reason,'technology');
 assert.deepEqual(plan.missing,{treasury:38,manpower:210,timber:3,metal:2});
 assert.deepEqual(s,before);
 assert.equal(queueShip(s,owner,port,'quinquereme').reason,'technology');
 assert.equal(s.naval.queues.length,0);
 assert.equal(d.materials.timber,1);
});
test('maritime research cards and quarterly exchange warning use the selected language',()=>{
 const s=setup();
 for(const lang of ['en','zh']){
  const panel=developmentPanel(s,lang,'material'),ideas=ideasPanel(s,lang);
  assert.match(panel,/6,000 → 7,200/);
  assert.match(panel,lang==='zh'?/计划装载量/:/planned cargo capacity/);
  assert.match(ideas,lang==='zh'?/只有额外货物实际启航/:/Stability is charged at the next quarterly review/);
  assert.doesNotMatch(ideas,lang==='en'?/只有额外货物实际启航/:/Stability is charged at the next quarterly review/);
 }
});
