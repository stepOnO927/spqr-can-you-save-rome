import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {execFileSync} from 'node:child_process';
import {constructionCheck} from '../development.js';
import assert from 'node:assert/strict';

const fork=process.argv.includes('--fork'), baseline=process.argv.includes('--baseline');
const duration=Number(process.env.SPQR_MONTHS||120);
assert.ok(Number.isInteger(duration)&&duration>(fork?48:0));
const oldNavy=process.argv.includes('--old-navy');
const beforeWatch=process.argv.includes('--before-watch');
const beforeInvestment=process.argv.includes('--before-investment');
const beforeGuard=process.argv.includes('--before-guard');
if([baseline,oldNavy,beforeWatch,beforeInvestment,beforeGuard].filter(Boolean).length>1)throw Error('Choose one historical version');
if(baseline||oldNavy||beforeWatch||beforeInvestment||beforeGuard){
 if(baseline&&fork)throw Error('Choose either --baseline or --fork');
 mkdirSync('outputs',{recursive:true});
 // Keep old construction runs reproducible when naval policy changes.
 const sources=new Map();
 for(const file of baseline||beforeInvestment||beforeGuard?['engine.js','naval.js']:['naval.js']){
  const revision=beforeGuard?'079aa2a3':beforeInvestment?'abb04ced':baseline?'5138a8f2':beforeWatch?'65aedefa':'bab37d6d';
  const source=execFileSync('git',['show',revision+':'+file],{encoding:'utf8',maxBuffer:4*1024*1024});
  sources.set(new URL('../'+file,import.meta.url).href,source);
 }
 registerHooks({load(url,ctx,next){
  const source=sources.get(url.split('?')[0]);
  if(source)return {format:'module',source,shortCircuit:true};
  return next(url,ctx);
 }});
}
const {newGrandGame,tick,upgradeSave,nationalBudget}=await import('../engine.js');
for(const seed of (process.env.SPQR_SEEDS||'101,503,2027').split(',').map(Number)){
 const file='outputs/oldgap-'+seed+'-48.json';
 let s=fork?JSON.parse(readFileSync(file,'utf8')):newGrandGame('parthia');
 if(fork)assert.equal((s.year-s.startYear)*12+s.month-s.startMonth,48);else s.seed=seed;
 const rows=[];
 for(let month=fork?49:1;month<=duration;month++){
  tick(s);
  if(month%24===0)s=upgradeSave(structuredClone(s));
  if(baseline&&month===48)writeFileSync(file,JSON.stringify(s));
  for(const id of ['caesar','senate']){
   const d=s.development[id],b=nationalBudget(s,id),f=s.factions[id],sites=s.regions.filter(r=>r.owner===id);
   const checks=sites.map(r=>constructionCheck(s,id,r.id,'workshop'));
   const row={seed,id,month,men:s.armies.filter(a=>a.owner===id).reduce((total,a)=>total+a.men,0),enemies:s.wars.filter(w=>w.includes(id)).flat().filter(k=>k!==id),war:s.wars.some(w=>w.includes(id)),sites:sites.length,cash:f.treasury,net:b.projectedNet,tax:b.tax,army:b.armyUpkeep,navy:b.navyUpkeep,stability:f.stability,food:f.food,foodNet:b.foodNet,
    fleet:s.naval.fleets.filter(x=>x.owner===id&&Object.keys(x.ships).some(k=>k!=='merchant'&&x.ships[k])).map(x=>[x.id,x.port,x.zone,x.reserve,x.mobilizing,x.order?.kind,x.order?.targetPort,x.hull]),
    buildings:sites.reduce((n,r)=>n+r.buildings.length,0),workshops:b.workshopCount,
    timber:d.materials.timber,stone:d.materials.stone,metal:d.materials.metal,
    workshop:checks.some(c=>c.ok)?'ready':checks.find(c=>c.reason!=='terrain'&&c.reason!=='queue')?.reason||'no-site',
    research:d.research?.id,known:d.knownMaterial.length,projects:sites.filter(r=>r.construction).map(r=>r.construction.buildingId)};
   assert.ok(Number.isFinite(row.net)&&Number.isFinite(row.cash));
   rows.push(row);
  }
 }
 console.log(JSON.stringify(rows));
}
