import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,aiTurn,nationalBudget,upgradeSave,tick} from '../engine.js';

function court(){
  const s=newGrandGame('senate');
  s.wars=[];
  s.month=2;
  s.factions.parthia.treasury=50;
  const d=s.development.parthia;
  if(!d.knownMaterial.includes('craft-workshops'))d.knownMaterial.push('craft-workshops');
  assert.equal(nationalBudget(s,'parthia').projectedNet,2);
  return s;
}
const projects=s=>s.regions.filter(r=>r.owner==='parthia'&&r.construction?.buildingId==='workshop');

test('small surplus funds a single paid workshop that survives a reload',()=>{
  let s=court();
  const timber=s.development.parthia.materials.timber;
  aiTurn(s,'parthia');
  assert.equal(s.factions.parthia.treasury,32);
  assert.equal(s.development.parthia.materials.timber,timber-2);
  assert.equal(projects(s).length,1);
  assert.equal(nationalBudget(s,'parthia').workshopCount,0);
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  s.factions.parthia.treasury=50;
  aiTurn(s,'parthia');
  assert.equal(projects(s).length,1);
  for(let i=0;i<3;i++)tick(s);
  assert.equal(nationalBudget(s,'parthia').workshopCount,1);
});
for(const [reason,change] of Object.entries({
  war:s=>s.wars=[['parthia','armenia']],
  reserve:s=>s.factions.parthia.treasury=41,
  food:s=>s.factions.parthia.food=30,
  timber:s=>s.development.parthia.materials.timber=1,
  knowledge:s=>s.development.parthia.knownMaterial=s.development.parthia.knownMaterial.filter(k=>k!=='craft-workshops')
}))test('modest surplus does not bypass '+reason,()=>{
  const s=court();
  change(s);
  aiTurn(s,'parthia');
  assert.equal(projects(s).length,0);
});
