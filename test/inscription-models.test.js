import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,region} from '../engine.js';
import {advanceDevelopment,constructionCheck,startConstruction,localBuildingEffects} from '../development.js';
import {inscriptionModels,constructionPanel,developmentPanel} from '../development-ui.js';

const choices={senate:'works',caesar:'works',egypt:'priests',numidia:'family',mauretania:'family',armenia:'boundary',galatia:'letter',parthia:'court',bosporus:'grain'};
for(const [owner,first] of Object.entries(choices))test(owner+' can build and retain a dedication in either language',()=>{
 for(const lang of ['en','zh']){
  const models=inscriptionModels(owner,lang);
  assert.equal(models[0].id,first);
  assert.equal(models.at(-1).id,'custom');
  assert.equal(models.at(-1).text,'');
  for(const m of models.slice(0,-1)){
   assert.ok(m.text.length>0&&m.text.length<=120&&m.label&&m.note);
   if(m.id!=='civic')assert.equal(new URL(m.url).protocol,'https:');
  }
  let s=newGrandGame(owner);
  const d=s.development[owner];
  d.knownMaterial.push('stone-inscription');
  d.materials.stone=20;s.factions[owner].treasury=300;
  const id=s.regions.find(r=>r.owner===owner&&constructionCheck(s,owner,r.id,'monument').ok).id;
  const quote=constructionCheck(s,owner,id,'monument');
  assert.ok(startConstruction(s,owner,id,'monument',models[0].text).ok);
  assert.equal(s.factions[owner].treasury,300-quote.cost);
  assert.equal(d.materials.stone,17);
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  for(let i=0;i<4;i++)advanceDevelopment(s);
  const built=region(s,id);
  assert.equal(built.inscriptions.at(-1).text,models[0].text);
  assert.equal(built.inscriptions.at(-1).owner,owner);
  assert.equal(localBuildingEffects(built).legitimacy,1);
  const other=lang==='en'?'zh':'en';
  assert.ok(constructionPanel(s,other,built).includes(models[0].text));
  built.owner=owner==='senate'?'caesar':'senate';
  const captured=region(upgradeSave(JSON.parse(JSON.stringify(s))),id);
  assert.equal(captured.monumentPatron,owner);
  assert.equal(captured.inscriptions.at(-1).text,models[0].text);
  assert.equal(localBuildingEffects(captured).legitimacy,undefined);
 }
});

test('Roman altar drafts distinguish the original magistrate from the playable name',()=>{
 for(const owner of ['senate','caesar']){
  let s=newGrandGame(owner);
  const d=s.development[owner];
  d.knownMaterial.push('stone-inscription');
  d.materials.stone=20;s.factions[owner].treasury=300;
  const id=s.regions.find(r=>r.owner===owner&&constructionCheck(s,owner,r.id,'monument').ok).id;
  const draft=inscriptionModels(owner,'en').find(m=>m.id==='altar');
  for(const lang of ['en','zh']){
   const model=inscriptionModels(owner,lang).find(m=>m.id==='altar');
   assert.equal(model.text,draft.text);
   assert.match(model.note,lang==='zh'?/虚构.*卡尔维努斯/:/fictional.*Calvinus/);
   const html=developmentPanel(s,lang,'material');
   assert.ok(html.includes(model.url));
   assert.ok(model.url.endsWith('#801'));
   assert.ok(html.includes('dedicat1.html#658'));
   assert.match(html,lang==='zh'?/三处铭文.*疑问/:/three inscriptions remains uncertain/);
  }
  assert.ok(startConstruction(s,owner,id,'monument',draft.text).ok);
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  for(let i=0;i<4;i++)advanceDevelopment(s);
  assert.equal(region(s,id).inscriptions.at(-1).text,draft.text);
 }
});
