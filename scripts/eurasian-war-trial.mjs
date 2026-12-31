// Repeat the fixed 36 direct-war trials from the 69e8ea4d9 review.
// Run from the project root with Node 24. One zero-based case per invocation.
// 0 territory grants, troop orders, intelligence or combat outcomes injected.
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const base=pathToFileURL(process.cwd()+'/').href;
// world seed, Senate treasury supplement, warm-up, second Han opponent, months
const params=[[230,450,0,"",166],
 [230,0,0,"",166],
 [13,0,0,"",166],
 [137,0,0,"",166],
 [230,0,60,"",205],
 [13,0,60,"",205],
 [137,0,60,"",205],
 [230,0,84,"",205],
 [13,0,84,"",205],
 [137,0,84,"",205],
 [13,450,0,"",185],
 [137,450,0,"",185],
 [9,450,0,"",185],
 [126,450,0,"",185],
 [51,450,0,"",185],
 [230,0,36,"",200],
 [13,0,36,"",200],
 [137,0,36,"",200],
 [230,450,0,"shanshan",200],
 [13,450,0,"shanshan",200],
 [137,450,0,"shanshan",200],
 [230,0,0,"shanshan",200],
 [13,0,0,"shanshan",200],
 [137,0,0,"shanshan",200],
 [230,450,0,"yutian",200],
 [13,450,0,"yutian",200],
 [137,450,0,"yutian",200],
 [230,0,0,"yutian",200],
 [13,0,0,"yutian",200],
 [137,0,0,"yutian",200],
 [230,450,0,"qiemo",200],
 [13,450,0,"qiemo",200],
 [137,450,0,"qiemo",200],
 [230,0,0,"qiemo",200],
 [13,0,0,"qiemo",200],
 [137,0,0,"qiemo",200]];

const num=Number(process.argv[2]);assert.ok(Number.isInteger(num)&&params[num]);
const {newGame,tick,upgradeSave}=await import(base+'engine.js?v=world-main-merge-1');
const {configureStartingDifficulty}=await import(base+'difficulty.js?v=world-main-merge-1');
const {validPlayableCampaign}=await import(base+'local-campaign-save.js');
const {planRoutes}=await import(base+'route-planner.js');
const {knownRelation}=await import(base+'treaty-observation.js?v=treaty-observation-1');
const {reportedControl}=await import(base+'control-intelligence.js?v=world-main-merge-1');
const {militaryAccessStatus}=await import(base+'border-access.js?v=world-main-merge-1');
const {ROUTES}=await import(base+'data.js?v=world-main-merge-1');
const [seed,extra,start,adversary,limit]=params[num];
let s=configureStartingDifficulty(newGame('egypt',{eurasia:true,seed}),'expert',false,{localSeed:seed});
s.wars=adversary?[['han',adversary]]:[];s.factions.senate.treasury+=extra;
for(let i=0;i<start;i++)tick(s);
if(!s.wars.some(w=>w.includes('senate')&&w.includes('han')))s.wars.push(['senate','han']);
const units={},hits=[],clashes=[],alerts=[];
let month=0;
const control=[];
for(let t=1;t<=limit;t++){
 let before=s.year*12+s.month;tick(s);month=t;
 if(s.defeat)break;
 assert.equal(s.year*12+s.month,before+1);
 control.push(['syria','hanHexi'].map(id=>{const r=s.regions.find(y=>y.id===id);return [r.owner,r.legalSovereign,r.administrativeStatus]}));
 for(const a of s.armies){
 const p=a.expedition?.advance,o=a.owner,f=s.factions[o];
 if(!['senate','han'].includes(o))continue;
 if(p&&!units[a.id])units[a.id]={o,goal:p.target,rows:[]};
 const u=units[a.id];if(!u)continue;
 const old=u.rows.at(-1);
 if(old&&old.at!==a.region)assert.ok(ROUTES.some(([x,y])=>x===old.at&&y===a.region||x===a.region&&y===old.at));
 if(a.region===u.goal&&old?.at!==u.goal)hits.push([t,a.id,a.region,a.men]);
 const l=p&&!a.move&&planRoutes(s,a.id,p.target).recommended?.legs[0];
 const last=l&&s.world.agreementLetters?.findLast(x=>x.actor===o&&x.target===l.reportedOwner&&x.type==='military_access');
 const rep=l&&reportedControl(s,o,l.to);
 let permit;
 if(a.move&&a.move.to!==old?.to){const host=s.regions.find(r=>r.id===a.move.to).owner;let acc=militaryAccessStatus(s,o,a.move.to,host);permit=[host,acc.basis,acc.allowed];if(!acc.allowed)alerts.push([t,a.id,a.move.to])}
 u.rows.push({t,at:a.region,to:a.move?.to,permit,g:p?.target,staff:p?.staffed,m:a.men,r:a.morale,c:f.treasury,food:f.food,b:a.fieldRations,stock:a.provisions,s:a.expeditionSupply?.strainMonths,status:a.expedition?.status,reason:a.expedition?.reason,
 ...(l&&{leg:l.to,gate:l.status,rel:l.reportedOwner?knownRelation(s,o,l.reportedOwner):null,age:before+1-(rep?.year*12+rep?.month),scout:s.controlScouts?.find(x=>x.region===l.to&&x.actor===o)?.status,last:last?.status})});
 }
 for(const b of s.battles||[])if(!clashes.some(x=>x[0]===b.id)&&units[b.attacker.id])clashes.push([b.id,t,b.region,b.attacker.id,b.attackerWins]);
 if(t%12===0){const raw=JSON.parse(JSON.stringify(s));assert.ok(validPlayableCampaign(raw));s=upgradeSave(raw)}
}
console.log(JSON.stringify({num,seed,extra,start,adversary,limit,month,units,hits,clashes,alerts,control}));
