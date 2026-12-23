import {campaignMonthsBetween} from './campaign-calendar.js';
import {replacementLevy} from './recruitment.js?v=20261224n';
import {REGIONS,INITIAL_ARMIES} from './data.js';
import {GRAND_GROUPS} from './grand-map-data.js?v=20261215j';

const roman=id=>id==='caesar'||id==='senate';
const rival=id=>id==='caesar'?'senate':'caesar';
const opening=(s,id)=>({territories:REGIONS.filter(r=>r.owner===id).reduce((n,r)=>n+(s.grandMap?(GRAND_GROUPS[r.id]?.length||1):1),0),troops:INITIAL_ARMIES.filter(a=>a.owner===id).reduce((n,a)=>n+a.men,0)});
const holdings=(s,id)=>s.regions.filter(r=>r.owner===id).length;
const troops=(s,id)=>s.armies.filter(a=>a.owner===id&&a.men>0).reduce((n,a)=>n+a.men,0);
// The named objective cell, not another cell in its broad theater, anchors a
// Roman claim to decisive control. Ostia is not Roma; Mutina alone does not
// control the campaign's Cisalpine objective.
const strategic=(s,id)=>s.regions.some(r=>r.id===(id==='caesar'?'roma':'cisalpine')&&r.owner===id);
const battleWon=(s,id)=>s.battles?.some(b=>(b.attackerWins?b.attacker?.owner:b.defender?.owner)===id&&[b.attacker?.owner,b.defender?.owner].includes(rival(id)));

// A paid column joins at the start of the next month, before another
// victory check. Its owner need not fund a second levy in the meantime.
function reinforcementDue(s,id){
 return s.armies.some(a=>{
  const order=a.reconPending;
  return a.owner===id&&a.men>0&&order?.kind==='reinforce'&&order.remaining===1&&
   s.regions.some(r=>r.id===order.regionId&&r.owner===id);
 });
}

export function militaryResult(s,id){
 if(!roman(id)||!s.factions[id])return null;
 const enemy=rival(id),base=opening(s,enemy),remaining=holdings(s,enemy),field=troops(s,enemy);
 const collapsed=remaining===0&&field<500;
 const fieldBroken=field<=Math.floor(base.troops*.25);
 const coreId=enemy==='caesar'?'xiii':'pompey';
 const coreBroken=!s.armies.some(a=>a.id===coreId&&a.owner===enemy&&a.men>=500);
 const territorialRout=remaining<=Math.floor(base.territories*.35);
 // Breaking the named field army is not a final military collapse if its
 // government can immediately pay, feed and man another ordinary levy.
 const levy=fieldBroken&&coreBroken&&!territorialRout?replacementLevy(s,enemy):null;
 const decisive=strategic(s,id)&&(id!=='senate'||s.regions.find(r=>r.id==='roma')?.owner==='senate')&&battleWon(s,id)&&fieldBroken&&(territorialRout||coreBroken&&!levy?.ok&&!reinforcementDue(s,enemy))&&troops(s,id)>=1000;
 if(!collapsed&&!decisive)return null;
 const f=s.factions[enemy];
 const replacement=enemy===s.player&&levy&&!collapsed?{cost:levy.cost,food:levy.food,manpower:levy.manpower,treasury:f.treasury,stock:f.food,available:f.manpower}:null;
 return {...(replacement?{replacement}:{}),kind:'military',winner:id,loser:enemy,year:s.year,month:s.month,enemyTerritories:remaining,enemyFieldStrength:field,basis:collapsed?'collapse':territorialRout?'territorial-rout':'field-collapse'};
}

// This is a proposal to end the Roman civil war, distinct from an ordinary peace.
// The acceptance test uses the responding faction's actual state; the UI never
// discloses these figures as intelligence.
export function settlementEligible(s,actor,target){
 if(!roman(actor)||target!==rival(actor)||!s.wars?.some(w=>w.includes(actor)&&w.includes(target))||!strategic(s,actor))return false;
 if(actor==='senate'&&s.regions.find(r=>r.id==='roma')?.owner!=='senate')return false;
 const base=opening(s,target),lost=base.territories-holdings(s,target);
 return lost>=Math.max(2,Math.ceil(base.territories*.12))&&troops(s,target)<=base.troops*.7&&troops(s,actor)>=troops(s,target)*1.4&&s.factions[actor].legitimacy>=35&&s.factions[actor].stability>=30;
}

export function settlementAge(s,stamp){
 // Existing saves use year * 12 + month. December of 1 BCE is stamp 0.
 if(!Number.isSafeInteger(stamp))return Infinity;
 const year=Math.floor((stamp-1)/12);
 return campaignMonthsBetween(year,stamp-year*12,s.year,s.month)??Infinity;
}

// These are public map and own-government facts only. A rival's actual army
// count is deliberately absent; the acceptance rule still checks it privately.
export function publicSettlementTerms(s,actor,target){
 if(!roman(actor)||target!==rival(actor)||!s.wars?.some(w=>w.includes(actor)&&w.includes(target)))return null;
 const initial=opening(s,target).territories,held=holdings(s,target),requiredLosses=Math.max(2,Math.ceil(initial*.12));
 const strategicReady=strategic(s,actor)&&(actor!=='senate'||s.regions.find(r=>r.id==='roma')?.owner==='senate');
 const last=s.lastSettlementOffer?.[[actor,target].sort().join(':')];
 return {strategicReady,initial,held,requiredLosses,legitimacy:s.factions[actor].legitimacy,stability:s.factions[actor].stability,treasury:s.factions[actor].treasury,waitMonths:Math.max(0,3-settlementAge(s,last))};
}

export function setCampaignOutcome(s,outcome){
 if(roman(outcome.winner)&&roman(outcome.loser)&&!roman(s.player)){
  if(s.civilWarOutcome)return false;
  s.civilWarOutcome=outcome;
  return true;
 }
 if(s.campaignOutcome)return false;
 delete s.pendingCivilSettlement;
 s.campaignOutcome=outcome;s.victory=outcome.winner===s.player;
 if(outcome.loser===s.player)s.terminalResult='defeat';
 return true;
}
