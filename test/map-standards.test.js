import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame} from '../engine.js';
import {drawMap} from '../map.js';

test('neighboring and co-located standards remain separate at campaign scales',()=>{
 for(const player of ['caesar','senate']){
  const s=newGrandGame(player);
  const unit=s.armies.find(a=>a.owner===player&&a.men>0);
  for(const count of [0,6]){
   for(let i=0;i<count;i++)s.armies.push({...unit,id:'reinforcement-'+i});
   for(const view of [[0,0,1130,692],[203,125,723,443],[420,180,160,120]]){
    const svg=drawMap(s,{lang:'en',mode:'political',view});
    const flags=[...svg.matchAll(/<g data-army="([^"]+)"[^>]*transform="translate[(]([^ ]+) ([^)]+)[)] scale[(]([^)]+)[)]"[^>]*>.*?<text x="27" y="14">([^<]+)/g)];
    assert.ok(flags.length>=count+2);
    for(const [i,[,id,x,y,k,label]] of flags.entries()){
     if(!s.armies.some(a=>a.owner===player&&a.id===id))assert.equal(label,'?');
     for(const [,,otherX,otherY] of flags.slice(0,i))
      assert.ok(Math.abs(x-otherX)>=36*k||Math.abs(y-otherY)>=19*k,id+' covered another flag');
    }
   }
  }
 }
});
