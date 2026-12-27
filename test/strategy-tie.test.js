import test from 'node:test';
import assert from 'node:assert/strict';
import {leadingAlternative} from '../paths.js';

test('a clear leader always wins and tied alternatives do not always select works',()=>{
 const outcomes=new Set();
 const progress=Object.freeze([88,88,32,88]);
 for(let i=0;i<300;i++){
  const seed=(i*7919+49049)>>>0;
  assert.equal(leadingAlternative([85,72,92,91],seed,'senate'),2);
  const result=leadingAlternative(progress,seed,'senate');
  assert.equal(result,leadingAlternative([...progress],seed,'senate'));
  outcomes.add(result);
 }
 assert.deepEqual([...outcomes].sort(),[0,1,3]);
});
