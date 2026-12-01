import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {templatesFor} from '../legion-designer.js?v=world-main-merge-1';
import {armyCompositionText} from '../map-lab/army-composition.js?v=world-main-merge-1';

test('an organized army shows its saved units by name in both languages',()=>{
 const s=newGame('caesar'),template=templatesFor(s,'caesar')[0],unit=s.armies.find(a=>a.id==='xiii');
 unit.formation={templateId:template.id,version:template.version,main:{...template.main},support:{...template.support},comp:{...template.main,...template.support}};
 const saved=upgradeSave(JSON.parse(JSON.stringify(s))).armies.find(a=>a.id==='xiii');
 assert.match(armyCompositionText(saved,'en'),/Legionary cohort ×10/);
 assert.match(armyCompositionText(saved,'zh'),/军团大队 ×10/);
 assert.match(armyCompositionText(saved,'zh'),/侦察兵 ×1/);
 assert.doesNotMatch(armyCompositionText(saved,'en'),/cohort:|roman_cavalry|\{|\}/);
});

test('legacy or malformed unit keys are never shown as internal names',()=>{
 assert.equal(armyCompositionText({composition:{cohort:2,levy3:3}},'zh'),'军团大队 ×2');
 assert.equal(armyCompositionText({composition:{levy3:3}},'en'),'');
 assert.equal(armyCompositionText({formation:{main:{cohort:-1},support:{scouts:1.5}}},'en'),'');
});

test('a Han levy displays its physically equipped mounted scouts in both languages',()=>{
 assert.equal(armyCompositionText({men:3000,mounted:100},'en'),'Mounted scouts 100');
 assert.equal(armyCompositionText({men:3000,mounted:100},'zh'),'骑乘侦察兵 100');
 assert.equal(armyCompositionText({men:50,mounted:100},'en'),'Mounted scouts 50');
 assert.equal(armyCompositionText({men:3000,mounted:-1},'en'),'');
});
