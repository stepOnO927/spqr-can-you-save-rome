import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeProfile,exportProfile,importProfile} from '../legacy/legacy-core.js';
import {startRace,selectableDrivers,settleRace} from '../legacy/race.js';

function run(t){
 const win=new EventTarget(),doc=new EventTarget();
 let frame=null,now=performance.now(),finishes=0;
 const states=[];
 t.after(()=>race.stop());
 for(const [key,value] of Object.entries({window:win,document:doc,requestAnimationFrame:fn=>{frame=fn;return 1},cancelAnimationFrame:()=>{frame=null}})){
  const old=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{configurable:true,value});
  t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]});
 }
 const ctx=new Proxy({},{get:()=>()=>{}}),hud={};
 const race=startRace({width:760,height:430,getContext:()=>ctx},hud,'Titus',()=>finishes++,false,'gold','oval','en',[],p=>states.push(p));
 const key=(code,type='keydown',repeat=false)=>win.dispatchEvent(Object.assign(new Event(type),{code,repeat}));
 const step=()=>{now+=50;frame?.(now);return race.snapshot()};
 return {race,win,doc,key,step,states,hud,finishes:()=>finishes};
}
test('focus loss freezes the whole field and resume clears stale input',t=>{
 const {race,win,doc,key,step,states,hud,finishes}=run(t);
 key('ArrowUp');step();step();const original=step(),text=hud.textContent;
 win.dispatchEvent(new Event('blur'));
 doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));
 for(let i=0;i<1600;i++)step();
 assert.deepEqual(race.snapshot(),original);
 assert.equal(hud.textContent,text);
 assert.equal(finishes(),0);
 doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));
 assert.equal(race.paused,true);
 key('KeyP');key('KeyP','keydown',true);key('ArrowUp','keydown',true);
 assert.ok(step().speed<original.speed);
 doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));
 assert.deepEqual(states,[true,false,true]);
 race.stop();key('KeyP');race.setPaused(false);
 assert.deepEqual(states,[true,false,true]);
});
test('brake takes priority over throttle and burst, releasing touch preserves held keyboard input',t=>{
 const {race,key,step}=run(t);
 key('ArrowUp');race.control('ArrowUp',true);
 step();step();const speed=step().speed;
 race.control('ArrowUp',false);
 const faster=step().speed;
 assert.ok(faster>speed);
 race.control('Space',true);race.control('ArrowDown',true);
 assert.ok(step().speed<faster);
 race.control('ArrowDown',false);
 assert.ok(step().speed>0);
});

test('podium and tight cup invitations survive backup, elimination and duplicate settlement',()=>{
 const p=normalizeProfile({});
 const roster=p=>selectableDrivers(p.race.eliminated,p.race);
 const podium={id:'podium',driver:'Aurelia',place:3,lastDriver:'Nero'};
 assert.ok(!roster(p).includes('Cassia'));
 assert.equal(settleRace(p,podium).payout,35);
 assert.ok(roster(p).includes('Cassia'));
 assert.ok(!roster(p).includes('Decimus'));
 const backup=importProfile(exportProfile(p)),balance=backup.coins;
 assert.equal(settleRace(backup,podium).ok,false);
 assert.equal(backup.coins,balance);
 assert.equal(settleRace(backup,{id:'tight',driver:'Cassia',place:1,lastDriver:'Flavia',track:'tight'}).payout,100);
 assert.ok(roster(backup).includes('Decimus'));
 assert.equal(settleRace(backup,{id:'out',driver:'Decimus',place:5,lastDriver:'Decimus'}).payout,0);
 const restored=importProfile(exportProfile(backup));
 assert.ok(!roster(restored).includes('Decimus'));
 assert.ok(roster(restored).includes('Cassia'));
 assert.equal(restored.coins,balance+100);
 assert.equal(restored.race.runs,3);
});
