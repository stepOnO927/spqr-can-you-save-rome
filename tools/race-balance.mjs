import assert from 'node:assert/strict';
import {startRace} from '../legacy/race.js';

// Run the real race loop with a fixed animation clock and a drawing sink.
globalThis.window = new EventTarget();
let frame;
globalThis.requestAnimationFrame = fn => {frame=fn;return 1};
globalThis.cancelAnimationFrame = () => {frame=null};
const noop=()=>{};
const ctx=new Proxy({}, {get:()=>noop});
const canvas={width:760,height:430,getContext:()=>ctx};
function drive(track,festival,hz,limit){
 const [rx,ry]=track==='tight'?[235,112]:[260,145];
 let result;
 const race=startRace(canvas,{},'Aurelia',r=>result=r,festival,'gold',track);
 const start=performance.now();
 for(let i=1;i<=76*hz&&!result;i++){
  const s=race.snapshot();
  const angle=Math.atan2((s.y-215)/ry,(s.x-380)/rx)+.22;
  const delta=Math.atan2(215+ry*Math.sin(angle)-s.y,380+rx*Math.cos(angle)-s.x)-s.heading;
  const steer=Math.atan2(Math.sin(delta),Math.cos(delta));
  race.control('ArrowRight',steer>.045);
  race.control('ArrowLeft',steer<-.045);
  race.control('ArrowUp',s.speed<limit);
  frame(start+1000*i/hz);
 }
 assert.ok(result);
 assert.equal(frame,null);
 assert.equal(result.retired,false);
 assert.ok(result.standings.every(r=>r.time>0));
 assert.equal(result.standings.length,5);
 assert.equal(result.elapsed,Math.round(result.standings.at(-1).time));
 assert.equal(result.lastDriver,result.standings.at(-1).name);
 const player=result.standings[result.place-1];
 const rivals=result.standings.filter(r=>r.name!=='Aurelia');
 console.log(track,festival?'festival':'standard',hz,limit,result.place,player.time?.toFixed(2),rivals.map(r=>r.time?.toFixed(2)).join(' '),result.durability);
 return {player,rivals,result};
}
const baseline=new Map();
for(const track of ['oval','tight'])for(const hz of [30,60])for(const limit of [252,200,165]){
 const standard=drive(track,false,hz,limit);
 const festival=drive(track,true,hz,limit);
 assert.ok(festival.rivals.every((r,i)=>r.time<standard.rivals[i].time));
 if(limit===252){
  for(const run of [standard,festival]){
   assert.equal(run.result.place,1);
   assert.ok(run.rivals[0].time<run.player.time*1.4,'leaders should stay competitive');
   const key=hz+'-'+run.result.festival;
   if(track==='oval')baseline.set(key,run.rivals[0].time);
   else assert.ok(run.rivals[0].time<baseline.get(key)-1,'short circuit should be faster');
  }
 }else{
  assert.ok(festival.result.place>standard.result.place);
  if(limit===165)assert.ok(standard.result.place>1&&standard.result.place<5);
 }
}
