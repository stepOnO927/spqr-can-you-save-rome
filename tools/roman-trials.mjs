// Run the same instruments on the separate, immutable PR base checkout.
const {newGame,tick,upgradeSave,diplomacy,sendInquiry,isWar}=await import(
 process.argv[2]==='baseline'?'../baseline/engine.js?v=world-main-merge-1':'../engine.js?v=world-main-merge-1'
);
import {balance} from '../front.js';
import {appendFileSync,readFileSync,readdirSync} from 'node:fs';
const sides=['caesar','senate'];
const sum=a=>a.reduce((n,v)=>n+v,0);
const men=(s,id)=>sum(s.armies.filter(a=>a.owner===id).map(a=>a.men));
const [group,slot,count]=process.argv.slice(2);
if(group.startsWith('tune-')||process.env.CALIBRATION_INDEX!==undefined){
 const idx=Number(process.env.CALIBRATION_INDEX??group.slice(5));
 if(!Number.isInteger(idx)||idx<0||idx>3)throw Error('calibration settings');
 Object.assign(balance,{levyTerm:idx===0?0:4,taxBuffer:idx===3?48:0,peaceReserve:idx!==1});
 console.log('RULES',group,JSON.stringify(balance));
}
function snapshot(s){
 return sides.map(id=>{
  const f=s.factions[id];
  return [men(s,id),f.treasury,f.food,f.manpower,s.front?.chamber?.[id]||0,
   ...['captives','care'].map(k=>sum((s.front?.[k]||[]).filter(x=>x.owner===id).map(x=>x.count)))];
 });
}
function checkSave(s,r,t){
 const before=snapshot(s);
 if(!before.flat().every(Number.isFinite))throw Error('invalid reserve or ledger at '+t);
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 if(!restored||restored.year!==s.year||restored.month!==s.month||
    JSON.stringify(snapshot(restored))!==JSON.stringify(before))throw Error('save changed resources at '+t);
 r.checkpoints.push(t);r.loaded=true;
}
function run(i,group=process.argv[2]){
 const player=sides[i%2],seed=4904901+Math.floor(i/2)*113;
 const s=newGame(player);s.seed=seed;
 s.difficulty=group==='hard'?['hard','expert'][Math.floor(i/2)%2]:'standard';
 // Trace the first paired expert opening without altering decisions or RNG.
 if(group==='hard'&&(i===2||i===3)){
  for(const side of sides){
   const f=s.factions[side];
   let gold=f.treasury;
   Object.defineProperty(f,'treasury',{enumerable:true,configurable:true,get(){return gold},set(next){
    if(s.year===-49&&s.month<=5&&next!==gold){
     const caller=new Error().stack.split('\n')[2].trim().replace(/file:.*\//,'');
     console.log('BUDGET',i,s.month,side,gold,next,caller);
    }
    gold=next;
   }});
  }
 }
 if(group==='styles')s.doctrines={caesar:['rush','guard','raid','siege'][Math.floor(i/2)%4],senate:['guard','raid','siege','rush'][Math.floor(i/2)%4]};
 if(group==='reverse'){
  for(const a of s.armies.filter(a=>a.owner===player)){a.men=Math.floor(a.men*.32);a.morale=40}
 }
 let prior=s.regions.find(r=>r.id==='roma').owner;
 const tracks=new Map(),r={group,i,seed,player,difficulty:s.difficulty,first:null,months:0,capital:0,loss:0,wipes:0,units:0,bankrupt:false,hunger:false,marches:0,reversals:0,idle:0,events:0,loaded:false};
 r.checkpoints=[];r.rules=group==='baseline'?{base:process.env.BASELINE_SHA}:{...balance};r.styles=s.doctrines;r.routeOptions=0;r.decisions=0;r.factionDebt={};r.samples=[];
 const horizon=group==='long'?480:241;
 let silence=0,quiet=0;
 r.counters={};r.returnReasons={};r.quietChoices=0;r.petitions=0;r.recruits={};
 const known=new Set(s.armies.map(a=>a.id));
 try{
  for(let t=1;t<=horizon;t++){
   const beforeEvents=s.front?.politics?.[player]?.next,returned=s.front?.returned||0;
   const before=s.battles?.[0]?.id,delegates=s.front?.chamber?.[player]||0;
   tick(s,{autoplayPlayer:true});r.months=t;
   if((process.env.TRACE&&i===0&&t<60)||(group==='hard'&&i<4&&t<=10)||(group==='reverse'&&i<=1&&t<=24))console.log(group==='reverse'?'RETREAT'+i:group==='hard'?'OPEN'+i:'FRONT',t,sides.map(id=>[id,s.factions[id].treasury,s.factions[id].food,s.regions.filter(r=>r.owner===id).length].join('/')).join(' '),s.armies.filter(a=>sides.includes(a.owner)).map(a=>[a.id,a.region,a.men,a.morale,a.move?.to||a.order?.kind||'idle'].join('/')).join(' '));
   const owner=s.regions.find(p=>p.id==='roma').owner;
   if(!r.peaceStart&&!isWar(s,'caesar','senate'))r.peaceStart=[t,owner,s.front?.chamber?.caesar||0,s.front?.chamber?.senate||0,
    (s.inquiries||[]).find(x=>x.subject==='peace'&&sides.includes(x.target)&&sides.includes(x.actor))?.actor||'other'];
   if(prior!==owner){r.capital++;prior=owner}
   let active=false;
   const event=s.front?.politics?.[player]?.next!==beforeEvents&&beforeEvents!=null;
    const paid=(s.front?.chamber?.[player]||0)>delegates;
    if(event)r.decisions++;
    if(paid)r.petitions++;
    let ownOrder=false;
   if(s.front?.returned>returned)r.firstRecovery??=t;
   if(t<=12||t%12===0)r.samples.push([t,...sides.flatMap(id=>[men(s,id),s.factions[id].treasury,s.factions[id].food,s.regions.filter(v=>v.owner===id).length])]);
   r.routeOptions=Math.max(r.routeOptions,new Set(s.armies.filter(a=>a.owner===player&&a.move).map(a=>a.move.to)).size);
   for(const b of s.battles||[]){
    if(b.id===before)break;
    if(!sides.includes(b.attacker.owner)||!sides.includes(b.defender.owner))continue;
    r.first??=t;r.loss+=b.lossA+b.lossD+(b.dispersed||0);active=true;
    if(!b.dispersed)for(const [side,l] of [[b.attacker,b.lossA],[b.defender,b.lossD]]){
     for(const u of side.units||[{men:side.men,loss:l}]){r.units++;if(u.loss>=u.men)r.wipes++}
    }
   }
   for(const a of s.armies){
    if(!Number.isFinite(a.men)||a.men<0)throw Error('invalid formation '+a.id);
    if(!sides.includes(a.owner))continue;
    if(!known.has(a.id)){
      known.add(a.id);
      if(a.musterRegion)(r.recruits[a.owner]??=[]).push([t,a.musterRegion,s.factions[a.owner].treasury]);
    }
    const last=tracks.get(a.id);
    if(a.move&&last?.to!==a.move.to){
     r.marches++;active=true;ownOrder||=a.owner===player;
     if(last?.from===a.move.to&&last.to===a.region&&t-last.t<=4){
       r.reversals++;
       // Keep the raw four-month count unchanged. Publish the order and
       // route context separately, without assuming every return was useful.
       const end=s.regions.find(v=>v.id===a.move.to);
       const reason=a.move.intent==='retreat'?'retreat':
        end?.owner!==a.owner?'hostileDestination':
        s.armies.some(b=>b.siege?.region===end.id)?'siege':
        s.world.lastSupplyRecovery?.[a.id]===s.year*12+s.month?'supply':
        a.morale<50?'lowMorale':end.administrativeStatus==='occupied'?'occupation':'other';
       r.returnReasons[reason]=(r.returnReasons[reason]||0)+1;
       const pair=[a.owner,a.region,a.move.to,a.order?.kind||'unclassified'].join('/');
       r.counters[pair]=(r.counters[pair]||0)+1;
      }
     tracks.set(a.id,{from:a.region,to:a.move.to,t});
    }
   }
   for(const id of sides){
    const f=s.factions[id];if(![f.food,f.treasury,f.manpower].every(Number.isFinite))throw Error('invalid economy '+id);
    if(process.env.TRACE_FOOD&&f.treasury<0&&!r.factionDebt[id])console.log('DEBT',group,i,id,t,f.treasury,f.food,f.manpower,men(s,id),s.regions.filter(x=>x.owner===id).length,isWar(s,'caesar','senate'));
    if(f.treasury<0)r.factionDebt[id]??=t;r.bankrupt||=f.treasury<0;r.hunger||=f.food<0;
    if(f.food<0&&!r.shortage){
     const owned=s.regions.filter(v=>v.owner===id);
     r.shortage={id,t,food:f.food,gold:f.treasury,men:men(s,id),land:owned.length,
      stores:sum(owned.map(v=>v.fieldStock||0)),grain:sum(owned.map(v=>s.markets?.regions?.[v.id]?.goods?.grain?.stock||0))};
     if(process.env.TRACE_FOOD)console.log('SHORT',i,s.difficulty,JSON.stringify(r.shortage));
    }
   }
   if(t===1||t===12||t===36||t%60===0||s.victory||s.defeat||s.peacefulVictory||t===horizon)checkSave(s,r,t);
   if(ownOrder||paid||event)quiet=0;else r.quietChoices=Math.max(r.quietChoices,++quiet);
    if(quiet===24&&s.front)console.log('QUIET',group,i,t,player,s.wars.filter(pair=>pair.includes(player)),s.regions.filter(r=>r.owner===player).map(r=>r.id),men(s,player),s.front.politics?.[player]?.next);
    if(active){silence=0;r.events++}else r.idle=Math.max(r.idle,++silence);
   if(s.victory||s.defeat||s.peacefulVictory){r.winner=s.victor||'peace';break}
  }
 }catch(e){r.error=String(e.stack);process.exitCode=1}
 r.winner??='open';
 if(process.env.TRACE_FOOD&&r.winner==='peace')console.log('TRUCE',group,i,JSON.stringify(r.peaceStart),r.months);
 if(r.bankrupt||r.hunger||r.winner==='open')console.log('EXCEPTION',group,i,r.factionDebt,JSON.stringify(r.shortage),r.winner,r.peaceStart?.[0]);
 if(r.winner==='open')console.log('UNRESOLVED',group,i,s.wars.filter(w=>w.includes(player)).map(w=>w.join('/')).join(','),JSON.stringify(sides.map(id=>{const f=s.factions[id];return [id,f.treasury,f.food,f.stability,f.legitimacy,men(s,id),s.front?.chamber?.[id]]})),r.quietChoices);
 r.italianPlan=s.front?.italianPlan;r.fieldPeace=s.front?.fieldPeace?.id||null;r.mandate=s.front?.chamber?.ratified||null;r.votes=s.front?.chamber;r.recovered=s.front?.returned||0;
 return r;
}
if(process.env.TRACE){
 const {attachHanWorld}=await import('../han/world.js?v=world-main-merge-1');
 const {placeEasternTrade}=await import('../han/markets.js?v=world-main-merge-1');
 const {recruit,issueMilitaryOrder}=await import('../engine.js?v=world-main-merge-1');
 for(const station of [null,'italiaN','roma','achaia']){
  const campaign=newGame('senate');
  const east=attachHanWorld(campaign,{seed:49});
  const silk=placeEasternTrade(east.state,{seller:'han',buyer:'external',origin:'changan',destination:'mediterranean_gate',commodity:'silk',quantity:1});
  if(station&&recruit(campaign,station)){
   for(const u of campaign.armies.filter(u=>u.owner==='senate'))issueMilitaryOrder(campaign,u.id,'guard');
  }
  for(let m=1;m<=120;m++){
   tick(campaign);
   if(m%12===0||campaign.defeat||m===silk.quote.months)console.log('CARAVAN',station,m,campaign.factions.senate.treasury,campaign.defeat||false,
    ['roma','italiaN','achaia','anatolia','syria'].map(id=>campaign.regions.find(r=>r.id===id)?.owner).join('/'));
   if(campaign.defeat)break;
  }
 }
}
if(process.env.TRACE||group.startsWith('tune-')){
 const senate=newGame('senate');senate.seed=(Math.imul(7,2654435761)>>>0);
 for(let i=0;i<12;i++)tick(senate);
 senate.seed=1587;
 const request=sendInquiry(senate,'senate','caesar','peace');
 for(let i=0;i<6&&isWar(senate,'caesar','senate');i++){
  tick(senate);
  const letter=senate.inquiries.find(x=>x.actor==='senate'&&x.target==='caesar'&&x.subject==='peace');
  console.log('EMBASSY',i,request.ok,letter?.status,letter?.sealed?.status,isWar(senate,'caesar','senate'));
 }
 if(!isWar(senate,'caesar','senate')){
  diplomacy(senate,'senate','caesar','improve');
  diplomacy(senate,'senate','caesar','improve');
  let peace=senate;
  const remain=12-(peace.world.peacefulSettlementMonths||0);
  for(let m=0;m<=remain;m++){
   if(m===remain)peace=upgradeSave(JSON.parse(JSON.stringify(peace)));
   if(m)tick(peace);
   const f=peace.factions.senate;
   console.log('ACCORD',m,f.stability,f.legitimacy,f.treasury,f.food,peace.world.peacefulSettlementMonths,peace.wars.filter(w=>w.includes('senate')).length,!!peace.peacefulVictory);
  }
 }
 const t=newGame('caesar');t.seed=103;t.world.intelSeed=(103^0x53a2)>>>0;t.world.dynasties.seed=(103^0xd3c1)>>>0;t.difficulty='expert';
 diplomacy(t,'caesar','egypt','war');
 for(let i=1;i<=96&&!t.defeat;i++){
  tick(t);
  if(i<=24)console.log('ALPINE',i,t.factions.senate.food,t.armies.filter(a=>a.owner==='senate').map(a=>[a.id,a.region,a.move?.to,a.move?.tactic,a.morale,a.men].join('/')).join(' '));
  if(i%6===0||t.defeat)console.log('MULTI',i,t.defeat||false,t.factions.caesar.treasury,t.armies.filter(a=>sides.includes(a.owner)).map(a=>[a.id,a.region,a.men,a.move?.to||a.order?.kind].join('/')).join(' '));
 }
}
if(group==='report'){
 const data=readdirSync('trials').filter(x=>x.endsWith('.ndjson')).flatMap(x=>readFileSync('trials/'+x,'utf8').trim().split('\n').map(JSON.parse));
 const sizes=slot==='baseline'?{baseline:1000}:{standard:3000,hard:1000,styles:2000,reverse:1000,long:500};
 const groups=new Set(data.map(x=>x.group));
 if(slot==='full'||slot==='baseline'){
  for(const g of Object.keys(sizes))if(!groups.has(g)){console.error('Missing cohort',g);process.exitCode=1}
 }
 for(const g of groups){
  const a=data.filter(x=>x.group===g),n=a.length,total=k=>sum(a.map(x=>+x[k])),pct=fn=>a.filter(fn).length/n;
  const interval=fn=>{const p=pct(fn),z=1.96,b=1+z*z/n,c=(p+z*z/(2*n))/b,d=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/b;return [p,c-d,c+d]};
  const expected=sizes[g];
  const valid=x=>Number.isInteger(x.i)&&x.i>=0&&x.i<expected&&x.seed===4904901+Math.floor(x.i/2)*113&&x.player===sides[x.i%2]&&!x.error&&x.loaded;
  if(expected&&(n!==expected||new Set(a.map(x=>x.i)).size!==n||!a.every(valid))){
   console.error('Incomplete or invalid cohort',g,n,a.filter(x=>!valid(x)).slice(0,10).map(x=>x.i));process.exitCode=1;
  }
  // Each seed contributes one paired mean. A boundary with no observed
  // variation cannot support a normal approximation, so report null.
  const bySeed=new Map();
  for(const row of a){
   if(!bySeed.has(row.seed))bySeed.set(row.seed,[]);
   bySeed.get(row.seed).push(row);
  }
  const paired95=fn=>{
   const pairs=[...bySeed.values()];
   if(pairs.length<2||pairs.some(p=>p.length!==2))return null;
   const v=pairs.map(p=>p.filter(fn).length/2),m=sum(v)/v.length;
   const se=Math.sqrt(sum(v.map(x=>(x-m)**2))/(v.length*(v.length-1)));
   return se?[m,Math.max(0,m-1.96*se),Math.min(1,m+1.96*se)]:null;
  };
  const complete=a.filter(x=>x.winner!=='open').map(x=>x.months).sort((a,b)=>a-b);
  const stateAtPeace={};
  for(const x of a.filter(r=>r.winner==='peace'&&r.peaceStart)){
   const [,capital,c,v,sender]=x.peaceStart;
   const key=[capital,sender,c+v>=2?'contest':'opening'].join('/');
   stateAtPeace[key]=(stateAtPeace[key]||0)+1;
  }
  const routes={},returnReasons={};
  for(const x of a)for(const [k,n] of Object.entries(x.returnReasons||{}))returnReasons[k]=(returnReasons[k]||0)+n;
  for(const x of a)for(const [key,count] of Object.entries(x.counters||{}))routes[key]=(routes[key]||0)+count;
  const breakdown=Object.fromEntries(sides.map(id=>{
   const subset=a.filter(x=>x.player===id);
   const drafts=a.filter(x=>x.recruits?.[id]?.length);
   return [id,{wins:subset.filter(x=>x.winner===id).length,n:subset.length,drafted:drafts.length,
    debtAfterFirst:drafts.filter(x=>x.factionDebt[id]>x.recruits[id][0][0]).length}];
  }));
  console.log('BALANCE',JSON.stringify({g,n,stateAtPeace,breakdown,returnReasons,marches:total('marches'),frequentReturns:Object.entries(routes).sort((x,y)=>y[1]-x[1]).slice(0,6),
   quietChoices:Math.max(...a.map(x=>x.quietChoices||0)),petitionsPerYear:12*total('petitions')/total('months'),checkpoints:sum(a.map(x=>x.checkpoints?.length||0)),byLevel:['hard','expert'].flatMap(level=>sides.map(player=>{
     const cohort=a.filter(row=>row.difficulty===level&&row.player===player);
     return {level,player,n:cohort.length,hunger:cohort.filter(r=>r.hunger).length,debt:cohort.filter(r=>r.bankrupt).length,peace:cohort.filter(r=>r.winner==='peace').length,caesar:cohort.filter(row=>row.winner==='caesar').length,senate:cohort.filter(row=>row.winner==='senate').length};
    })).filter(x=>x.n),fieldPeace:Object.fromEntries(sides.map(id=>[id,a.filter(x=>x.fieldPeace===id).length])),mandates:Object.fromEntries(sides.map(id=>[id,a.filter(x=>x.mandate===id).length])),seeds:bySeed.size,paired95:{caesar:paired95(x=>x.winner==='caesar'),senate:paired95(x=>x.winner==='senate'),early:paired95(x=>x.winner!=='open'&&x.months<=12),playerWin:paired95(x=>x.winner===x.player)},unique:new Set(a.map(x=>x.i)).size,errors:a.filter(x=>x.error).length,peace:a.filter(x=>x.winner==='peace').length,over240:interval(x=>x.months>240),decisionsPerYear:12*total('decisions')/total('months'),firstReturn:a.filter(x=>x.firstRecovery).reduce((n,x)=>n+x.firstRecovery-x.first,0)/a.filter(x=>x.firstRecovery).length,maxSimultaneousDestinations:total('routeOptions')/n,caesarDebt:pct(x=>x.factionDebt.caesar),senateDebt:pct(x=>x.factionDebt.senate),caesar:interval(x=>x.winner==='caesar'),senate:interval(x=>x.winner==='senate'),open:interval(x=>x.winner==='open'),early:interval(x=>x.winner!=='open'&&x.months<=12),medianAll:complete[Math.floor(n/2)]??'censored',meanComplete:sum(complete)/complete.length,first:total('first')/a.filter(x=>x.first).length,capital:total('capital')/n,loss:total('loss')/n,wipes:total('wipes')/total('units'),loaded:total('loaded'),bankruptcy:total('bankrupt')/n,hunger:total('hunger')/n,reversals:total('reversals')/total('marches'),maxQuiet:Math.max(...a.map(x=>x.idle)),activeMonthsPerYear:12*total('events')/total('months'),returned:total('recovered')/n,playerWin:interval(x=>x.winner===x.player)}));
 }
}else{
 let shortages=0,debts=0;
 for(let i=Number(slot)*Number(count);i<(+slot+1)*count;i++){
  const r=run(i);if(r.hunger)shortages++;if(r.bankrupt)debts++;appendFileSync(group+'-'+slot+'.ndjson',JSON.stringify(r)+'\n');console.log('TRIAL',i,r.months,r.winner,group,r.capital,r.mandate||(r.fieldPeace?'field-'+r.fieldPeace:'-'),r.votes?.caesar||0,r.votes?.senate||0,r.error||'');
 }
 if(process.env.CALIBRATION_INDEX!==undefined){
  console.log('FISCAL',count,shortages,debts);
  // Separate from the official samples. Replay the first 100 paired
  // retreats with the same fiscal policy and different recovery orders.
  const variant=Number(process.env.CALIBRATION_INDEX);
  Object.assign(balance,{levyTerm:4,taxBuffer:48,peaceReserve:true,passPlan:variant});
  for(let i=0;i<200;i++){
   const r=run(i,'reverse');
   appendFileSync('retreat-probe.ndjson',JSON.stringify(r)+'\n');
   console.log('RETREAT_PROBE',variant,i,r.player,r.winner,r.months);
  }
  balance.waveSize=3;
  for(let i=0;i<200;i+=2){
   const r=run(i,'reverse');
   appendFileSync('trio-probe.ndjson',JSON.stringify(r)+'\n');
   console.log('TRIO_PROBE',variant,i,r.player,r.winner,r.months);
  }
 }
}
