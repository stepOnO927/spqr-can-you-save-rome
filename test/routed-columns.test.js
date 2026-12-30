import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,army,region,adjacent,resolveBattle,upgradeSave} from '../engine.js';
import {afterActionHtml} from '../recon-ui.js';

function atAriminum(){
 const s=newGrandGame('senate'),a=army(s,'xiii'),d=army(s,'italy'),target=region(s,'italiaN');
 assert.equal(d.region,target.id);
 a.men=9000;d.men=6000;
 return {s,a,d,target};
}

test('a friendly port across the Adriatic cannot rescue routed defenders without a crossing',()=>{
 const {s,a,d,target}=atAriminum();
 for(const edge of adjacent(target.id,s))region(s,edge.to).owner=edge.sea?'senate':'caesar';
 assert.ok(adjacent(target.id,s).some(e=>e.sea));
 assert.ok(resolveBattle(s,a,d,target));
 assert.equal(d.men,0);
 const b=upgradeSave(JSON.parse(JSON.stringify(s))).battles[0];
 assert.equal(b.lossD,6000);
 assert.equal(b.defender.remaining,0);
 assert.match(afterActionHtml(b,'senate','en'),/friendly land route/);
 assert.match(afterActionHtml(b,'senate','zh'),/陆路撤退/);
 assert.doesNotMatch(afterActionHtml(b,'caesar','en'),/friendly land route/);
});

test('repulsed joint columns fall back separately along their own approaches',()=>{
 const {s,a,d,target}=atAriminum(),other=army(s,'viii');
 for(const [unit,from] of [[a,'cisalpine'],[other,'t005']]){
   unit.region=from;unit.men=5000;unit.morale=25;
   unit.move={to:target.id,remaining:1,sea:false};
 }
 d.men=12300;d.morale=100;target.fort=2;
 assert.equal(resolveBattle(s,a,d,target),false);
 assert.ok(a.men>0&&other.men>0);
 assert.deepEqual([a.region,other.region],['cisalpine','t005']);
 assert.equal(a.move,null);assert.equal(other.move,null);
});

test('overwhelming field losses do not get attributed to the blocked retreat',()=>{
 const {s,a,d,target}=atAriminum();
 for(const edge of adjacent(target.id,s))region(s,edge.to).owner='caesar';
 d.men=500;
 assert.ok(resolveBattle(s,a,d,target));
 assert.equal(d.men,0);
 assert.doesNotMatch(afterActionHtml(s.battles[0],'senate','en'),/friendly land route/);
});

test('a repulsed solo attacker cannot use a sea exit when its land approach falls',()=>{
 const {s,a,d,target}=atAriminum();
 for(const edge of adjacent(target.id,s))region(s,edge.to).owner=edge.sea?'caesar':'senate';
 a.men=6000;d.men=8500;d.morale=100;target.fort=1;
 const origin=a.region;
 a.move={to:target.id,remaining:1,sea:false};
 assert.equal(resolveBattle(s,a,d,target),false);
 assert.ok(a.men>0);
 assert.equal(a.region,origin);
});
