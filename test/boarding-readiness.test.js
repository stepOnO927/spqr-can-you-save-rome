import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave} from '../engine.js';
import {resolveBattle,setFleetTactic} from '../naval.js';
import {renderNavalPanel} from '../map-lab/naval-ui.js';

const fleet=(s,id)=>s.naval.fleets.find(f=>f.id===id);
function atSea(ships,sailors){
 const s=newGrandGame('senate');
 const own=fleet(s,'senate-adriatic'),other=fleet(s,'caesar-adriatic');
 Object.assign(own,{ships,sailors,port:null,zone:'adriatic'});
 Object.assign(other,{port:null,zone:'adriatic'});
 return s;
}
function fleets(s,lang){
 const content={innerHTML:'',querySelectorAll:()=>[],insertAdjacentHTML(_,html){this.innerHTML+=html}};
 const root={innerHTML:'',querySelector:()=>content,querySelectorAll:()=>[]};
 renderNavalPanel({state:s,lang,root,section:'fleets',onAction:()=>{},onZone:()=>{},onPort:()=>{}});
 return content.innerHTML;
}

for(const [group,ships,sailors] of [['merchant ships',{merchant:1},45],['uncrewed triremes',{trireme:2},0]]){
 test(group+' cannot inflict fixed boarding losses even with a saved order',()=>{
  const s=atSea(ships,sailors),own=fleet(s,'senate-adriatic');
  assert.equal(setFleetTactic(s,s.player,own.id,'boarding').ok,false);
  own.tactic='boarding';
  const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
  const a=fleet(loaded,own.id),b=fleet(loaded,'caesar-adriatic');
  for(const lang of ['en','zh']){
   const html=fleets(loaded,lang);
   assert.doesNotMatch(html,/data-set-tactic="senate-adriatic"/);
   assert.match(html,lang==='en'?/crewed warship or military transport/:/有水手的战船或军用运输船/);
  }
  const before=b.sailors;
  resolveBattle(loaded,a,b,a.zone,()=>{});
  const report=loaded.naval.reports.at(-1);
  assert.equal(report.tactics[a.id],'formation');
  assert.equal(b.sailors,before);
  assert.equal(report.losses[b.id].sailors,0);
  assert.equal(report.damage[b.id],0);
 });
}

test('boarding losses scale with combat strength while mixed fleets can still board',()=>{
 const s=atSea({merchant:1,trireme:1},225);
 const a=fleet(s,'senate-adriatic'),b=fleet(s,'caesar-adriatic');
 assert.match(fleets(s,'en'),/data-set-tactic="senate-adriatic"/);
 assert.ok(setFleetTactic(s,s.player,a.id,'boarding').ok);
 a.sailors=1;
 const before=b.sailors;
 resolveBattle(s,a,b,a.zone,()=>{});
 assert.equal(b.sailors,before);
 assert.equal(s.naval.reports.at(-1).losses[b.id].sailors,0);
});
