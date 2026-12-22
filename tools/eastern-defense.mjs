import {registerHooks} from 'node:module';
import {execFileSync} from 'node:child_process';
const control=process.argv.includes('--before'),reserve=process.argv.includes('--reserve');
if(control||process.argv.includes('--prepare')){
 const sources=new Map(['engine.js','reconnaissance.js'].map(file=>[new URL('../'+file,import.meta.url).href,execFileSync('git',['show','0b2e2d1b:'+file],{encoding:'utf8'})]));
 registerHooks({load(url,ctx,next){
  const source=sources.get(url.split('?')[0]);
  return source?{format:'module',source,shortCircuit:true}:next(url,ctx);
 }});
}
const {newGrandGame,tick,upgradeSave,adjacent,holdPosition,moveArmy,nationalBudget,armySupply}=await import('../engine.js');
const {sendScouts,latestRecon,requestReinforcements}=await import('../reconnaissance.js');
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const owner='parthia',enemy='senate';
const war=s=>s.wars.some(w=>w.includes(owner)&&w.includes(enemy));
const land=(s,id,side)=>adjacent(id,s).filter(e=>!e.sea&&s.regions.find(r=>r.id===e.to)?.owner===side).map(e=>e.to);
const owns=(s,side)=>s.regions.filter(r=>r.owner===side);
const field=(s,side)=>s.armies.filter(a=>a.owner===side&&a.men>0);
mkdirSync('outputs',{recursive:true});
for(const seed of (process.env.SPQR_SEEDS||'503,101').split(',').map(Number)){
 const file='outputs/eastern-war-'+seed+'.json';
 if(process.argv.includes('--prepare')){
  let s=newGrandGame(owner);s.seed=seed;
  for(let month=1;month<=240;month++){
   tick(s);
   if(month%24===0)s=upgradeSave(structuredClone(s));
   if(!war(s))continue;
   writeFileSync(file,JSON.stringify({s,month}));
   console.log(seed,month,s.factions[owner].treasury,owns(s,owner).map(r=>[r.id,r.name[0],land(s,r.id,enemy)]),field(s,owner).map(a=>[a.id,a.region,a.men]));
   break;
  }
  assert.ok(war(s));
  continue;
 }

 for(const policy of (process.env.SPQR_POLICY?[process.env.SPQR_POLICY]:['idle','hold','scout'])){
  let {s,month}=JSON.parse(readFileSync(file,'utf8'));
  const start=month,rows=[],orders=[],battles=[];
  const front=owns(s,owner).find(r=>land(s,r.id,enemy).length);
  assert.ok(front);
  if(policy!=='idle'){
   const force=field(s,owner)[0];
   assert.ok(moveArmy(s,force.id,front.id).ok);
   orders.push([month,'march',front.id]);
  }
  for(;month<240;){
   if(policy!=='idle'&&war(s)){
    for(const a of field(s,owner)){
     if(a.move||a.reconPending||a.siege||a.region!==front.id)continue;
     if(a.stance!=='hold'&&holdPosition(s,a.id).ok)orders.push([month,'hold']);
     if(policy==='hold')continue;
     const borders=land(s,a.region,enemy),reports=borders.map(id=>latestRecon(s,owner,id));
     const cost=nationalBudget(s,owner),court=s.factions[owner];
     if(a.men<6000&&reports.some(r=>r&&r.age<=4&&(r.max>=a.men*.65||r.roadWarning?.to===a.region))&&court.food>=40&&court.treasury>=60&&court.food+12*(cost.foodNet-3)>=12&&requestReinforcements(s,a.id).ok){
      orders.push([month,'reinforce']);continue;
     }
     const target=borders.find((id,i)=>!reports[i]||reports[i].age>=6);
     if(target&&court.treasury>=32&&sendScouts(s,a.id,target).ok)orders.push([month,'scout',target]);
    }
   }
   tick(s);month++;
   if(month%24===0)s=upgradeSave(structuredClone(s));
   const home=owns(s,owner),troops=field(s,owner);
   for(const b of s.battles.filter(b=>b.year===s.year&&b.month===s.month&&[b.attacker.owner,b.defender.owner].includes(owner)))battles.push([month,b.region,b.attacker.owner,b.attackerWins,b.lossA,b.lossD]);
   rows.push({month,sites:home.length,war:war(s),cash:s.factions[owner].treasury,food:s.factions[owner].food,
    units:troops.map(a=>[a.region,a.men,armySupply(s,a),a.stance]),
    // Diagnostics only. Orders above read no opposing units.
    senate:field(s,enemy).map(a=>[a.id,a.region,a.men,a.move?.to,a.reconPending?.kind]),
    report:latestRecon(s,enemy,front.id)?.age,road:land(s,front.id,enemy).some(id=>latestRecon(s,owner,id)?.roadWarning?.to===front.id)});
   if(!home.length)break;
  }
  const last=rows.at(-1);
  writeFileSync('outputs/east-'+(control?'before-':reserve?'reserve-':'after-')+seed+'-'+policy+'.json',JSON.stringify({orders,battles,rows}));
  console.log({seed,policy,start,month,sites:last.sites,cash:last.cash,food:last.food,orders:orders.length,reinforced:orders.filter(o=>o[1]==='reinforce').length,battles:battles.length,war:rows.filter(r=>r.war).length});
 }
}
