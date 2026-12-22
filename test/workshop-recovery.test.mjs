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

test('a recovered court invests at six net while retaining a second project reserve',()=>{
  const s=court(),home=s.regions.find(r=>r.id==='parthia');
  home.tax+=400/home.loyalty;
  assert.equal(nationalBudget(s,'parthia').projectedNet,6);
  const f=s.factions.parthia;
  f.treasury=59;
  aiTurn(s,'parthia');
  assert.equal(projects(s).length,0);
  f.treasury=60;
  aiTurn(s,'parthia');
  assert.equal(projects(s).length,1);
  assert.equal(f.treasury,42);
  f.treasury=60;
  aiTurn(s,'parthia');
  assert.equal(projects(s).length,1);
  assert.equal(f.treasury,60);
});

function rebuilding(){
  const s=newGrandGame('senate');
  s.wars=[];
  s.month=4;
  s.factions.parthia.treasury=42;
  return s;
}
test('a court without infrastructure pays for craft research before rebuilding',()=>{
  let s=rebuilding();
  aiTurn(s,'parthia');
  assert.equal(s.factions.parthia.treasury,24);
  assert.equal(s.development.parthia.research.id,'craft-workshops');
  assert.equal(s.development.parthia.research.remaining,3);
  assert.equal(projects(s).length,0);
  s=upgradeSave(structuredClone(s));
  for(let i=0;i<3;i++)tick(s);
  assert.ok(s.development.parthia.knownMaterial.includes('craft-workshops'));
});
for(const [reason,change] of Object.entries({
  war:s=>s.wars=[['parthia','armenia']],
  cash:s=>s.factions.parthia.treasury=41,
  relief:s=>s.factions.parthia.stability=44,
  food:s=>s.factions.parthia.food=50,
  buildings:s=>s.regions.find(r=>r.id==='parthia').buildings.push('road'),
  timber:s=>s.development.parthia.materials.timber=1
}))test('rebuilding research respects '+reason,()=>{
  const s=rebuilding();
  change(s);
  aiTurn(s,'parthia');
  assert.notEqual(s.development.parthia.research?.id,'craft-workshops');
});
