import {newGame,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {performance} from 'node:perf_hooks';
const [first='0',count='1',months='144',mode='normal']=process.argv.slice(2);
for(let i=+first;i<+first+ +count;i++){
 const start=performance.now();
 let s=newGame(i%4===0?'han':'senate');
 s.seed=s.paths.seed=49049+7919*i;
 if(i%3===2)s.paths.nations.senate.goal=3;
 if(i%3===1)s.paths.nations.senate.goal=0;
 if(mode==='peace'){s.wars=[];s.simPeace=true}
 const weights={legacy:0,faith:1,dominion:2,science:3};
 if(mode in weights)for(const n of Object.values(s.paths.nations))n.goal=weights[mode];
 let turn=0,peak=0;
 for(;turn<+months&&!s.paths.wins.length;turn++){
  if(mode==='peace')s.wars=[];
  tick(s,{autoplayPlayer:true});
  if(turn%36===35)s=upgradeSave(JSON.parse(JSON.stringify(s)));
  if(turn%12===0)peak=Math.max(peak,process.memoryUsage().heapUsed);
 }
 const w=s.paths,ns=Object.values(w.nations);
 console.log(JSON.stringify({i,mode,turn,wins:w.wins,peak,seconds:(performance.now()-start)/1000,faiths:Object.keys(w.faiths).length,units:w.units.length,works:w.works.length,levels:Math.max(...ns.map(n=>n.levels.reduce((a,b)=>a+b))),progress:[0,1,2,3].map(j=>Math.max(...ns.map(n=>n.progress[j]))),labs:Math.max(...ns.map(n=>Object.keys(n.labs).length)),money:s.factions.senate.treasury}));
}