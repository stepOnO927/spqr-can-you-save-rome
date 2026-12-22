import {atWarWith,civilianRoute} from './civilian-route.js';
import {CHARACTER_CATALOG} from './characters.js';

// These are attested people. Their appointments, journeys and effects are
// campaign abstractions, not claims about where they served in 49 BCE.
export const FIGURE_ROLES={military:{name:['Military leadership','军事统帅'],candidates:['antony','labienus']},statesman:{name:['Statesmanship','政治家'],candidates:['lepidus','cato']},engineer:{name:['Engineering','工程专家'],candidates:['mamurra']},scholar:{name:['Scholarship','学者'],candidates:['varro']},religious:{name:['Civic religion','宗教公职'],candidates:['cicero']}};
// Historical testimony is kept separate from the simulated effects below.
export const FIGURE_EVIDENCE={
 antony:['https://www.livius.org/articles/battle/pharsalus-48-bce/','Caesar, Civil War 3.89','凯撒《内战记》3.89','In his account of Pharsalus in 48 BCE, Caesar gives Antony command of the left wing.','凯撒记载，公元前48年法萨卢斯会战中，安东尼指挥左翼。'],
 labienus:['https://classics.mit.edu/Caesar/gallic.7.7.html','Caesar, Gallic War 7.57','凯撒《高卢战记》7.57','Caesar describes Labienus marching on Lutetia with four legions during the Gallic campaigns.','据凯撒记载，高卢战争期间，拉比埃努斯率四个军团向卢泰提亚进军。'],
 lepidus:['https://lexundria.com/dio/41.36/cy','Cassius Dio 41.36.1','卡西乌斯·狄奥《罗马史》41.36.1','Dio, writing much later, says Lepidus acted as praetor in the appointment of Caesar as dictator.','后世史家狄奥记载，雷必达以裁判官身份参与了任命凯撒为独裁官的程序。'],
 cato:['https://adfonteslibrary.org/work-caesar-civil-war','Caesar, Civil War 1.32','凯撒《内战记》1.32','Caesar, a political opponent, portrays Cato using long speeches to delay a proposal.','政敌凯撒笔下的小加图曾用长篇发言拖延提案。'],
 mamurra:['https://en.wikisource.org/wiki/Natural_History_(Rackham,_Jones,_%26_Eichholz)/Book_36','Pliny, Natural History 36.48','老普林尼《博物志》36.48','Pliny reports that Mamurra served as Caesar’s prefect of engineers in Gaul. His title alone tells us little about individual projects.','老普林尼称马穆拉在高卢担任凯撒的工兵长。仅凭职衔很难判定他亲自主持过哪些工程。'],
 varro:['https://en.wikisource.org/wiki/Roman_Farm_Management/Varro/Book_1','Varro, On Agriculture 1.17 and 1.57','瓦罗《论农业》1.17、1.57','Varro’s later agricultural treatise discusses seasonal hiring and ventilated granaries. Applying this expertise in 49 BCE is a game assumption.','瓦罗后来的农学著作讨论了季节雇工和粮仓通风。将这些专长用于公元前49年的战役属于游戏推定。'],
 cicero:['https://en.wikisource.org/wiki/On_Divination/Book_1','Cicero, On Divination 1.28','西塞罗《论占卜》1.28','In Cicero’s dialogue, Quintus addresses Marcus as a member of the college of augurs. This is evidence for Roman civic religion.','在西塞罗的对话录中，昆图斯以占卜官团成员的身份称呼马库斯。这反映的是罗马的公共宗教职务。']
};
// Varro's later surviving works discuss estate labor, grain handling and Latin
// learning. These subjects model his expertise, not inventions he completed in 49 BCE.
export const VARRO_RESEARCH_EXPERTISE={
 material:new Set(['grain-storage','grain-processing']),
 idea:new Set(['estate-organization','seasonal-labor-contracts','rhetorical-education'])
};
export function initializeFigures(state){
 state.greatFigures||={assignments:{},journeys:[],invitations:[]};
 const records=state.greatFigures;
 records.assignments||={};records.journeys||=[];records.invitations||=[];
 for(const owner of Object.keys(state.factions)){
  records.assignments[owner]||={};
  if(state.world?.characters)for(const [role,id] of Object.entries(records.assignments[owner])){
   const person=state.world.characters[id];
   if(roleFor(id)!==role||!person||person.alive===false||person.faction!==owner)delete records.assignments[owner][role];
  }
 }
 return records;
}
const roleFor=id=>Object.keys(FIGURE_ROLES).find(role=>FIGURE_ROLES[role].candidates.includes(id));
function occupied(state,id){return state.naval?.fleets?.some(f=>f.commanderId===id||f.pendingCommanderId===id)||state.naval?.jobs?.some(j=>j.characterId===id)||Object.values(state.world.appointments||{}).includes(id)||Object.values(state.world.leadership||{}).some(list=>list.includes(id))||state.armies.some(a=>a.characterId===id)||Object.values(state.world.offices||{}).some(office=>Object.values(office).includes(id))||Object.values(state.world.localGovernors||{}).some(post=>post.person===id)}
function destinationFor(state,owner){return state.regions.find(r=>r.id===(owner==='senate'?'roma':'cisalpine')&&r.owner===owner)||state.regions.find(r=>r.owner===owner&&r.terrain==='urban')||state.regions.find(r=>r.owner===owner)}
const travelMonths=route=>Math.max(2,Math.min(6,Math.ceil((route.length-1)/4)));
function startJourney(state,owner,id,role,destination,route){
 const person=state.world.characters[id],origin=state.regions.find(r=>r.id===person.location),distance=origin?Math.hypot(origin.x-destination.x,origin.y-destination.y):200,foreign=person.faction!==owner;
 const months=Math.max(travelMonths(route),Math.min(6,Math.ceil(distance/160)+(foreign?1:0)));
 person.specialistJourney={owner,destination:destination.id,remaining:months};
 initializeFigures(state).journeys.push({id,owner,role,source:person.faction,route,currentRegion:person.location,total:months,destination:destination.id,remaining:months});
 return months;
}
export function figureStatus(state,owner,id){
 const entry=CHARACTER_CATALOG[id],person=state.world?.characters?.[id],role=roleFor(id);if(!entry||!person||!role)return {ok:false,reason:'unknown'};
 const records=initializeFigures(state);
 if(records.assignments[owner][role]&&records.assignments[owner][role]!==id)return {ok:false,reason:'assigned',postFilled:true};
 if(records.assignments[owner][role]||records.journeys.some(j=>j.id===id)||records.invitations.some(i=>i.id===id)||Object.values(records.assignments).some(a=>Object.values(a).includes(id)))return {ok:false,reason:'assigned'};
 if([...records.journeys,...records.invitations].some(x=>x.owner===owner&&x.role===role))return {ok:false,reason:'reserved'};
 if(!person.alive||person.missing||person.travel||person.specialistJourney||person.health==='dying'||person.loyalty<55)return {ok:false,reason:'unavailable'};
 if(occupied(state,id))return {ok:false,reason:'in-office'};
 const foreign=person.faction!==owner;
 if(foreign){const pair=[owner,person.faction].sort().join(':');if(state.wars.some(w=>w.includes(owner)&&w.includes(person.faction))||(state.relations[pair]||0)<30)return {ok:false,reason:'diplomacy'}}
 if(state.factions[owner]?.treasury<(foreign?35:20))return {ok:false,reason:'treasury'};
 const destination=destinationFor(state,owner);
 if(!destination)return {ok:false,reason:'territory'};
 const route=civilianRoute(state,person.location,destination.id,person.faction);
 if(!route)return {ok:false,reason:'access'};
 return {ok:true,role,foreign,cost:foreign?35:20,route};
}
export function releaseFigure(state,owner,id){
 const role=roleFor(id);
 if(!role||!state.factions[owner]||initializeFigures(state).assignments[owner]?.[role]!==id)return {ok:false,reason:'unassigned'};
 // Only the specialist appointment ends. In-flight projects retain the
 // price and schedule agreed on when work began.
 delete state.greatFigures.assignments[owner][role];
 return {ok:true,role};
}
export function recruitFigure(state,owner,id){
 const status=figureStatus(state,owner,id);if(!status.ok)return status;
 const destination=destinationFor(state,owner);if(!destination)return {ok:false,reason:'territory'};
 if(status.foreign){
  state.factions[owner].treasury-=5;
  initializeFigures(state).invitations.push({id,owner,source:state.world.characters[id].faction,role:status.role,destination:destination.id,remaining:1,sentYear:state.year,sentMonth:state.month});
  return {ok:true,pending:true,months:1,cost:5,remainingCost:30};
 }
 state.factions[owner].treasury-=status.cost;
 return {ok:true,months:startJourney(state,owner,id,status.role,destination,status.route),cost:status.cost};
}
function invitationConsent(state,invite){
 const person=state.world.characters[invite.id],destination=state.regions.find(r=>r.id===invite.destination),relation=state.relations[[invite.owner,invite.source].sort().join(':')]||0;
 if(!person?.alive||person.missing||person.travel||person.specialistJourney||person.faction!==invite.source||person.health==='dying'||person.loyalty<55||occupied(state,invite.id)||destination?.owner!==invite.owner||state.wars.some(w=>w.includes(invite.owner)&&w.includes(invite.source))||relation<30||state.factions[invite.owner]?.treasury<30)return false;
 // Private willingness is deliberately uncertain to the inviting ruler.
 const chance=Math.max(.1,Math.min(.85,.45+(relation-30)/100-(person.loyalty-60)/150));
 state.seed=(Math.imul(state.seed??1,1664525)+1013904223)>>>0;
 return state.seed/4294967296<chance;
}
export function advanceFigures(state,log=()=>{}){
 const records=initializeFigures(state);
 for(const journey of [...records.journeys]){
  const person=state.world.characters[journey.id];
  const {owner,role,id,destination}=journey,source=journey.source??person?.faction;
  const cancel=(en,zh)=>{
   records.journeys.splice(records.journeys.indexOf(journey),1);
   if(person)delete person.specialistJourney;
   const name=CHARACTER_CATALOG[id]?.name||[id,id];
   if(owner===state.player)log(name[0]+' could not complete the appointment. '+en,name[1]+'未能到任。'+zh);
  };
  if(!person?.alive||person.missing||person.faction!==source||person.travel||occupied(state,id)||records.assignments[owner]?.[role]||!state.regions.some(r=>r.id===destination&&r.owner===owner)){
   cancel('The candidate or post became unavailable.','人选或职位已不可用。');continue;
  }
  if(atWarWith(state,owner,source)){
   cancel('War interrupted the journey.','双方开战，行程中断。');continue;
  }
  // Older saves tracked only the countdown. Reconstruct the remaining route
  // from the recorded location without charging again or restarting the timer.
  const current=journey.currentRegion??person.location;
  const index=journey.route?.indexOf(current)??-1;
  if(index<0||journey.route.at(-1)!==destination||journey.route.slice(index+1).some(site=>{
   const ruler=state.regions.find(r=>r.id===site)?.owner;
   return !ruler||ruler==='rebels'||atWarWith(state,source,ruler);
  })){
   const route=civilianRoute(state,current,destination,source);
   if(!route){cancel('No civilian route remains.','民间通行路线已中断。');continue}
   if(journey.route){
    journey.remaining=Math.max(journey.remaining,travelMonths(route));
    if(owner===state.player)log('A specialist changed course after a transit route closed.','通行路线受阻，受聘专家已改道。');
   }
   Object.assign(journey,{route,source,total:journey.remaining});
  }
  journey.remaining--;
  const step=Math.floor((journey.total-journey.remaining)*(journey.route.length-1)/journey.total);
  journey.currentRegion=person.location=journey.route[step];
  person.specialistJourney={owner,destination,remaining:journey.remaining};
  if(journey.remaining>0)continue;
  records.assignments[journey.owner][journey.role]=journey.id;person.faction=journey.owner;person.location=journey.destination;delete person.specialistJourney;records.journeys.splice(records.journeys.indexOf(journey),1);
 }
 for(const invite of [...records.invitations]){
  if(--invite.remaining>0)continue;
  records.invitations.splice(records.invitations.indexOf(invite),1);
  const person=state.world.characters[invite.id],name=CHARACTER_CATALOG[invite.id]?.name||[invite.id,invite.id];
  const route=person&&civilianRoute(state,person.location,invite.destination,invite.source);
  if(!route||records.assignments[invite.owner]?.[invite.role]||records.journeys.some(j=>j.owner===invite.owner&&j.role===invite.role)||!invitationConsent(state,invite)){
   if(invite.owner===state.player)log(`The invitation to ${name[0]} was declined or could not proceed. The 5-treasury courier fee was spent.`,`致${name[1]}的邀请遭拒或已无法成行。已支出5国库信使费用。`);
   continue;
  }
  state.factions[invite.owner].treasury-=30;
  const months=startJourney(state,invite.owner,invite.id,invite.role,state.regions.find(r=>r.id===invite.destination),route);
  if(invite.owner===state.player)log(`${name[0]} accepted the assignment and began a ${months}-month journey. The remaining 30 treasury was paid.`,`${name[1]}接受任命，开始${months}个月的行程。已支付余下30国库。`);
 }
}
export function figureActive(state,owner,role){const id=initializeFigures(state).assignments[owner]?.[role],person=state.world?.characters?.[id];return !!(id&&person?.alive&&!person.missing&&!person.travel&&!person.specialistJourney&&!occupied(state,id)&&person.faction===owner&&state.regions.some(r=>r.id===person.location&&r.owner===owner))}
export function scholarExpertise(state,owner,branch,id){
 if(!figureActive(state,owner,'scholar'))return false;
 const scholar=state.greatFigures.assignments[owner].scholar;
 return scholar==='varro'&&!!VARRO_RESEARCH_EXPERTISE[branch]?.has(id);
}
