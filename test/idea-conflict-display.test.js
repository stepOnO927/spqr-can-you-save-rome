import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame} from '../engine.js';
import {IDEAS,ideasConflict,ideaCompatibility} from '../development.js';
import {ideasPanel,developmentPanel} from '../development-ui.js';

test('research and loadout disclose both directions before adoption without blocking slot replacement',()=>{
 const s=newGrandGame('senate'),d=s.development.senate;
 const pages=['en','zh'].map(lang=>[developmentPanel(s,lang,'idea'),ideasPanel(s,lang)]);
 let pairs=0;
 for(const a of IDEAS){
  const exclusions=IDEAS.filter(b=>a.conflicts?.includes(b.id)||b.conflicts?.includes(a.id));
  for(const [lang,surfaces] of pages.entries())for(const html of surfaces){
   const node=html.split('data-tech-node="'+a.id+'"')[1]?.split('</article>')[0];
   assert.ok(node,a.id);
   const notice=node.match(/class="dev-status dev-conflicts">([^<]*)</)?.[1];
   assert.equal(!!notice,exclusions.length>0,a.id);
   for(const b of exclusions)assert.ok(notice.includes(b.name[lang]),a.id+' / '+b.id);
  }
  for(const b of exclusions){
   pairs++;
   assert.ok(ideasConflict(a,b));
   assert.equal(a.category,b.category);
   d.slots[a.category]=[b.id,null];
   assert.deepEqual(ideaCompatibility(s,'senate',a.id,1),{ok:false,reason:'conflict',with:b.id});
   assert.equal(ideaCompatibility(s,'senate',a.id,0).ok,true);
   d.slots[a.category]=[null];
  }
 }
 assert.ok(pairs>=12);
});
