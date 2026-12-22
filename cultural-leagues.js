import {TRADITIONS} from './religious-demographics.js';
import {organizationReplyChance} from './organization-social-influence.js';
import {commercialContact} from './commercial-leagues.js?v=city-league-2';
import {normalizeCoalitionName} from './coalitions.js?v=world-main-merge-1';
import {appointActingCoordinator,repairLeagueCoordinator} from './league-leadership.js';

const date=s=>({year:s.year,month:s.month});
const now=s=>s.year*12+s.month;
const war=(s,a,b)=>s.wars.some(pair=>pair.includes(a)&&pair.includes(b));
const relation=(s,a,b)=>s.relations[[a,b].sort().join(':')]??0;
const alive=(s,id)=>!!s.factions[id]&&id!=='rebels'&&s.regions.some(r=>r.owner===id);

// Traditions are invented campaign weights, never a census or a statement of
// exclusive worship. A charter needs a substantial community in every court.
export function culturalTraditionShare(s,member,tradition){
 const regions=s.regions.filter(r=>r.owner===member),total=regions.reduce((sum,r)=>sum+(r.population?.total||0),0);
 return total?regions.reduce((sum,r)=>sum+(r.population?.total||0)*(r.population?.traditions?.[tradition]||0),0)/total:0;
}
export function eligibleCulturalTraditions(s,parties){
 return Object.keys(TRADITIONS).filter(t=>t!=='local'&&parties.every(id=>culturalTraditionShare(s,id,t)>=25));
}
export function initializeCulturalLeagues(s){
 s.world||={};s.world.culturalLeagues||=[];s.world.culturalLeagueOffers||=[];
 s.world.nextCulturalLeagueId||=1;s.world.nextCulturalLeagueOfferId||=1;
 for(const c of s.world.culturalLeagues){repairLeagueCoordinator(s,c);c.motions||=[];c.admissions||=[];c.departures||=[];c.disagreements||=[];c.exchanges||=[];c.financialCommitments||=Object.fromEntries(c.parties.map(id=>[id,3]));c.duesArrears||=Object.fromEntries(c.parties.map(id=>[id,0]));if(c.charter?.leadership==='founding_coordinator')c.charter.leadership='member_majority';if(c.charter&&c.charter.dues===undefined)c.charter.dues=1}
 return s;
}
export function proposeCulturalLeague(s,leader,members,tradition,{name=null,autoplayPlayer=false}={}){
 initializeCulturalLeagues(s);
 const parties=[leader,...members];
 if(parties.length!==3||new Set(parties).size!==3||parties.some(id=>!alive(s,id))||members.some(id=>!commercialContact(s,leader,id)))return {ok:false,reason:'contact'};
 if(!eligibleCulturalTraditions(s,parties).includes(tradition))return {ok:false,reason:'tradition'};
 if(parties.some((a,i)=>parties.slice(i+1).some(b=>war(s,a,b)))||s.factions[leader].treasury<5)return {ok:false,reason:'resources'};
 if(s.world.culturalLeagueOffers.some(o=>o.status==='pending'&&o.leader===leader)||s.world.culturalLeagues.some(c=>c.status==='active'&&c.parties.includes(leader)&&c.tradition===tradition))return {ok:false,reason:'membership'};
 while(s.world.culturalLeagueOffers.length>=100){const index=s.world.culturalLeagueOffers.findIndex(o=>o.status!=='pending');if(index<0)return {ok:false,reason:'pending'};s.world.culturalLeagueOffers.splice(index,1)}
 if(name!==null&&typeof name!=='string')return {ok:false,reason:'name'};
 const clean=name==null||!name.trim()?`League of ${TRADITIONS[tradition].name[0]} ${s.world.nextCulturalLeagueOfferId}`:normalizeCoalitionName(name);
 if(!clean)return {ok:false,reason:'name'};
 s.factions[leader].treasury-=2;
 const offer={id:s.world.nextCulturalLeagueOfferId++,leader,members:[...members],tradition,name:clean,status:'pending',phase:'outbound',remaining:2,sent:date(s),humanRecipient:!autoplayPlayer&&leader!==s.player&&members.includes(s.player)?s.player:null};
 s.world.culturalLeagueOffers.push(offer);
 return {ok:true,offer};
}
export function answerCulturalLeagueOffer(s,id,decision){
 const o=s.world?.culturalLeagueOffers?.find(x=>x.id===id&&x.status==='pending'&&x.phase==='awaiting_player'&&x.humanRecipient===s.player);
 if(!o||!['accept','refuse','ignore'].includes(decision))return {ok:false,reason:'unavailable'};
 if(decision==='accept'&&(s.factions[s.player]?.treasury||0)<3)return {ok:false,reason:'resources'};
 o.playerDecision=decision==='accept'?'accepted':decision==='refuse'?'refused':'no_reply';
 o.replies[o.members.indexOf(s.player)]=o.playerDecision;
 o.phase='return';o.remaining=2;return {ok:true};
}
function form(s,o){
 const parties=[o.leader,...o.members];
 if(parties.some(id=>!alive(s,id)||s.factions[id].treasury<3)||!eligibleCulturalTraditions(s,parties).includes(o.tradition)||parties.some((a,i)=>parties.slice(i+1).some(b=>war(s,a,b))))return null;
 while(s.world.culturalLeagues.length>=100){const index=s.world.culturalLeagues.findIndex(item=>item.status!=='active');if(index<0)return null;s.world.culturalLeagues.splice(index,1)}
 for(const id of parties)s.factions[id].treasury-=3;
 const c={id:`cultural:${s.world.nextCulturalLeagueId++}`,kind:'organization',type:'cultural',name:o.name,tradition:o.tradition,leader:o.leader,parties,foundingMembers:[...parties],start:date(s),expiresAt:now(s)+48,status:'active',cohesion:70,reserve:9,
  charter:{purpose:'shared_cultural_exchange',admission:'unanimous_member_vote_and_invitee_consent',expulsion:'two_thirds_member_vote',withdrawal:'any_member',dissolution:'two_thirds_member_vote_or_term',leadership:'member_majority',militaryObligations:'none',diplomaticObligations:'none',dues:1,exchange:'quarterly_local_patronage'},
  requirements:{sharedTraditionMinimum:25,contact:true,peace:true,treasury:3},goals:['support_shared_tradition'],financialCommitments:Object.fromEntries(parties.map(id=>[id,3])),duesArrears:Object.fromEntries(parties.map(id=>[id,0])),admissions:[],departures:[],motions:[],disagreements:[],exchanges:[]};
 s.world.culturalLeagues.push(c);return c;
}
export function advanceCulturalLeagueOffers(s,roll,{autoplayPlayer=false}={}){
 initializeCulturalLeagues(s);
 for(const o of s.world.culturalLeagueOffers){
  if(o.status!=='pending')continue;
  if(o.phase==='awaiting_player'){
   if(--o.remaining<=0){o.playerDecision='no_reply';o.replies[o.members.indexOf(o.humanRecipient)]='no_reply';o.phase='return';o.remaining=2}
   continue;
  }
  if(--o.remaining>0)continue;
  if(o.phase==='outbound'){
   o.replies=o.members.map((id,i)=>{
    if(roll(s,id,o.id*23+i)<.08)return 'no_reply';
    if(!autoplayPlayer&&id===o.humanRecipient)return 'awaiting_player';
    if(!alive(s,id)||s.factions[id].treasury<3||war(s,id,o.leader)||relation(s,id,o.leader)<0)return 'refused';
    const chance=Math.min(.9,.5+Math.max(0,relation(s,id,o.leader))*.005);
    return roll(s,id,o.id*23+i+50)<organizationReplyChance(s,id,o.leader,chance)?'accepted':'refused';
   });
   o.phase=o.replies.includes('awaiting_player')?'awaiting_player':'return';o.remaining=o.phase==='awaiting_player'?6:2;continue;
  }
  o.status=o.replies.includes('refused')?'refused':o.replies.includes('no_reply')?'no_reply':'accepted';
  if(o.status==='accepted'){const c=form(s,o);if(c)o.leagueId=c.id;else o.status='lapsed'}
  o.phase='delivered';o.delivered=date(s);delete o.replies;
 }
 if(s.world.culturalLeagueOffers.length>100){const index=s.world.culturalLeagueOffers.findIndex(o=>o.status!=='pending');if(index>=0)s.world.culturalLeagueOffers.splice(index,1)}
}
export function leaveCulturalLeague(s,id,member){
 const c=s.world?.culturalLeagues?.find(x=>x.id===id&&x.status==='active'&&x.parties.includes(member));
 if(!c)return {ok:false,reason:'membership'};
 const share=Math.floor(c.reserve/c.parties.length);s.factions[member].treasury+=share;c.reserve-=share;
 c.parties=c.parties.filter(id=>id!==member);delete c.financialCommitments[member];delete c.duesArrears?.[member];c.departures.push({member,at:date(s),reason:'withdrawn'});c.disagreements.push({kind:'withdrawal',member,at:date(s)});c.cohesion=Math.max(0,c.cohesion-15);
 if(c.parties.length<3)dissolve(s,c,'membership');
 else if(c.leader===member)appointActingCoordinator(s,c);
 return {ok:true,league:c};
}
function dissolve(s,c,reason){
 c.status='dissolved';c.ended=date(s);c.dissolution={reason,at:date(s)};
 for(let i=0;i<c.parties.length;i++){const share=i===c.parties.length-1?c.reserve:Math.floor(c.reserve/(c.parties.length-i));s.factions[c.parties[i]].treasury+=share;c.reserve-=share}
}
export function dissolveCulturalLeague(s,id,reason='council_vote'){
 const c=s.world?.culturalLeagues?.find(x=>x.id===id&&x.status==='active');
 if(!c)return {ok:false,reason:'unavailable'};
 dissolve(s,c,reason);return {ok:true,league:c};
}
export function admitCulturalLeagueMember(s,id,target,{introducedBy=null,consentingPlayer=false}={}){
 const c=s.world?.culturalLeagues?.find(x=>x.id===id&&x.status==='active'&&now(s)<x.expiresAt);
 if(!c||c.parties.length>=5||c.parties.includes(target)||!alive(s,target)||s.factions[target].treasury<3||target===s.player&&!consentingPlayer)return {ok:false,reason:'membership'};
 if(culturalTraditionShare(s,target,c.tradition)<25||c.parties.some(member=>war(s,member,target)))return {ok:false,reason:'eligibility'};
 s.factions[target].treasury-=3;c.reserve+=3;c.parties.push(target);c.financialCommitments[target]=3;c.duesArrears[target]=0;
 c.admissions.push({member:target,introducedBy:introducedBy||c.leader,at:date(s)});c.cohesion=Math.max(0,c.cohesion-2);
 return {ok:true,league:c};
}
export function expelCulturalLeagueMember(s,id,target,motionId){
 const c=s.world?.culturalLeagues?.find(x=>x.id===id&&x.status==='active'&&x.parties.includes(target));
 if(!c||c.parties.length<3)return {ok:false,reason:'membership'};
 const share=Math.floor(c.reserve/c.parties.length);s.factions[target].treasury+=share;c.reserve-=share;
 c.parties=c.parties.filter(member=>member!==target);delete c.financialCommitments[target];delete c.duesArrears?.[target];
 c.departures.push({member:target,at:date(s),reason:'expelled',motionId});c.disagreements.push({kind:'expulsion',member:target,at:date(s)});c.cohesion=Math.max(0,c.cohesion-12);
 if(c.parties.length<3)dissolve(s,c,'membership');
 else if(c.leader===target)appointActingCoordinator(s,c);
 return {ok:true,league:c};
}
export function advanceCulturalLeagues(s){
 initializeCulturalLeagues(s);
 for(const c of s.world.culturalLeagues){
  if(c.status!=='active')continue;
  if(now(s)>=c.expiresAt||c.parties.some(id=>!alive(s,id))||c.parties.some((a,i)=>c.parties.slice(i+1).some(b=>war(s,a,b)))){dissolve(s,c,'term_or_conflict');continue}
  if(now(s)%3!==0||c.lastExchangeAt===now(s))continue;
  c.lastExchangeAt=now(s);
  const paid=[],dues=c.charter?.dues??1;
  for(const id of c.parties){if(s.factions[id].treasury>=dues){s.factions[id].treasury-=dues;c.reserve+=dues;c.financialCommitments[id]=(c.financialCommitments[id]||0)+dues;paid.push(id)}else{c.duesArrears[id]=Math.min(24,(c.duesArrears[id]||0)+dues);c.cohesion=Math.max(0,c.cohesion-4);c.disagreements.push({kind:'unpaid_dues',member:id,amount:dues,at:date(s)})}}
  for(const id of c.parties)if(id!==s.player&&c.duesArrears[id]>0&&s.factions[id].treasury>=9)settleCulturalLeagueArrears(s,c.id,id);
  if(c.reserve>=2&&paid.length>=2){c.reserve-=2;for(const id of paid)s.factions[id].stability=Math.min(100,s.factions[id].stability+1);c.cohesion=Math.min(100,c.cohesion+1);c.exchanges.push({at:date(s),participants:paid,cost:2})}
  if(c.disagreements.length>24)c.disagreements.splice(0,c.disagreements.length-24);
  if(c.exchanges.length>24)c.exchanges.splice(0,c.exchanges.length-24);
  if(c.cohesion===0)dissolve(s,c,'lost_cohesion');
 }
}
export function settleCulturalLeagueArrears(s,id,member){
 const c=s.world?.culturalLeagues?.find(item=>item.id===id&&item.status==='active'&&now(s)<item.expiresAt&&item.parties.includes(member));
 if(!c||!Number.isInteger(c.duesArrears?.[member])||c.duesArrears[member]<1||!s.factions[member]||s.factions[member].treasury<1)return {ok:false,reason:'unavailable'};
 s.factions[member].treasury--;c.reserve++;c.duesArrears[member]--;c.financialCommitments[member]=(c.financialCommitments[member]||0)+1;c.cohesion=Math.min(100,c.cohesion+2);
 c.exchanges.push({at:date(s),participants:[member],cost:0,kind:'arrears_payment'});if(c.exchanges.length>24)c.exchanges.splice(0,c.exchanges.length-24);
 return {ok:true,remaining:c.duesArrears[member]};
}
export function proposeCulturalLeaguesAI(s,roll,{autoplayPlayer=false}={}){
 if(s.month!==7||!['standard','hard','expert'].includes(s.difficulty))return;
 for(const leader of Object.keys(s.factions).filter(id=>alive(s,id)&&(autoplayPlayer||id!==s.player))){
  if(s.factions[leader].treasury<12||s.world?.culturalLeagueOffers?.some(o=>o.status==='pending'&&o.leader===leader))continue;
  const contacts=Object.keys(s.factions).filter(id=>id!==leader&&alive(s,id)&&commercialContact(s,leader,id)&&!war(s,leader,id)&&relation(s,leader,id)>=15);
  for(const tradition of Object.keys(TRADITIONS).filter(t=>t!=='local')){
   if(culturalTraditionShare(s,leader,tradition)<25||s.world?.culturalLeagues?.some(c=>c.status==='active'&&c.tradition===tradition&&c.parties.includes(leader)))continue;
   const eligible=contacts.filter(id=>culturalTraditionShare(s,id,tradition)>=25&&s.factions[id].treasury>=4).sort((a,b)=>relation(s,leader,b)-relation(s,leader,a)||a.localeCompare(b));
   if(eligible.length<2||war(s,eligible[0],eligible[1])||roll(s,leader,tradition.length*97)>.32)continue;
   proposeCulturalLeague(s,leader,eligible.slice(0,2),tradition,{autoplayPlayer});break;
  }
 }
}
