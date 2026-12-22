import {newGame,tick,PLAYABLE} from '../engine.js?v=world-main-merge-1';
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads';
if(isMainThread){
 // Pass 1 for a quick pass. The default covers all ten perspectives and four seeds.
 const runs=PLAYABLE.flatMap(player=>[49049,12345,98765,24680].slice(0,Number(process.argv[2]||4)).map(seed=>({player,seed})));
 const total={};
 await Promise.all(Array.from({length:6},async()=>{while(runs.length){
 const job=runs.shift();
 const result=await new Promise((resolve,reject)=>new Worker(new URL(import.meta.url),{workerData:job}).on('message',resolve).on('error',reject));
 console.log(job.player,job.seed,JSON.stringify(result));
 for(const [key,n] of Object.entries(result))total[key]=(total[key]||0)+n;
 }}));
 console.log('total',total);
}else{
 const {player,seed}=workerData;
 const s=newGame(player);s.seed=seed;s.difficulty='expert';
 let changes=0,movingArmyMonths=0;
 const requests=new Set(),refusals=new Set(),patrols=new Set();
 for(let i=0;i<120;i++){
 const before=new Map(s.regions.map(r=>[r.id,r.owner]));
 tick(s,{autoplayPlayer:true,playerDifficulty:'expert'});
 changes+=s.regions.filter(r=>before.has(r.id)&&r.owner!==before.get(r.id)).length;
 for(const x of s.world.agreementLetters||[]){
   if(x.type!=='military_access')continue;
   requests.add(x.id);
   if(x.status==='refused')refusals.add(x.id);
   if(x.patrol)patrols.add(x.id);
 }
 movingArmyMonths+=s.armies.filter(a=>a.move).length;
 }
 const incidents=s.borderIncidents;
 parentPort.postMessage({months:120,changes,movingArmyMonths,requests:requests.size,refused:refusals.size,patrols:patrols.size,incidents:incidents.length,active:Number(incidents.length>0),skirmishes:incidents.filter(x=>x.defenderArmyId).length,escalated:incidents.filter(x=>x.resolution==='war').length});
}
