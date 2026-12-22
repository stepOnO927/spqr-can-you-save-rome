import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,newGame,upgradeSave} from '../engine.js';
import {constructionSites,constructionCheck,BUILDINGS,development,startConstruction} from '../development.js';
import {developmentPanel} from '../development-ui.js';

test('site lists match funded construction orders for every building in both campaigns',()=>{
 for(const s of [newGame('senate'),newGrandGame('senate')]){
  for(const owner of new Set(s.regions.map(r=>r.owner))){
   if(!s.factions[owner]||owner==='rebels')continue;
   const d=development(s,owner);
   s.factions[owner].treasury=1000;
   d.materials={timber:100,stone:100,metal:100};
   for(const b of BUILDINGS){
    const {sites,blocked}=constructionSites(s,owner,b);
    const owned=s.regions.filter(r=>r.owner===owner);
    assert.equal(sites.length+Object.values(blocked).reduce((sum,x)=>sum+x,0),owned.length);
    if(!d.knownMaterial.includes(b.tech))d.knownMaterial.push(b.tech);
    assert.deepEqual(sites.map(r=>r.id),owned.filter(r=>constructionCheck(s,owner,r.id,b.id).ok).map(r=>r.id),owner+' '+b.id);
   }
  }
 }
});

test('mine preview is free, updates with labor, ownership and works, and survives reload',()=>{
 const s=newGrandGame('senate'),mine=BUILDINGS.find(b=>b.id==='mine');
 const before=JSON.stringify(s),survey=()=>constructionSites(s,'senate',mine);
 assert.equal(survey().sites.length,3);
 assert.equal(JSON.stringify(s),before);
 const [a,b,c]=survey().sites;
 assert.equal(startConstruction(s,'senate',a.id,'mine').reason,'technology');
 a.population=5999;b.owner='caesar';c.buildings.push('mine');
 assert.equal(survey().sites.length,0);
 assert.equal(survey().blocked.labor,1);
 assert.equal(survey().blocked.built,1);
 a.population=6000;
 const d=development(s,'senate');d.knownMaterial.push(mine.tech);
 assert.ok(startConstruction(s,'senate',a.id,'mine').ok);
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(constructionSites(restored,'senate',mine).blocked.busy,1);
 assert.equal(constructionSites(restored,'senate',mine).sites.length,0);
});

test('an Egyptian player sees zero mine sites and no names from foreign deposits',()=>{
 const s=newGrandGame('egypt');
 for(const lang of ['en','zh']){
  const html=developmentPanel(s,lang,'material');
  const mine=html.match(/data-sites="mine">([\s\S]+?)<\/details>/)[1];
  assert.match(mine,lang==='zh'?/可选新址 0 处/:/Potential new sites: 0/);
  assert.doesNotMatch(mine,/Carthago Nova|新迦太基|Bibracte|比布拉克特/);
 }
});
