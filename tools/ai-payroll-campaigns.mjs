// Egypt observes the civil war. Keep the two Roman commands under AI control.
import assert from 'node:assert/strict';
import {newGrandGame,nationalBudget,recruit,tick,upgradeSave} from '../engine.js';

const extra=Number(process.env.SPQR_CAESAR_LEVIES||7);
assert.ok([3,7].includes(extra));
const romans=['caesar','senate'];
function snapshot(s,id){
 const f=s.factions[id],field=s.armies.filter(a=>a.owner===id);
 return {treasury:f.treasury,net:nationalBudget(s,id).projectedNet,stability:f.stability,
  soldiers:field.reduce((n,a)=>n+a.men,0),territories:s.regions.filter(r=>r.owner===id).length,
  receipt:f.lastEmergencyRelease??null};
}
for(const seed of [101,503,2027])for(const mobilized of [false,true]){
 let s=newGrandGame('egypt');s.seed=seed;
 if(mobilized){
  for(const site of ['t034','t037','t045','t035','t036','t038','t039'].slice(0,extra))assert.ok(recruit(s,site,'caesar'));
  for(const site of ['t016','t017','t018','t019'])assert.ok(recruit(s,site,'senate'));
 }
 const saved={},debt={caesar:0,senate:0},orders=[],first={},start=romans.map(id=>snapshot(s,id));
 let months=0;
 for(let m=1;m<=120&&!s.achievementState?.finalized;m++){
  tick(s);months=m;
  for(const id of romans){
   const f=s.factions[id],receipt=f.lastEmergencyRelease;
   if(f.treasury<0)debt[id]++;
   if(f.treasury<0&&f.stability<45)first[id]??=m;
   if(receipt?.year===s.year&&receipt.month===s.month){
    assert.ok(receipt.released>0&&receipt.released<=3000);
    assert.equal(receipt.returned,Math.floor(receipt.released*.75));
    assert.ok(!orders.some(o=>o.month===m&&o.id===id));
    orders.push({month:m,id,army:receipt.armyId,men:receipt.released});
   }
  }
  if(m%24===0){
   const before=romans.map(id=>snapshot(s,id));
   s=upgradeSave(JSON.parse(JSON.stringify(s)));
   assert.deepEqual(romans.map(id=>snapshot(s,id)),before);
   saved[m]=before;
  }
 }
 console.log(JSON.stringify({seed,mobilized,levies:mobilized?extra:0,months,start,first,debt,orders,saved,
  end:romans.map(id=>snapshot(s,id)),rome:s.regions.find(r=>r.id==='roma').owner,
  ravenna:s.regions.find(r=>r.id==='cisalpine').owner}));
}
