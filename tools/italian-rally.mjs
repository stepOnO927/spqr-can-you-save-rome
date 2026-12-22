import {newGrandGame,tick,upgradeSave} from '../engine.js';
const seeds=(process.env.SPQR_SEEDS||'29,503,2027,211,101,8191').split(',').map(Number);
const turns=Number(process.env.SPQR_MONTHS||60);
for(const seed of seeds){
 let s=newGrandGame('parthia');s.seed=seed;
 let conclusion=null,war=0,firstLoss=null,firstRome=null,debts=0;
 const snapshots=[],rallies=[];
 for(let turn=1;turn<=turns;turn++){
  tick(s);
  if(turn%12===0)s=upgradeSave(JSON.parse(JSON.stringify(s)));
  if(!conclusion&&s.civilWarOutcome){
   const {kind,winner,basis}=s.civilWarOutcome;
   conclusion={turn,kind,winner,basis};
  }
  const owner=id=>s.regions.find(r=>r.id===id).owner;
  if(s.wars.some(w=>w.includes('caesar')&&w.includes('senate')))war++;
  if(owner('cisalpine')!=='caesar')firstLoss??=turn;
  if(owner('roma')==='caesar')firstRome??=turn;
  if(s.factions.caesar.treasury<0)debts++;
  for(const a of s.armies)if(a.aiRally&&a.aiRally.year===s.year&&a.aiRally.month===s.month)rallies.push([turn,a.owner,a.id,a.region,a.men]);
  if([6,12,24,60,turns].includes(turn)){
   const court=id=>({sites:s.regions.filter(r=>r.owner===id).length,men:s.armies.filter(a=>a.owner===id).reduce((n,a)=>n+a.men,0),cash:s.factions[id].treasury,food:s.factions[id].food});
   snapshots.push({turn,rome:owner('roma'),north:owner('cisalpine'),caesar:court('caesar'),senate:court('senate')});
  }
 }
 console.log(JSON.stringify({seed,war,conclusion,atWar:s.wars.some(w=>w.includes("senate")&&w.includes("caesar")),firstLoss,firstRome,debts,rallies,snapshots}));
}