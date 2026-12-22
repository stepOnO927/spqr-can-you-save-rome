import test from 'node:test';
import assert from 'node:assert/strict';
import {importSaves,transferIssue} from '../save-transfer.js';

const archive='spqr-legacy-archive',slot='spqr-save-1';
const campaign=JSON.stringify({player:'caesar',regions:[{id:'italy'}],armies:[],factions:{caesar:{}}});
const bundle={format:'spqr-save-transfer',version:1,saves:{[slot]:campaign,[archive]:'[{"id":"incoming"}]'}};

test('a damaged local archive blocks only its own merge and remains byte-for-byte intact',()=>{
 for(const original of ['','[{"id":','null','{}']){
  const data=new Map([[archive,original]]);
  const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const result=importSaves(bundle,storage);
  assert.deepEqual(result.imported,[slot]);
  assert.equal(data.get(slot),campaign);
  assert.equal(data.get(archive),original);
  assert.deepEqual(result.skipped,[archive+': existing archive invalid']);
  assert.match(transferIssue(result.skipped[0],true),/本地档案损坏/);
  assert.deepEqual(importSaves(bundle,storage).unchanged,[slot]);
  assert.equal(data.size,2);
 }
});

test('skip reasons retain their English API values and have localized slot names',()=>{
 const issue='spqr-save-3: no empty slot';
 assert.equal(transferIssue(issue,false),issue);
 assert.equal(transferIssue(issue,true),'战役存档 3：没有空闲栏位');
 assert.equal(transferIssue('spqr-han-save-browser: invalid save',true),'西汉存档：存档格式无效');
});
