import {newGame,tick,upgradeSave} from '../engine.js';
import {appendFileSync,readFileSync,readdirSync} from 'node:fs';
const sides=['caesar','senate'];
const sum=a=>a.reduce((n,v)=>n+v,0);
const men=(s,id)=>sum(s.armies.filter(a=>a.owner===id).map(a=>a.men));
const [group,slot,count]=process.argv.slice(2);
function run(i){
 const player=sides[i%2],seed=4904901+Math.floor(i/2)*113;
 const s=newGame(player);s.seed=seed;
 s.difficulty=group==='hard'?['hard','expert'][i%2]:'standard';
 if(group==='styles')s.doctrines={caesar:['rush','guard','raid','siege'][i%4],senate:['guard','raid','siege','rush'][i%4]};
 if(group==='reverse'){
  for(const a of s.armies.filter(a=>a.owner===player)){a.men=Math.floor(a.men*.32);a.morale=40}
 }
 let prior=s.regions.find(r=>r.id==='roma').owner;
 const tracks=new Map(),r={group,i,seed,player,difficulty:s.difficulty,first:null,months:0,capital:0,loss:0,wipes:0,units:0,bankrupt:false,hunger:false,marches:0,reversals:0,idle:0,events:0,loaded:false};
 const horizon=group==='long'?480:241;
 let silence=0;
 try{
  for(let t=1;t<=horizon;t++){
   const before=s.battles?.[0]?.id;
   tick(s,{autoplayPlayer:true});r.months=t;
   const owner=s.regions.find(p=>p.id==='roma').owner;
   if(prior!==owner){r.capital++;prior=owner}
   let active=false;
   for(const b of s.battles||[]){
    if(b.id===before)break;
    if(!sides.includes(b.attacker.owner)||!sides.includes(b.defender.owner))continue;
    r.first??=t;r.loss+=b.lossA+b.lossD;active=true;
    if(!b.dispersed)for(const [side,l] of [[b.attacker,b.lossA],[b.defender,b.lossD]]){
     for(const u of side.units||[{men:side.men,loss:l}]){r.units++;if(u.loss>=u.men)r.wipes++}
    }
   }
   for(const a of s.armies){
    if(!Number.isFinite(a.men)||a.men<0)throw Error('invalid formation '+a.id);
    if(!sides.includes(a.owner))continue;
    const last=tracks.get(a.id);
    if(a.move&&last?.to!==a.move.to){
     r.marches++;active=true;
     if(last?.from===a.move.to&&last.to===a.region&&t-last.t<=4)r.reversals++;
     tracks.set(a.id,{from:a.region,to:a.move.to,t});
    }
   }
   for(const id of sides){
    const f=s.factions[id];if(![f.food,f.treasury,f.manpower].every(Number.isFinite))throw Error('invalid economy '+id);
    r.bankrupt||=f.treasury<0;r.hunger||=f.food<0;
   }
   if(t===1){const copy=upgradeSave(JSON.parse(JSON.stringify(s)));if(!copy||men(copy,player)!==men(s,player))throw Error('load mismatch');r.loaded=true}
   if(active){silence=0;r.events++}else r.idle=Math.max(r.idle,++silence);
   if(s.victory||s.defeat||s.peacefulVictory){r.winner=s.victor||'peace';break}
  }
 }catch(e){r.error=String(e.stack);process.exitCode=1}
 r.winner??='open';r.recovered=s.front?.returned||0;
 return r;
}
if(group==='report'){
 const data=readdirSync('trials').filter(x=>x.endsWith('.ndjson')).flatMap(x=>readFileSync('trials/'+x,'utf8').trim().split('\n').map(JSON.parse));
 for(const g of new Set(data.map(x=>x.group))){
  const a=data.filter(x=>x.group===g),n=a.length,total=k=>sum(a.map(x=>+x[k])),pct=fn=>a.filter(fn).length/n;
  const interval=fn=>{const p=pct(fn),z=1.96,b=1+z*z/n,c=(p+z*z/(2*n))/b,d=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/b;return [p,c-d,c+d]};
  const complete=a.filter(x=>x.winner!=='open').map(x=>x.months).sort((a,b)=>a-b);
  console.log('BALANCE',JSON.stringify({g,n,unique:new Set(a.map(x=>x.i)).size,errors:a.filter(x=>x.error).length,caesar:interval(x=>x.winner==='caesar'),senate:interval(x=>x.winner==='senate'),open:interval(x=>x.winner==='open'),early:interval(x=>x.winner!=='open'&&x.months<=12),medianAll:complete[Math.floor(n/2)]??'censored',meanComplete:sum(complete)/complete.length,first:total('first')/a.filter(x=>x.first).length,capital:total('capital')/n,loss:total('loss')/n,wipes:total('wipes')/total('units'),loaded:total('loaded'),bankruptcy:total('bankrupt')/n,hunger:total('hunger')/n,reversals:total('reversals')/total('marches'),maxQuiet:Math.max(...a.map(x=>x.idle)),activeMonthsPerYear:12*total('events')/total('months'),returned:total('recovered')/n,playerWin:interval(x=>x.winner===x.player)}));
 }
}else{
 for(let i=Number(slot)*Number(count);i<(+slot+1)*count;i++){
  const r=run(i);appendFileSync(group+'-'+slot+'.ndjson',JSON.stringify(r)+'\n');console.log('TRIAL',i,r.months,r.winner,r.error||'');
 }
}
