import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,army,region,tick,upgradeSave,researchInnovation,adoptIdea} from '../engine.js';
import {development,removeIdea} from '../development.js';
import {probePositions,assessment} from '../reconnaissance.js';
import {intelligenceHtml} from '../recon-ui.js';
import {ideasPanel} from '../development-ui.js';

const id='numidian-mounted-scouts',owner='numidia',target='mauretania',unit='numidiaarmy';
const check=s=>assessment(s,unit,target).probeAlertPercent;

test('mounted screens are paid, terrain-specific, reversible and disclose no enemy presence',()=>{
 let s=newGrandGame(owner);
 assert.ok(researchInnovation(s,owner,'idea',id).ok);
 for(let i=0;i<4;i++)tick(s);
 s.wars.push([owner,target]);
 assert.equal(check(s),55);
 assert.ok(adoptIdea(s,owner,id,0).ok);
 assert.equal(check(s),55);
 for(let i=0;i<2;i++)tick(s);
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(check(s),35);
 const absent=structuredClone(s);
 absent.armies=absent.armies.filter(a=>a.owner!==target);
 for(const lang of ['en','zh']){
  assert.match(ideasPanel(s,lang),lang==='en'?/Probing a plain.*20 percentage points/:/平原接敌试探.*20 个百分点/);
  const html=game=>intelligenceHtml(assessment(game,unit,target),region(game,target),lang);
  assert.equal(html(s),html(absent));
  assert.match(html(s),/35%/);
 }
 region(s,target).terrain='hills';
 assert.equal(check(s),55);
 region(s,target).terrain='plain';
 assert.ok(removeIdea(s,owner,'military').ok);
 assert.equal(check(s),35);
 for(let i=0;i<2;i++)tick(s);
 assert.equal(check(s),55);
});

test('matched probe rolls lower real enemy alerts only on plains while keeping losses and uncertainty',()=>{
 const alerts=[];
 for(const terrain of ['plain','hills'])for(const mounted of [false,true]){
  const s=newGrandGame(owner);
  s.wars.push([owner,target]);
  region(s,target).terrain=terrain;
  if(mounted)development(s,owner).slots.military[0]=id;
  let losses=0,unknown=0;
  for(let i=0;i<200;i++){
   const a=army(s,unit);
   a.reconPending=null;a.men=5000;a.morale=70;
   s.factions[owner].food=10;s.reconSeed=Math.imul(i+1,0x9e3779b1)>>>0;
   const result=probePositions(s,unit,target);
   assert.ok(result.ok);
   assert.equal(s.factions[owner].food,7);
   if(result.report.min==null)unknown++;
   else assert.ok(result.report.max>result.report.min);
   losses+=result.loss;
  }
  assert.ok(losses>0&&unknown>0);
  alerts.push(s.militaryAlerts.filter(e=>e.owner===target).length);
 }
 assert.ok(alerts[1]>0&&alerts[1]<alerts[0]);
 assert.deepEqual(alerts.slice(2),[alerts[0],alerts[0]]);
 console.log({plain:alerts.slice(0,2),hills:alerts.slice(2)});
});
