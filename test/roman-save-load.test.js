import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js';
import {prepareRomanSave} from '../roman-save-load.js';

test('valid Roman saves load; bad dates and duplicate region records are rejected',()=>{
 const source=newGame('caesar');const original=JSON.stringify(source);
 const valid=prepareRomanSave(JSON.parse(original),upgradeSave);assert.equal(valid.player,'caesar');assert.equal(valid.month,source.month);
 const wrongDate=JSON.parse(original);wrongDate.month=13;assert.throws(()=>prepareRomanSave(wrongDate,upgradeSave));
 const duplicate=JSON.parse(original);duplicate.regions.push(structuredClone(duplicate.regions[0]));assert.throws(()=>prepareRomanSave(duplicate,upgradeSave));
 assert.equal(JSON.stringify(source),original);
});
