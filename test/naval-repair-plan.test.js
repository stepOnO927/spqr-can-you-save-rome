import assert from 'node:assert/strict';
import test from 'node:test';
import {newGrandGame,upgradeSave} from '../engine.js';
import {advanceNaval,fleetUpkeepDue,hullRepairPlan} from '../naval.js';
import {renderNavalPanel} from '../map-lab/naval-ui.js';

function damaged(){
 const s=newGrandGame('senate'),f=s.naval.fleets.find(f=>f.id==='senate-adriatic');
 s.seed=14;f.hull=66;
 return {s,f};
}

test('the repair quote reserves the squadron upkeep before the first 3¤ payment',()=>{
 for(const [spare,timber,ready] of [[2,1,false],[3,0,false],[3,1,true]]){
  const {s,f}=damaged();
  s.factions.senate.treasury=fleetUpkeepDue(f)+spare;
  s.development.senate.materials.timber=timber;
  const plan=hullRepairPlan(s,f);
  assert.equal(plan.ready,ready);
  for(const lang of ['en','zh']){
   const content={insertAdjacentHTML(_,html){this.innerHTML+=html},innerHTML:'',querySelectorAll:()=>[],querySelector:()=>null},root={innerHTML:'',querySelector:()=>content,querySelectorAll:()=>[]};
   renderNavalPanel({state:s,lang,root,section:'fleets'});
   assert.ok(content.innerHTML.includes(lang==='zh'?'共需15¤和5份木材':'15¤ and 5 timber'));
   assert.equal(content.innerHTML.includes(lang==='zh'?'船体修复暂停':'Hull repairs are paused'),!ready);
  }
  advanceNaval(s);
  assert.equal(f.hull,ready?74:66);
  assert.equal(s.development.senate.materials.timber,timber-Number(ready));
 }
});

test('yard, active engineer and final partial month use the same rates after reload',()=>{
 const {s,f}=damaged();
 const port=s.regions.find(r=>r.id===f.port);
 assert.equal(hullRepairPlan(s,f,'t013').reason,'yard');
 assert.equal(hullRepairPlan(s,f,'cisalpine').reason,'port');
 assert.equal(hullRepairPlan(s,{...f,reserve:true}).reason,'reserve');
 port.buildings.push('dockyard');
 s.naval.jobs.push({owner:'senate',port:f.port,kind:'engineer',remaining:0,characterId:'pompey',experience:0});
 s.world.characters.pompey.navalSkills={engineer:40};
 const game=upgradeSave(JSON.parse(JSON.stringify(s)));
 const fleet=game.naval.fleets.find(a=>a.id===f.id);
 const before=JSON.stringify(game),plan=hullRepairPlan(game,fleet);
 assert.equal(JSON.stringify(game),before);
 assert.equal(plan.rate,22);assert.equal(plan.months,2);
 advanceNaval(game);
 assert.equal(fleet.hull,88);
 const last=hullRepairPlan(game,fleet);
 assert.equal(last.months,1);assert.equal(last.nextHull,100);
 advanceNaval(game);
 assert.equal(fleet.hull,100);
});
