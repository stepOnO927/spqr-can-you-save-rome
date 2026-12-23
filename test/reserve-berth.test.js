import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,region,upgradeSave} from '../engine.js';
import {advanceNaval,fleet} from '../naval.js';

function evacuation({front=false,guard=false,rear=false}={}){
 const s=newGrandGame('parthia'),v=fleet(s,'caesar-adriatic');
 Object.assign(v,{zone:'western',port:'narbo',reserve:true,hull:45,order:null});
 s.factions.caesar.treasury=-3;
 region(s,'narbo').owner='senate';
 for(const id of ['hispaniaN','t060','t055','t056','t057','t066','t052','t053'])region(s,id).owner='caesar';
 if(front)region(s,'t060').owner='senate';
 if(rear)region(s,'t067').owner='caesar';
 s.armies=s.armies.filter(a=>a.region!=='hispaniaN');
 if(guard)s.armies.push({...s.armies[0],id:'guard',owner:'caesar',region:'hispaniaN',men:1500,move:null});
 advanceNaval(s);
 return s;
}
test('a damaged squadron in debt can escape one land step behind the frontier at identical cost',()=>{
 const s=evacuation({front:true}),v=fleet(s,'caesar-adriatic');
 assert.equal(v.hull,37);
 assert.equal(v.order.targetPort,'t055');
 assert.deepEqual(v.order.path,[]);
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 advanceNaval(loaded);
 const home=fleet(loaded,v.id);
 assert.equal(home.port,'t055');
 assert.ok(home.reserve);
});
test('the same sea area offers a deeper anchorage before land battles resolve',()=>{
 const s=evacuation({rear:true});
 assert.equal(region(s,'t060').owner,'caesar');
 assert.equal(fleet(s,'caesar-adriatic').order.targetPort,'t055');
});
test('a defended nearest harbor is retained and no longer journey is required',()=>{
 for(const config of [{front:true,guard:true},{}]){
  const s=evacuation(config);
  assert.equal(fleet(s,'caesar-adriatic').order.targetPort,'hispaniaN');
 }
});
