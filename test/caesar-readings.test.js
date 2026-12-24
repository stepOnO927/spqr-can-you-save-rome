import test from 'node:test';
import assert from 'node:assert/strict';
import {MATERIALS,IDEAS,BUILDINGS} from '../development.js';

test('every Caesar research card identifies its work, opening passage and bilingual reading note',()=>{
 const cards=[...MATERIALS,...IDEAS].filter(c=>c.source.url.includes('/work-caesar-'));
 assert.equal(cards.length,30);
 assert.equal(new Set(cards.map(c=>c.source.guide?.[0])).size,30);
 for(const {id,source:r} of cards){
  const gallic=r.url.includes('gallic-war');
  const author=gallic?'Caesar, Gallic War ':'Caesar, Civil Wars ';
  assert.ok(r.title.startsWith(author),id);
  assert.equal(r.titleZh,(gallic?'凯撒《高卢战记》':'凯撒《内战记》')+r.title.slice(author.length),id);
  assert.match(new URL(r.url).hash,/^#par-e[0-9]+-p[0-9]+$/,id);
  assert.match(r.guideLabel[0],/Caesar/);
  assert.match(r.guideLabel[1],/凯撒/);
  assert.match(r.guide[0],/[a-z]{4}/);
  assert.match(r.guide[1],/[一-龥]{4}/);
 }
});

test('Chinese research, building and secondary citations have localized titles',()=>{
 for(const item of [...MATERIALS,...IDEAS,...BUILDINGS]){
  const main=item.source||MATERIALS.find(c=>c.id===item.tech).source;
  for(const ref of [main,...item.additionalSources||[]])assert.match(ref.titleZh||'',/[一-龥]/,item.id);
 }
});
