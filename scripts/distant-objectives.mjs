// Compare the first original objective per belligerent, including failed
// launches. An order, a battle lost on approach and a later war do not count.
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave,army,region} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js?v=world-main-merge-1';
import {reportedControl} from '../control-intelligence.js?v=world-main-merge-1';
import {militaryAccessStatus} from '../border-access.js?v=world-main-merge-1';
import {ROUTES} from '../data.js?v=world-main-merge-1';

const [opponent='han',first='1',count='9',difficulty='expert',mode='arrival']=process.argv.slice(2);
assert.ok(['arrival','hold'].includes(mode));
const pair=opponent==='parthia'?['han',opponent]:['senate',opponent];
assert.ok(['han','shanshan','qiemo','parthia','yutian','shache','puli'].includes(opponent));
assert.ok(['hard','expert'].includes(difficulty));
assert.ok([+first,+count].every(n=>Number.isSafeInteger(n)&&n>0)&&+first+(+count)<=2**32);

// In hold mode follow the original objective, including months in which
// the first army is gone. Reoccupation cannot restore a continuous hold.
function observe(s,c,m){
 const r=region(s,c.target);
 const h=c.hold??={captured:null,lost:null,administered:null,months:0,garrisonMonths:0};
 h.owner=r.owner;
 if(r.owner!==c.owner){
  if(h.captured!==null)h.lost??=m;
  return;
 }
 if(h.captured===null){
  if(!s.wars.some(w=>pair.every(x=>w.includes(x)))||army(s,c.id)?.owner!==c.owner||
     army(s,c.id)?.region!==c.target)return;
  h.captured=m;
  h.revision=r.controlRevision;
 }
 if(r.controlRevision!==h.revision)h.lost??=m;
 if(h.lost!==null)return;
 h.months++;
 if(r.administrativeStatus==='administered')h.administered??=m;
 const guards=s.armies.filter(a=>a.owner===c.owner&&a.region===c.target&&!a.move&&!a.siege&&a.men>0);
 h.men=guards.reduce((sum,a)=>sum+a.men,0);
 h.loyalty=r.loyalty;
 h.morale=h.men?Math.round(guards.reduce((sum,a)=>sum+a.men*a.morale,0)/h.men):null;
 if(guards.some(a=>a.men>=1000))h.garrisonMonths++;
}

function replay(seed){
 let s=configureStartingDifficulty(newGame('egypt',{eurasia:true,seed}),difficulty,false,{localSeed:seed});
 s.wars=[pair.slice()];
 const columns=new Map();
 let reloads=0,months=0;
 const deficits={};
 for(let m=1;m<=240;m++){
  const date=s.year*12+s.month;
  if(mode==='hold'&&(s.defeat||s.finalized))break;
  tick(s);
  assert.equal(s.year*12+s.month,date+1);
  months=m;
  if(m%12===0){
   const raw=JSON.parse(JSON.stringify(s));
   assert.ok(validPlayableCampaign(raw),'invalid save '+seed+' month '+m);
   s=upgradeSave(raw);
   reloads++;
  }
  for(const owner of pair){
   const f=s.factions[owner];
   assert.ok(Number.isFinite(f.treasury)&&Number.isFinite(f.food));
   if(f.treasury<0||f.food<0)deficits[owner]=(deficits[owner]||0)+1;
   if(!columns.has(owner)){
    const a=s.armies.find(b=>b.owner===owner&&b.expedition?.advance?.enemy===pair.find(x=>x!==owner));
    if(!a)continue;
    const p=a.expedition.advance;
    columns.set(owner,{owner,id:a.id,start:m,started:p.started,target:p.target,initial:a.men,route:[]});
   }
   const c=columns.get(owner);
   if(c.end)continue;
   const a=army(s,c.id),plan=a?.expedition?.advance;
   if(a&&a.region!==c.route.at(-1)){
    const previous=c.route.at(-1);
    if(previous)assert.ok(ROUTES.some(([x,y])=>x===previous&&y===a.region||x===a.region&&y===previous));
    if(previous&&a.region!==c.target)assert.ok(militaryAccessStatus(s,owner,a.region,region(s,a.region).owner).allowed);
    c.route.push(a.region);
   }
   const atWar=s.wars.some(w=>pair.every(x=>w.includes(x)));
   const continuing=plan?.started===c.started&&plan.target===c.target;
   const attacking=a?.move?.to===c.target&&a.expedition?.destination===c.target&&!a.expedition.returning;
   const end=!a||a.owner!==owner||a.men<=0?'lost':!atWar?'peace':
    a.region===c.target?'arrived':
    continuing||attacking?null:'stopped';
   if(end)Object.assign(c,{end,month:m,men:a?.men??0});
   else if(a.move?.elapsed===0){
    const to=a.move.to;
    assert.ok(!a.move.unauthorized);
    const report=reportedControl(s,owner,to);
    assert.ok(report&&militaryAccessStatus(s,owner,to,report.owner).allowed,to+' month '+m);
    // True control can differ from a report. The border may stop a column
    // on arrival. Do not count the issue of a march order as a crossing.
    if(!militaryAccessStatus(s,owner,to,region(s,to).owner).allowed)c.disputed=(c.disputed||0)+1;
   }
  }
  // Allow one year for either side to launch. Follow each observed
  // expedition until it ends, even when the other court never dispatches.
  const arrived=[...columns.values()].filter(c=>c.end==='arrived');
  if(mode==='hold')for(const c of arrived)observe(s,c,m);
  if(m>=12&&[...columns.values()].every(c=>c.end)&&!(mode==='hold'&&arrived.length))break;
 }
 for(const c of columns.values())if(c.hold){
  const h=c.hold;
  // A prematurely terminated run is not a successful 240-month defense.
  h.held=months===240&&h.captured!==null&&h.lost===null&&h.owner===c.owner;
  h.garrisoned=h.held&&h.garrisonMonths===h.months;
  if(h.lost!==null){h.men=null;h.morale=null;h.loyalty=null}
 }
 return {pair,difficulty,seed,months,reloads,deficits,columns:[...columns.values()]};
}
for(let n=0;n<+count;n++)console.log(JSON.stringify(replay(+first+n)));
