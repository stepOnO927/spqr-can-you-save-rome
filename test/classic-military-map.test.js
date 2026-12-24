import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave} from '../engine.js';
import {drawMap} from '../map.js';
import {campaignDate} from '../campaign-calendar.js';

for(const lang of ['en','zh'])test('classic military map uses only reported foreign positions and exact own strengths '+lang,()=>{
 const s=newGrandGame('senate');
 const render=(state,mode='military')=>drawMap(state,{mode,lang,view:[0,0,1130,692]});
 const counters=html=>Array.from(html.matchAll(/<text class="strength-count"[^>]*>([^<]*)<\/text>/g),m=>m[1]);
 const before=render(s);
 const values=counters(before);
 assert.ok(values.includes('5200'));
 assert.ok(values.includes('?'));
 assert.deepEqual(values.filter(n=>n!=='?'),s.armies.filter(a=>a.owner===s.player&&a.men>0).map(a=>String(a.men)));
 assert.ok(before.includes(campaignDate(-49,1,lang==='zh')));
 for(const mode of ['political','military','terrain']){
  const html=render(s,mode);
  assert.ok(html.includes('grand-frontier outer'));
  assert.ok(html.includes('grand-frontier inner'));
  assert.ok(html.includes('data-army="xiii" data-region="cisalpine"'));
  if(mode!=='military')assert.equal(counters(html).length,0);
 }
 const unseen=s.armies.find(a=>a.id==='xiii');
 unseen.men=98765;
 unseen.region='egypt';
 const changed=render(s);
 assert.ok(before===changed,'actual hidden army movement or size leaked through the map');
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(counters(render(restored)),values);
 delete restored.knowledge.senate.caesar.sightings.xiii;
 assert.ok(!render(restored).includes('data-army="xiii"'));
});

test('a small surviving detachment never rounds to zero thousand',()=>{
 const s=newGrandGame('senate');
 s.armies.find(a=>a.owner===s.player).men=317;
 for(const mode of ['political','military','terrain']){
  const html=drawMap(s,{mode,lang:'en',view:[0,0,1130,692]});
  assert.ok(html.includes('>317</text>'));
  assert.ok(!html.includes('>0k</text>'));
 }
});
