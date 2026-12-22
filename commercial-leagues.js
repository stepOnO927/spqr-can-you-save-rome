import {ROUTES} from './data.js?v=world-main-merge-1';
import {organizationReplyChance} from './organization-social-influence.js';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {reportedDiplomacy} from './diplomatic-knowledge.js?v=world-main-merge-1';
import {knownAgreement,knownTreatyDocuments} from './treaty-observation.js?v=treaty-observation-1';
import {normalizeCoalitionName} from './coalitions.js?v=world-main-merge-1';
import {nonMilitaryAccessStatus,commercialLeagueTradeAccess} from './border-access.js?v=world-main-merge-1';
import {localDiscoveryLevel,LOCAL_DISCOVERY_LEVELS} from './local-discovery.js?v=world-main-merge-1';
import {marketPrice} from './market-goods.js?v=world-main-merge-1';
import {COMMERCIAL_CARGO_GOODS,COMMERCIAL_IMPORT_FOCI} from './commercial-league-goods.js';
import {localCityMarket,advanceLocalCityMarket} from './local-city-markets.js';
import {appointActingCoordinator,repairLeagueCoordinator} from './league-leadership.js';
export {commercialLeagueTradeAccess};
export {COMMERCIAL_IMPORT_FOCI};

const now=s=>s.year*12+s.month;
const relation=(s,a,b)=>s.relations[[a,b].sort().join(':')]??0;
const atWar=(s,a,b)=>a!==b&&s.wars.some(w=>w.includes(a)&&w.includes(b));
const strategicTrade=s=>['hard','expert'].includes(s.difficulty);
export const commercialImportFocus=(league,member)=>COMMERCIAL_IMPORT_FOCI.includes(league?.importFocus?.[member])?league.importFocus[member]:'auto';
export function setCommercialImportFocus(s,id,member,focus){
 const league=s.world?.commercialLeagues?.find(c=>c.id===id&&c.status==='active'&&c.parties.includes(member));
 if(!league)return {ok:false,reason:'membership'};
 if(!COMMERCIAL_IMPORT_FOCI.includes(focus))return {ok:false,reason:'focus'};
 if(!['auto','food'].includes(focus)&&!s.regions.some(region=>region.owner===member)&&!localCityMarket(s,member))return {ok:false,reason:'market'};
 if(!league.importFocus||typeof league.importFocus!=='object'||Array.isArray(league.importFocus))league.importFocus={};
 league.importFocus[member]=focus;
 return {ok:true,focus};
}
const cityMember=(s,id)=>s.localCampaign?.id===id?s.regions.flatMap(region=>region.localEntities||[]).find(site=>site.id===id&&site.type==='city_state'):null;
const memberMarket=(s,id,theater)=>{
 const city=cityMember(s,id);
 if(city?.controller===id&&city.theater===theater)return localCityMarket(s,id);
 return s.regions.find(region=>region.id===theater)?.owner===id?s.markets?.regions?.[theater]:null;
};
const marketTheaters=(s,id)=>memberTheaters(s,id).filter(theater=>!!memberMarket(s,id,theater));
const alive=(s,id)=>id!=='rebels'&&!!s.factions[id]&&(s.regions.some(r=>r.owner===id)||cityMember(s,id)?.controller===id);
const memberTheaters=(s,id)=>{
 const places=s.regions.filter(region=>region.owner===id).map(region=>region.id),city=cityMember(s,id);
 if(city?.controller===id&&!city.siege&&!places.includes(city.theater))places.push(city.theater);
 return places;
};
const memberAt=(s,id,theater)=>memberTheaters(s,id).includes(theater);
export function adjustCommercialMemberResource(s,id,kind,amount){
 const faction=s.factions[id];if(!faction||!['food','treasury'].includes(kind))return false;
 faction[kind]+=amount;
 const city=cityMember(s,id);if(city)city[kind]=faction[kind];
 return true;
}
const routeGraph=new Map();
for(const [from,to,kind] of ROUTES)for(const [a,b] of [[from,to],[to,from]]){
 if(!routeGraph.has(a))routeGraph.set(a,[]);
 routeGraph.get(a).push({to:b,sea:kind==='sea'});
}
function cargoLegMonths(s,route,index,elapsed=0){
 const edge=(routeGraph.get(route[index])||[]).find(link=>link.to===route[index+1]);
 const landing=s.regions.find(region=>region.id===route[index+1]);
 if(!edge||!landing)return 0;
 const month=(s.month-1+elapsed)%12+1;
 return (edge.sea?3:['desert','hills'].includes(landing.terrain)?2:1)+([12,1,2].includes(month)&&(edge.sea||landing.terrain==='hills')?1:0);
}
function cargoRemainingMonths(s,route,index){
 let months=0;
 for(let leg=index;leg<route.length-1;leg++)months+=cargoLegMonths(s,route,leg,months);
 return months;
}

function leaguePassage(s,c,from,to,region){
 const owner=region?.owner;
 if(!owner||atWar(s,from,owner)||atWar(s,to,owner))return false;
 if(owner===from||owner===to||c.status==='active'&&c.parties.includes(owner))return true;
 return nonMilitaryAccessStatus(s,from,region.id,owner,'commercial').allowed&&nonMilitaryAccessStatus(s,to,region.id,owner,'commercial').allowed;
}

// A league charter gives commercial access among its members. Other courts
// must actually permit both the seller and buyer to move goods through them.
function leagueCargoRoute(s,c,from,to,{origin=null,destination=null}={}){
 const regions=new Map(s.regions.map(region=>[region.id,region]));
 const destinations=new Set(destination?[destination]:memberTheaters(s,to));
 const queue=(origin?[origin]:memberTheaters(s,from)).map(id=>({id,months:0,seaLegs:0,path:[id]}));
 const best=new Map();
 while(queue.length){
  queue.sort((a,b)=>a.months-b.months||a.path.join('|').localeCompare(b.path.join('|')));
  const current=queue.shift();
  const key=`${current.id}:${(s.month-1+current.months)%12}`;
  if(best.has(key)&&best.get(key)<=current.months)continue;
  best.set(key,current.months);
  if(destinations.has(current.id)&&current.path.length>1)return current;
  for(const edge of routeGraph.get(current.id)||[]){
   const next=regions.get(edge.to);
   if(!leaguePassage(s,c,from,to,next)||current.path.includes(edge.to))continue;
   const months=cargoLegMonths(s,[current.id,edge.to],0,current.months);
   queue.push({id:edge.to,months:current.months+months,seaLegs:current.seaLegs+Number(edge.sea),path:[...current.path,edge.to]});
  }
 }
 return null;
}

function leagueCargoRouteOpen(s,c,shipment){
 if(!Array.isArray(shipment.route)||shipment.route.length<2)return false;
 const regions=new Map(s.regions.map(region=>[region.id,region]));
 if(!memberAt(s,shipment.from,shipment.route[0])||!memberAt(s,shipment.to,shipment.route.at(-1)))return false;
 return shipment.route.every((id,i)=>leaguePassage(s,c,shipment.from,shipment.to,regions.get(id))&&(!i||(routeGraph.get(shipment.route[i-1])||[]).some(edge=>edge.to===id)));
}

function leagueCargoLegOpen(s,c,shipment){
 const route=shipment.route,index=shipment.leg,regions=new Map(s.regions.map(region=>[region.id,region]));
 const from=regions.get(route[index]),to=regions.get(route[index+1]);
 if(index===0&&!memberAt(s,shipment.from,from?.id)||index===route.length-2&&!memberAt(s,shipment.to,to?.id))return false;
 return !!from&&!!to&&leaguePassage(s,c,shipment.from,shipment.to,from)&&leaguePassage(s,c,shipment.from,shipment.to,to)&&(routeGraph.get(from.id)||[]).some(edge=>edge.to===to.id);
}

function advanceLeagueCargo(s,c){
 for(const shipment of c.transfers||[]){
  if(!shipment||shipment.status!=='transit'||shipment.lastAdvancedAt===now(s))continue;
  shipment.lastAdvancedAt=now(s);
  if(!s.factions[shipment.from]||!s.factions[shipment.to]){shipment.status='lost';shipment.ended={year:s.year,month:s.month};continue}
  if(!(Number.isInteger(shipment.leg)?leagueCargoLegOpen(s,c,shipment):leagueCargoRouteOpen(s,c,shipment))){
   shipment.blockedMonths=(shipment.blockedMonths||0)+1;
   if(shipment.blockedMonths>=3){
    if(s.factions[shipment.to])adjustCommercialMemberResource(s,shipment.to,'treasury',shipment.price);
    shipment.status='lost';shipment.ended={year:s.year,month:s.month};
    if(c.status==='active')c.cohesion=Math.max(0,c.cohesion-2);
   }
   continue;
  }
  shipment.blockedMonths=0;shipment.remaining--;
  if(Number.isInteger(shipment.leg)){
   shipment.legRemaining--;
   if(shipment.legRemaining===0){
    shipment.leg++;
    if(shipment.leg<shipment.route.length-1){
     shipment.legRemaining=cargoLegMonths(s,shipment.route,shipment.leg);
     shipment.remaining=cargoRemainingMonths(s,shipment.route,shipment.leg);
    }
   }
  }
  if(shipment.remaining>0)continue;
  if(shipment.commodity){
   const destinationMarket=memberMarket(s,shipment.to,shipment.destination),destination=destinationMarket?.goods?.[shipment.commodity];
   if(!destination){shipment.status='lost';shipment.ended={year:s.year,month:s.month};adjustCommercialMemberResource(s,shipment.to,'treasury',shipment.price);continue}
   destination.stock+=shipment.quantity;
   destination.price=marketPrice(destinationMarket,shipment.commodity);
  }else adjustCommercialMemberResource(s,shipment.to,'food',shipment.food);
  adjustCommercialMemberResource(s,shipment.from,'treasury',shipment.price);
  shipment.status='delivered';shipment.delivered={year:s.year,month:s.month};
  if(c.status==='active')c.cohesion=Math.min(100,c.cohesion+1);
 }
}

export function initializeCommercialLeagues(s){
 s.world||={};s.world.commercialLeagues||=[];s.world.commercialLeagueOffers||=[];
 s.world.nextCommercialLeagueId||=1;s.world.nextCommercialLeagueOfferId||=1;
 for(const c of s.world.commercialLeagues){
  repairLeagueCoordinator(s,c);
  c.admissions||=[];c.departures||=[];c.motions||=[];c.disagreements||=[];if(!Array.isArray(c.transfers))c.transfers=[];
  c.financialCommitments||=Object.fromEntries(c.parties.map(id=>[id,3]));
  c.duesArrears||=Object.fromEntries(c.parties.map(id=>[id,0]));
  if(c.charter?.admission==='founders_unanimous')c.charter.admission='unanimous_member_vote_and_invitee_consent';
  if(c.charter){
   if(c.charter.purpose==='mutual_food_trade')c.charter.purpose='mutual_food_and_goods_trade';
   if(c.charter.trade==='quarterly_surplus_transfer')c.charter.trade='mutual_market_access_and_quarterly_surplus_transfer';
   c.charter.expulsion||='two_thirds_member_vote';c.charter.leadership||='member_majority';c.charter.dissolution||='two_thirds_member_vote_or_term';
   c.charter.quarterlyDues??=0;
  }
 }
 return s;
}

export function commercialContact(s,actor,target){
 if(!alive(s,actor)||!alive(s,target)||actor===target)return false;
 if(reportedDiplomacy(s,actor).some(d=>d.status==='active'&&d.parties.includes(actor)&&d.parties.includes(target)))return true;
 const local=cityMember(s,actor);
 if(local){
  const adjacent=new Set([local.theater]);
  for(const [a,b] of ROUTES){if(a===local.theater)adjacent.add(b);if(b===local.theater)adjacent.add(a)}
  return [...adjacent].some(id=>reportedControl(s,actor,id)?.owner===target);
 }
 const peerCity=cityMember(s,target);
 if(peerCity)return localDiscoveryLevel(s,actor,target)>=LOCAL_DISCOVERY_LEVELS.identified&&s.regions.some(r=>r.owner===actor&&(r.id===peerCity.theater||ROUTES.some(([a,b])=>a===r.id&&b===peerCity.theater||b===r.id&&a===peerCity.theater)));
 return s.regions.filter(r=>r.owner===actor).some(r=>ROUTES.some(([a,b])=>{
  const next=a===r.id?b:b===r.id?a:null;
  return next&&reportedControl(s,actor,next)?.owner===target;
 }));
}

export function proposeCommercialLeague(s,leader,members,{name=null,autoplayPlayer=false}={}){
 initializeCommercialLeagues(s);
 const parties=[leader,...members];
 if(parties.length!==3||new Set(parties).size!==3||parties.some(id=>!alive(s,id))||members.some(id=>!commercialContact(s,leader,id)))return {ok:false,reason:'contact'};
 if(parties.some((a,i)=>parties.slice(i+1).some(b=>atWar(s,a,b)))||s.factions[leader].treasury<6)return {ok:false,reason:'resources'};
 if(s.world.commercialLeagueOffers.some(o=>o.status==='pending'&&o.leader===leader))return {ok:false,reason:'pending'};
 if(s.world.commercialLeagues.some(c=>c.status==='active'&&c.parties.includes(leader)))return {ok:false,reason:'membership'};
 if(name!==null&&typeof name!=='string')return {ok:false,reason:'name'};
 const id=s.world.nextCommercialLeagueOfferId,chosen=name?.trim()?normalizeCoalitionName(name):`League of the Open Roads ${id}`;
 if(!chosen)return {ok:false,reason:'name'};
 s.world.nextCommercialLeagueOfferId++;adjustCommercialMemberResource(s,leader,'treasury',-3);
 const offer={id,leader,members:[...members],name:chosen,status:'pending',phase:'outbound',remaining:2,sent:{year:s.year,month:s.month},humanRecipient:!autoplayPlayer&&leader!==s.player&&members.includes(s.player)?s.player:null};
 s.world.commercialLeagueOffers.push(offer);
 if(s.world.commercialLeagueOffers.length>100){const old=s.world.commercialLeagueOffers.findIndex(x=>x.status!=='pending');if(old>=0)s.world.commercialLeagueOffers.splice(old,1)}
 return {ok:true,offer};
}

export function answerCommercialLeagueOffer(s,id,decision){
 const o=s.world?.commercialLeagueOffers?.find(x=>x.id===id&&x.status==='pending'&&x.phase==='awaiting_player'&&x.humanRecipient===s.player);
 if(!o||!['accept_commercial_league','refuse','ignore'].includes(decision))return {ok:false,reason:'unavailable'};
 if(decision==='accept_commercial_league'&&s.factions[s.player].treasury<3)return {ok:false,reason:'resources'};
 o.sealed.replies[o.members.indexOf(s.player)]=decision==='accept_commercial_league'?'accepted':decision==='refuse'?'refused':'no_reply';
 o.playerDecision=o.sealed.replies[o.members.indexOf(s.player)];o.phase='return';o.remaining=2;return {ok:true};
}

function formLeague(s,o){
 const parties=[o.leader,...o.members];
 if(parties.some(id=>!alive(s,id)||s.factions[id].treasury<3)||parties.some((a,i)=>parties.slice(i+1).some(b=>atWar(s,a,b))))return null;
 if(s.world.commercialLeagues.some(c=>c.status==='active'&&c.parties.some(id=>parties.includes(id))))return null;
 for(const id of parties)adjustCommercialMemberResource(s,id,'treasury',-3);
 const id=`commercial:${s.world.nextCommercialLeagueId++}`;
 const league={id,kind:'organization',type:'commercial',name:o.name,leader:o.leader,parties,foundingMembers:[...parties],start:{year:s.year,month:s.month},expiresAt:now(s)+36,status:'active',cohesion:70,reserve:9,
  charter:{purpose:'mutual_food_and_goods_trade',admission:'unanimous_member_vote_and_invitee_consent',decision:'sovereign_members',militaryObligations:'none',diplomaticObligations:'none',dues:3,quarterlyDues:0,trade:'mutual_market_access_and_quarterly_surplus_transfer',withdrawal:'any_member',expulsion:'two_thirds_member_vote',leadership:'member_majority',dissolution:'two_thirds_member_vote_or_term'},
  requirements:{contact:true,peace:true,treasury:3},goals:['balance_member_food_supply'],financialCommitments:Object.fromEntries(parties.map(id=>[id,3])),duesArrears:Object.fromEntries(parties.map(id=>[id,0])),admissions:[],departures:[],motions:[],disagreements:[],transfers:[]};
 s.world.commercialLeagues.push(league);return league;
}

export function advanceCommercialLeagueOffers(s,roll,{autoplayPlayer=false}={}){
 initializeCommercialLeagues(s);
 for(const o of s.world.commercialLeagueOffers){
  if(o.status!=='pending')continue;
  if(o.phase==='awaiting_player'){
   if(--o.remaining<=0){o.sealed.replies[o.members.indexOf(o.humanRecipient)]='no_reply';o.playerDecision='no_reply';o.phase='return';o.remaining=2}
   continue;
  }
  if(--o.remaining>0)continue;
  if(o.phase==='outbound'){
   const replies=o.members.map((id,i)=>{
    if(roll(s,o.leader,o.id*17+i)<.08)return 'no_reply';
    if(!autoplayPlayer&&id===o.humanRecipient)return 'awaiting_player';
    const f=s.factions[id];
    if(!alive(s,id)||f.treasury<3||atWar(s,id,o.leader)||relation(s,id,o.leader)<10)return 'refused';
    const familiar=strategicTrade(s)&&knownAgreement(s,id,o.leader,'trade');
    const chance=Math.min(.88,.55+Math.max(0,relation(s,id,o.leader))*.004+(familiar ? .1 : 0));
    return roll(s,id,o.id*17+i+50)<Math.min(.88,organizationReplyChance(s,id,o.leader,chance))?'accepted':'refused';
   });
   o.sealed={replies};o.phase=replies.includes('awaiting_player')?'awaiting_player':'return';o.remaining=o.phase==='awaiting_player'?6:2;continue;
  }
  if(o.phase==='confirmation'){
   o.status=roll(s,o.leader,o.id+120)<.08?'no_reply':o.provisional;
   if(o.status==='accepted'){const c=formLeague(s,o);if(c)o.leagueId=c.id;else o.status='lapsed'}
   o.phase='delivered';o.delivered={year:s.year,month:s.month};delete o.provisional;continue;
  }
  const replies=o.sealed?.replies||[];
  const result=roll(s,o.leader,o.id+90)<.08||replies.includes('no_reply')?'no_reply':replies.includes('refused')?'refused':'accepted';
  delete o.sealed;
  if(o.humanRecipient&&o.playerDecision==='accepted'){o.provisional=result;o.phase='confirmation';o.remaining=2;continue}
  o.status=result;
  if(result==='accepted'){const c=formLeague(s,o);if(c)o.leagueId=c.id;else o.status='lapsed'}
  o.phase='delivered';o.delivered={year:s.year,month:s.month};
 }
}

function dissolve(s,c){
 c.status='dissolved';c.ended={year:s.year,month:s.month};
 const share=Math.floor(c.reserve/c.parties.length);
 for(const id of c.parties)if(s.factions[id])adjustCommercialMemberResource(s,id,'treasury',share);
 c.reserve-=share*c.parties.length;
 if(c.reserve&&s.factions[c.parties[0]]){adjustCommercialMemberResource(s,c.parties[0],'treasury',c.reserve);c.reserve=0}
}

export function dissolveCommercialLeague(s,id,reason='council_vote'){
 const c=s.world?.commercialLeagues?.find(x=>x.id===id&&x.status==='active');
 if(!c)return {ok:false,reason:'unavailable'};
 dissolve(s,c);c.dissolution={year:s.year,month:s.month,reason};return {ok:true,league:c};
}

export function renameCommercialLeague(s,id,actor,name){
 const c=s.world?.commercialLeagues?.find(x=>x.id===id&&x.status==='active');
 if(!c||c.leader!==actor)return {ok:false,reason:'authority'};
 const clean=normalizeCoalitionName(name);
 if(!clean)return {ok:false,reason:'name'};
 c.name=clean;return {ok:true,name:clean};
}

export function admitCommercialLeagueMember(s,id,target,{consentingPlayer=false,introducedBy=null}={}){
 const c=s.world?.commercialLeagues?.find(x=>x.id===id&&x.status==='active'&&now(s)<x.expiresAt);
 if(!c||c.parties.length>=5||c.parties.includes(target)||!alive(s,target)||s.factions[target].treasury<3)return {ok:false,reason:'membership'};
 if(target===s.player&&!consentingPlayer)return {ok:false,reason:'player_decision'};
 if(c.parties.some(id=>atWar(s,id,target))||relation(s,c.leader,target)<10&&!consentingPlayer)return {ok:false,reason:'relations'};
 adjustCommercialMemberResource(s,target,'treasury',-3);c.reserve+=3;c.parties.push(target);
 c.financialCommitments||={};c.financialCommitments[target]=3;
 c.duesArrears||={};c.duesArrears[target]=0;
 c.admissions||=[];c.admissions.push({member:target,introducedBy:introducedBy||c.leader,year:s.year,month:s.month});
 c.cohesion=Math.max(0,c.cohesion-2);return {ok:true,league:c};
}

export function expelCommercialLeagueMember(s,id,target,motionId){
 const c=s.world?.commercialLeagues?.find(x=>x.id===id&&x.status==='active');
 if(!c||c.parties.length<4||target===c.leader||!c.parties.includes(target))return {ok:false,reason:'membership'};
 const refund=Math.floor(c.reserve/c.parties.length);
 c.parties=c.parties.filter(x=>x!==target);if(c.importFocus)delete c.importFocus[target];delete c.financialCommitments?.[target];delete c.duesArrears?.[target];adjustCommercialMemberResource(s,target,'treasury',refund);c.reserve-=refund;
 c.departures||=[];c.departures.push({actor:target,year:s.year,month:s.month,reason:'expelled',motionId});
 c.disagreements||=[];c.disagreements.push({year:s.year,month:s.month,kind:'expulsion',member:target});
 c.cohesion=Math.max(0,c.cohesion-12);return {ok:true,league:c};
}

export function leaveCommercialLeague(s,id,member){
 const c=s.world?.commercialLeagues?.find(x=>x.id===id&&x.status==='active'&&x.parties.includes(member));
 if(!c)return {ok:false,reason:'membership'};
 c.parties=c.parties.filter(x=>x!==member);if(c.importFocus)delete c.importFocus[member];delete c.financialCommitments?.[member];delete c.duesArrears?.[member];
 const refund=Math.floor(c.reserve/(c.parties.length+1));adjustCommercialMemberResource(s,member,'treasury',refund);c.reserve-=refund;
 c.departures||=[];c.departures.push({actor:member,year:s.year,month:s.month,reason:'withdrawn'});
 c.disagreements.push({year:s.year,month:s.month,kind:'withdrawal',member});c.cohesion=Math.max(0,c.cohesion-15);
 if(c.parties.length<3)dissolve(s,c);
 else if(c.leader===member)appointActingCoordinator(s,c);
 return {ok:true};
}

function materialCargoChoice(s,c,{focusedOnly=false}={}){
 if(!s.markets?.regions)return null;
 for(const commodity of focusedOnly?COMMERCIAL_CARGO_GOODS:['timber','iron','horses'])for(const from of c.parties){
  if(s.markets.exportRestrictions?.[from]?.includes(commodity))continue;
  for(const origin of marketTheaters(s,from)){
   const originMarket=memberMarket(s,from,origin),source=originMarket?.goods?.[commodity];
   if(!source||source.stock<Math.max(5,source.production*2+1))continue;
   for(const to of c.parties){
    if(to===from)continue;
    const focus=commercialImportFocus(c,to);
    if(focusedOnly?focus!==commodity:focus!=='auto'&&focus!==commodity)continue;
    for(const destination of marketTheaters(s,to)){
     const need=memberMarket(s,to,destination)?.goods?.[commodity];
     if(!need||need.stock>=Math.max(4,need.consumption*3+need.production))continue;
     const route=leagueCargoRoute(s,c,from,to,{origin,destination});
     const transport=route&&Math.max(1,Math.ceil(route.months/8)+route.seaLegs),price=marketPrice(originMarket,commodity);
     if(route&&c.reserve>=transport&&Number.isInteger(price)&&s.factions[to].treasury>=price)return {from,to,route,transport,commodity,quantity:1,origin,destination,price};
    }
   }
  }
 }
 return null;
}

export function advanceCommercialLeagues(s){
 initializeCommercialLeagues(s);
 advanceLocalCityMarket(s);
 for(const c of s.world.commercialLeagues){
  if(c.status==='active'&&(now(s)>=c.expiresAt||c.parties.some(id=>!alive(s,id))||c.parties.some((a,i)=>c.parties.slice(i+1).some(b=>atWar(s,a,b)))))dissolve(s,c);
  if(c.status==='active'&&c.importFocus)for(const member of c.parties)if(!s.regions.some(region=>region.owner===member)&&!localCityMarket(s,member)&&!['auto','food'].includes(commercialImportFocus(c,member)))c.importFocus[member]='auto';
  const hadCargo=c.transfers.some(x=>x.status==='transit');
  advanceLeagueCargo(s,c);
  if(c.status==='active'&&now(s)%3===0&&c.lastDuesAt!==now(s)){
   c.lastDuesAt=now(s);
   const dues=c.charter?.quarterlyDues??0;
   for(const id of c.parties){
    if(!dues)continue;
    const member=s.factions[id];
    if(member.treasury>=dues){adjustCommercialMemberResource(s,id,'treasury',-dues);c.reserve+=dues;c.financialCommitments[id]=(c.financialCommitments[id]||0)+dues}
    else{c.duesArrears[id]=Math.min(24,(c.duesArrears[id]||0)+dues);c.cohesion=Math.max(0,c.cohesion-4);c.disagreements.push({kind:'unpaid_dues',member:id,amount:dues,year:s.year,month:s.month})}
   }
   for(const id of c.parties)if(id!==s.player&&c.duesArrears[id]>0&&s.factions[id].treasury>=9)settleCommercialLeagueArrears(s,c.id,id);
   if(c.disagreements.length>24)c.disagreements.splice(0,c.disagreements.length-24);
  }
  if(c.status!=='active'||hadCargo)continue;
  if(now(s)%3!==0||c.lastTradeAt===now(s))continue;
  const suppliers=c.parties.filter(id=>s.factions[id].food>=35).sort((a,b)=>s.factions[b].food-s.factions[a].food||a.localeCompare(b));
  const buyers=c.parties.filter(id=>['auto','food'].includes(commercialImportFocus(c,id))&&s.factions[id].food<=24&&s.factions[id].treasury>=2).sort((a,b)=>s.factions[a].food-s.factions[b].food||a.localeCompare(b));
  let choice=materialCargoChoice(s,c,{focusedOnly:true});
  if(!choice)for(const from of suppliers){
   for(const to of buyers){
    if(from===to)continue;
    const route=leagueCargoRoute(s,c,from,to);
    const transport=route&&Math.max(1,Math.ceil(route.months/8)+route.seaLegs);
    if(route&&c.reserve>=transport){choice={from,to,route,transport};break}
   }
   if(choice)break;
  }
  if(!choice)choice=materialCargoChoice(s,c);
  if(!choice)continue;
  const {from,to,route,transport,commodity,quantity,origin,destination}=choice,price=choice.price??2;
  if(commodity)memberMarket(s,from,origin).goods[commodity].stock-=quantity;
  else adjustCommercialMemberResource(s,from,'food',-3);
  adjustCommercialMemberResource(s,to,'treasury',-price);c.reserve-=transport;
  c.transfers.push({year:s.year,month:s.month,from,to,...(commodity?{commodity,quantity,origin,destination}:{food:3}),price,transport,route:[...route.path],leg:0,legRemaining:cargoLegMonths(s,route.path,0),remaining:route.months,blockedMonths:0,lastAdvancedAt:now(s),status:'transit'});
  c.lastTradeAt=now(s);
  if(c.transfers.length>24){const index=c.transfers.findIndex(x=>x.status!=='transit');if(index>=0)c.transfers.splice(index,1)}
 }
}

export function settleCommercialLeagueArrears(s,id,member){
 const c=s.world?.commercialLeagues?.find(item=>item.id===id&&item.status==='active'&&now(s)<item.expiresAt&&item.parties.includes(member));
 if(!c||!Number.isInteger(c.duesArrears?.[member])||c.duesArrears[member]<1||!s.factions[member]||s.factions[member].treasury<1)return {ok:false,reason:'unavailable'};
 adjustCommercialMemberResource(s,member,'treasury',-1);c.reserve++;c.duesArrears[member]--;c.financialCommitments[member]=(c.financialCommitments[member]||0)+1;c.cohesion=Math.min(100,c.cohesion+2);
 return {ok:true,remaining:c.duesArrears[member]};
}

export function proposeCommercialLeaguesAI(s,roll,{autoplayPlayer=false}={}){
 const proactive=strategicTrade(s);
 if(!proactive&&(s.difficulty!=='standard'||s.month!==7))return;
 for(const leader of Object.keys(s.factions).filter(id=>id!=='rebels'&&(autoplayPlayer||id!==s.player))){
  if(s.factions[leader].treasury<30)continue;
  if(s.world.commercialLeagues?.some(c=>c.status==='active'&&c.parties.includes(leader)))continue;
  const history=(s.world.commercialLeagueOffers||[]).filter(o=>o.leader===leader);
  if(history.some(o=>o.status==='pending'||o.sent&&now(s)-(o.sent.year*12+o.sent.month)<12))continue;
  // A trading hub can propose a common charter to two existing partners.
  // Only signed copies held by this court count, never another court's files.
  const partners=new Set((proactive?knownTreatyDocuments(s,leader,'agreement'):[]).filter(c=>c.type==='trade')
   .flatMap(c=>c.parties.filter(id=>id!==leader)));
  // A trading court may invite proven partners back after a normal expiry.
  // This conveys no current trade rights. A fresh courier, cost, consent
  // and checks against the present diplomatic situation are still required.
  const previous=proactive&&(s.world.commercialLeagues||[]).findLast(c=>
   c.leader===leader&&c.status==='dissolved'&&c.ended&&!c.dissolution&&
   c.ended.year*12+c.ended.month===c.expiresAt&&now(s)>=c.expiresAt&&now(s)-c.expiresAt<12&&
   c.transfers?.some(cargo=>cargo.status==='delivered'));
  for(const id of previous?.parties||[])if(id!==leader)partners.add(id);
  if(partners.size<2&&s.month!==7)continue;
  const candidates=Object.keys(s.factions).filter(id=>id!==leader&&id!=='rebels'&&commercialContact(s,leader,id)
   &&!atWar(s,leader,id)&&relation(s,leader,id)>=10);
  if(candidates.filter(id=>partners.has(id)).length<2&&(s.month!==7||roll(s,leader,701)>.3))continue;
  const members=candidates.sort((a,b)=>Number(partners.has(b))-Number(partners.has(a))
   ||relation(s,leader,b)-relation(s,leader,a)||a.localeCompare(b)).slice(0,2);
  if(members.length!==2)continue;
  // Respect a delivered refusal for one year. A lost reply says nothing
  // about consent. A new proposal always pays for a fresh courier.
  const recent=history.some(o=>o.status==='refused'
   &&o.delivered&&now(s)-(o.delivered.year*12+o.delivered.month)<12&&members.every(id=>o.members.includes(id)));
  if(!recent)proposeCommercialLeague(s,leader,members,{autoplayPlayer});
 }
}
