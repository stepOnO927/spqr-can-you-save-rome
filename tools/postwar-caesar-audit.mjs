import {newGrandGame,tick,nationalBudget,upgradeSave} from '../engine.js';

const seed=Number(process.env.SPQR_POSTWAR_SEED||101);
const auditedOwner=process.env.SPQR_POSTWAR_OWNER||'caesar';
const duration=Number(process.env.SPQR_POSTWAR_MONTHS||180);
let state=newGrandGame('parthia');state.seed=seed;
for(let month=1;month<=duration;month++){
 tick(state);
 if((process.env.SPQR_POSTWAR_DETAIL&&month>=20&&month<=duration)||[12,24,36,60,90,120,150,180,240,300,360].includes(month)){
  const owner=auditedOwner,f=state.factions[owner],owned=state.regions.filter(r=>r.owner===owner),b=nationalBudget(state,owner);
  const armies=state.armies.filter(a=>a.owner===owner),ships=state.naval.fleets.filter(fleet=>fleet.owner===owner);
  const buildingCounts=Object.entries(owned.flatMap(r=>r.buildings||[]).reduce((counts,id)=>(counts[id]=(counts[id]||0)+1,counts),{}));
  const development=state.development[owner];
  console.log(JSON.stringify({seed,month,year:state.year,calendarMonth:state.month,civilWar:state.civilWarOutcome?.winner||null,wars:state.wars.filter(war=>war.includes(owner)),holdings:owned.length,treasury:f.treasury,stability:f.stability,food:f.food,tax:f.tax,meanLoyalty:Math.round(owned.reduce((sum,r)=>sum+(r.loyalty??70),0)/Math.max(1,owned.length)),armyMen:armies.reduce((sum,a)=>sum+a.men,0),armies:armies.map(a=>({men:a.men,region:a.region,garrison:!!a.aiGarrisonRegion})),fleets:ships.map(fleet=>({port:fleet.port,reserve:fleet.reserve,order:fleet.order?.kind,ships:fleet.ships})),buildingCounts,development:{research:development.research?.id||null,branch:development.research?.branch||null,materials:development.knownMaterial.length,ideas:development.knownIdeas.length,merchantLeads:development.merchantLeads?.map(lead=>lead.id)},budget:b}));
 }
 if(month%24===0)state=upgradeSave(structuredClone(state));
}
