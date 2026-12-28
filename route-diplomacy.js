import {AGREEMENT_TYPES,checkAgreement} from './agreements.js?v=world-main-merge-1';
import {sendAgreementProposal,COURIER_COST} from './agreement-negotiations.js?v=world-main-merge-1';
import {reportedControl,quoteControlReport,requestControlReport} from './control-intelligence.js?v=world-main-merge-1';
import {planRoutes} from './route-planner.js';

// Quotes contain only the player's dated observations, their outstanding
// commitments and the public itinerary. A letter never moves an army.
export function routeDiplomacy(s,armyId,route){
 const actor=s.player,unit=s.armies.find(a=>a.id===armyId);
 if(!unit||unit.owner!==actor||unit.men<=0||unit.region!==route.nodes[0])return null;
 const courts=new Map(),stops=[];
 for(const leg of route.legs){
  const report=reportedControl(s,actor,leg.to),owner=report?.owner??null;
  if(owner===actor)continue;
  const stop={id:leg.to,owner,month:report?.month,year:report?.year,status:leg.status};
  stops.push(stop);
  if(!owner||!['requires_permission','expiring'].includes(leg.status))continue;
  if(!courts.has(owner))courts.set(owner,[]);
  courts.get(owner).push(leg.to);
 }
 return {actor,armyId,nodes:[...route.nodes],year:s.year,month:s.month,stops,
  requests:[...courts].map(([target,territories])=>({target,territories}))};
}

function current(s,quote){
 if(!quote||quote.actor!==s.player||s.year!==quote.year||s.month!==quote.month)return false;
 const routes=planRoutes(s,quote.armyId,quote.nodes.at(-1)).routes;
 const route=routes.find(r=>r.nodes.length===quote.nodes.length&&r.nodes.every((n,i)=>n===quote.nodes[i]));
 return !!route&&JSON.stringify(routeDiplomacy(s,quote.armyId,route))===JSON.stringify(quote);
}

export function passageTerms(s,quote,target,territories,compensation=0){
 const scope=quote.requests.find(r=>r.target===target)?.territories;
 if(!scope||!Array.isArray(territories)||!territories.length||new Set(territories).size!==territories.length||
    territories.some(id=>!scope.includes(id)))return {ok:false,reason:'scope'};
 if(!Number.isInteger(compensation)||compensation<0||compensation>20)return {ok:false,reason:'compensation'};
 const actor=s.player,access={permittedParty:actor,permittedTerritories:[...territories]};
 const fee=AGREEMENT_TYPES.military_access.cost+compensation;
 const terms={access,compensation,postage:COURIER_COST,fee,duration:AGREEMENT_TYPES.military_access.duration};
 const letters=s.world.agreementLetters||[];
 if(letters.some(l=>l.actor===actor&&l.target===target&&l.status==='pending'))return {...terms,ok:false,reason:'pending'};
 if(letters.some(l=>l.actor===actor&&l.target===target&&l.type==='military_access'&&l.status==='refused'&&
  l.abandonedUntil>s.year*12+s.month&&l.access?.permittedTerritories?.some(id=>territories.includes(id))))return {...terms,ok:false,reason:'abandoned'};
 const check=checkAgreement(s,actor,target,'military_access',{senderOnly:true,evaluateRecipient:false,access,compensation});
 if(!check.ok)return {...terms,ok:false,reason:check.reason};
 if(s.factions[actor].treasury<fee+COURIER_COST)return {...terms,ok:false,reason:'treasury'};
 return {...terms,ok:true};
}

export function requestRoutePassage(s,quote,target,territories,compensation=0){
 if(!current(s,quote))return {ok:false,reason:'changed'};
 const terms=passageTerms(s,quote,target,territories,compensation);
 if(!terms.ok)return terms;
 return sendAgreementProposal(s,s.player,target,'military_access',{access:terms.access,compensation});
}

export function routeScoutQuote(s,id,fieldArmyId){
 if(s.controlScouts?.some(x=>x.actor===s.player&&x.region===id&&x.status==='pending'))return {ok:false,reason:'scouting'};
 const q=quoteControlReport(s,id,s.player,{fieldArmyId});
 if(q.ok&&s.factions[s.player].treasury<q.cost)return {...q,ok:false,reason:'treasury'};
 return q;
}

export function investigateRouteStop(s,quote,id,expected){
 if(!current(s,quote)||!quote.stops.some(t=>t.id===id))return {ok:false,reason:'changed'};
 const fieldArmyId=expected?.fieldArmyId;
 if(fieldArmyId!==undefined&&(fieldArmyId!==quote.armyId||quote.nodes[1]!==id))return {ok:false,reason:'changed'};
 const q=routeScoutQuote(s,id,fieldArmyId);
 if(!q.ok)return q;
 if(q.cost!==expected?.cost||q.months!==expected?.months||JSON.stringify(q.route)!==JSON.stringify(expected.route))return {ok:false,reason:'changed'};
 return requestControlReport(s,id,s.player,{fieldArmyId});
}
