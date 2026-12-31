import {justSettled} from './turn-peace.js';
import {knownTreatyDocuments,knownAgreement,knownRelation,rememberTreatyCopy,treatyDocument,announceTreatyChange} from './treaty-observation.js?v=treaty-observation-1';
import {isDeliveredReport} from './person-knowledge.js?v=world-main-merge-1';
import {ROUTES,FACTIONS} from './data.js?v=world-main-merge-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {activeAgreement,neutralityBlocksWar} from './agreements.js?v=world-main-merge-1';
import {rememberPoliticalEvent} from './political-memory.js?v=world-main-merge-1';
import {reportedDiplomacy} from './diplomatic-knowledge.js?v=world-main-merge-1';

const pair=(a,b)=>[a,b].sort().join(':');
const rel=(s,a,b)=>knownRelation(s,a,b);
const war=(s,a,b)=>s.wars.some(w=>w.includes(a)&&w.includes(b));
const now=s=>s.year*12+s.month;
const ownStrength=(s,a)=>s.armies.filter(x=>x.owner===a).reduce((n,x)=>n+x.men,0);
const near=(s,actor,target)=>s.regions.filter(r=>r.owner===actor).some(r=>ROUTES.some(([a,b])=>{const other=a===r.id?b:b===r.id?a:null;return other&&reportedControl(s,actor,other)?.owner===target}));
const nonMilitaryCharter=kind=>['political','confederal','federal'].includes(kind);
const MEMBERSHIP_REQUIREMENTS=Object.freeze({minimumMembers:3,maximumMembers:5,entryTreasury:5,leaderRelation:15,consent:true});
function completeCoalitionRecord(c){
 c.requirements||={...MEMBERSHIP_REQUIREMENTS};
 c.goals||=[c.objective||c.charter?.purpose||'defend_against_threat'];
 c.charter.militaryObligations||=c.kind==='offensive'?'campaign_request_requires_consent':c.kind==='defensive'?'defense_request_requires_consent':'none';
 c.charter.diplomaticObligations||=c.kind==='federal'?'binding_two_thirds_position':nonMilitaryCharter(c.kind)?'member_majority_position_vote':'none_beyond_charter';
 return c;
}

export function initializeCoalitionCharters(s){
 for(const c of s.coalitions||[]){
  c.kind||='defensive';
  c.name||=`${c.kind==='federal'?'Federation':c.kind==='confederal'?'Confederation':c.kind==='political'?'Political League':c.kind==='offensive'?'Offensive Coalition':'Defensive Coalition'} ${c.id.split(':').pop()}`;
  // Legacy saves did not record original signatories. Keep a compatible list
  // for membership rules, but never present its current members as history.
  if(!Array.isArray(c.foundingMembers)){c.foundingMembers=[...c.parties];c.foundingMembersInferred=true}
  c.charter||={purpose:'defend_against_threat',admission:'invitation_and_consent',decision:'independent_members',dues:'contribution_policy'};
  c.charter.expulsion||='member_majority';c.charter.dissolution||='two_thirds_member_vote';c.charter.contributionChanges||='member_majority';
  c.charter.separatePeace||='permitted_with_notice';
  c.charter.participation||='request_and_consent';
  c.admissions||=[];
  c.motions||=[];
  c.resolutions||=[];
  if(c.kind==='confederal'){c.reserve=Number.isFinite(c.reserve)?Math.max(0,Math.min(60,Math.floor(c.reserve))):0;c.charter.purpose='coordinate_autonomous_courts';c.charter.dues='quarterly_common_reserve';c.charter.quarterlyDues??=1;c.charter.commonFund||='quarterly_member_levy_and_council_grants';c.charter.participation='member_vote_only';c.charter.separatePeace='not_applicable'}
  if(c.kind==='federal'){c.charter.purpose='delegate_common_external_position';c.charter.externalPolicy='binding_two_thirds_council_position';c.charter.participation='member_vote_only';c.charter.separatePeace='not_applicable'}
  completeCoalitionRecord(c);
  c.separatePeaces||=[];
  // Earlier previews wrote every signed coalition copy as defensive. The
  // charter kind is immutable, so repair only a signatory's held paper.
  if(c.kind==='offensive')for(const records of Object.values(s.world?.diplomaticKnowledge||{})){const paper=records?.[c.id];if(paper?.participantCopy&&paper.kind==='coalition'&&paper.type==='defensive')paper.type='offensive'}
 }
 return s;
}

// Every six months, preserve only what each observer's own dated control
// reports indicate. A newly received old report is evidence, not omniscience.
export function observeBalanceOfPower(s){
 s.world.balanceOfPower||={};
 for(const [actor,reports] of Object.entries(s.controlKnowledge||{})){
  if(!s.factions[actor])continue;const counts={};for(const id of Object.keys(reports||{})){const r=reportedControl(s,actor,id);if(r?.owner&&r.owner!==actor)counts[r.owner]=(counts[r.owner]||0)+1}
  const records=s.world.balanceOfPower[actor]||={};for(const target of new Set([...Object.keys(counts),...Object.keys(records)])){const count=counts[target]||0;
   const old=records[target];if(!old)records[target]={observedTerritories:count,reportedGrowth:0,year:s.year,month:s.month};
   else if(now(s)-(old.year*12+old.month)>=6)records[target]={observedTerritories:count,reportedGrowth:Math.max(-5,Math.min(5,count-old.observedTerritories)),year:s.year,month:s.month};
  }
 }
}
export function perceivedBalance(s,actor,target,estimateStrength){
 const estimate=estimateStrength(s,actor,target),own=ownStrength(s,actor),border=near(s,actor,target),documents=reportedDiplomacy(s,actor).filter(d=>d.status==='active'&&d.parties.includes(target));
 const network=documents.filter(d=>d.kind==='alliance'||d.kind==='coalition'||d.type==='defensive').length,trade=documents.filter(d=>d.type==='trade').length;
 const history=s.world.balanceOfPower?.[actor]?.[target],growth=Math.max(0,history?.reportedGrowth||0),reports=(s.knowledge?.[actor]?.[target]?.reports||[]).filter(r=>isDeliveredReport(s,r)&&r.kind==='stability'&&['stable','strained','fragile'].includes(r.value)&&now(s)-((r.observationYear??r.year)*12+(r.observationMonth??r.month))>=0&&now(s)-((r.observationYear??r.year)*12+(r.observationMonth??r.month))<=24).sort((a,b)=>((b.observationYear??b.year)*12+(b.observationMonth??b.month))-((a.observationYear??a.year)*12+(a.observationMonth??a.month)));
 const stability=reports[0]?.value||'unknown',objective=s.world.strategicPlans?.[actor]?.goal||'unknown',ratio=estimate/Math.max(1000,own);
 const pressure=ratio*2+(border?2:0)+(rel(s,actor,target)<-15?2:0)+Math.min(2,growth)+Math.min(2,network*.5)+Math.min(1,trade*.25)+(stability==='stable'?.5:stability==='fragile'?-.5:0)+(objective==='defend'?.5:0);
 return {estimate,own,border,ratio,network,trade,reportedGrowth:growth,stability,objective,pressure};
}

// Each court assesses the danger using its own strength and its own reports.
// The calling simulation supplies the same estimate function used by AI orders.
export function coalitionInterest(s,actor,target,estimateStrength){
 if(!s.factions[actor]||!FACTIONS[target]||actor===target)return {interested:false,reason:'unavailable'};
 const balance=perceivedBalance(s,actor,target,estimateStrength),enemy=war(s,actor,target);
 const perceivedThreat=enemy||balance.border&&(rel(s,actor,target)<-15||balance.estimate>balance.own*1.35||balance.ratio>1&&balance.pressure>=6.5);
 return {interested:perceivedThreat&&!knownAgreement(s,actor,target,'non_aggression'),border:balance.border,enemy,estimate:balance.estimate,balance};
}
// An offensive pledge is assessed by each court from its own reports and
// interests; a charter never pre-authorizes entry into a future war.
export function coalitionOffensiveInterest(s,actor,target,estimateStrength){
 if(!s.factions[actor]||!FACTIONS[target]||actor===target)return {interested:false,reason:'unavailable'};
 const balance=perceivedBalance(s,actor,target,estimateStrength);
 const burden=s.wars.filter(w=>w.includes(actor)).length;
 return {interested:balance.border&&rel(s,actor,target)<-20&&balance.estimate<balance.own*1.7&&burden<2&&s.factions[actor].stability>=35&&!knownAgreement(s,actor,target,'non_aggression'),balance};
}
// A political league coordinates a stance, not an automatic military duty.
// Courts judge a shared foreign concern from their own dated reports.
export function coalitionPoliticalInterest(s,actor,target){
 if(!s.factions[actor]||!FACTIONS[target]||actor===target)return {interested:false,reason:'unavailable'};
 const contact=near(s,actor,target)||war(s,actor,target)||reportedDiplomacy(s,actor).some(d=>d.parties?.includes(actor)&&d.parties?.includes(target));
 return {interested:contact&&rel(s,actor,target)<-10&&s.factions[actor].stability>=30,contact};
}
const interestFor=(kind,s,actor,target,estimateStrength)=>nonMilitaryCharter(kind)?coalitionPoliticalInterest(s,actor,target):kind==='offensive'?coalitionOffensiveInterest(s,actor,target,estimateStrength):coalitionInterest(s,actor,target,estimateStrength);
const coalitionLabel=kind=>kind==='federal'?'Federation':kind==='confederal'?'Confederation':kind==='political'?'Political League':`${kind==='offensive'?'Offensive':'Defensive'} Coalition`;
const coalitionPurpose=kind=>kind==='federal'?'delegate_common_external_position':kind==='confederal'?'coordinate_autonomous_courts':kind==='political'?'coordinate_diplomacy':kind==='offensive'?'coordinate_campaign':'defend_against_threat';
const militaryCharter=kind=>!nonMilitaryCharter(kind);
export function normalizeCoalitionName(name){
 if(typeof name!=='string')return null;
 const clean=name.trim().replace(/\s+/g,' ');
 return clean.length>=3&&clean.length<=48&&!/[<>\u0000-\u001f]/u.test(clean)?clean:null;
}
export function formCoalition(s,leader,members,target,estimateStrength,{allowPlayer=false,consentingPlayer=false,priorConsent=false,consentingLeader=false,name=null,kind='defensive'}={}){
 const parties=[...new Set([leader,...members])];
 if(parties.length<3||parties.length>5||parties.includes(target)||typeof estimateStrength!=='function'||!['defensive','offensive','political','confederal','federal'].includes(kind))return {ok:false,reason:'members'};
 const chosenName=name===null?`${coalitionLabel(kind)} ${s.nextCoalitionId||1}`:normalizeCoalitionName(name);
 if(!chosenName)return {ok:false,reason:'name'};
 if(!allowPlayer&&leader!==s.player&&parties.includes(s.player))return {ok:false,reason:'player_decision'};
 if(parties.some(id=>!s.factions[id]||!s.regions.some(r=>r.owner===id)||s.factions[id].treasury<5))return {ok:false,reason:'resources'};
 if(!s.factions[target]||militaryCharter(kind)&&parties.some(id=>activeAgreement(s,id,target,'non_aggression')||neutralityBlocksWar(s,id,target))||parties.some((id,i)=>parties.slice(i+1).some(other=>war(s,id,other))||s.alliances.some(a=>a.includes(id)&&a.includes(target))))return {ok:false,reason:'conflict'};
 if(!priorConsent&&parties.some(id=>id!==leader&&(rel(s,id,leader)<15||rel(s,id,leader)-(100-(s.diplomaticCredibility?.[leader]??100))*.4<15)))return {ok:false,reason:'relations'};
 if(parties.some(id=>!(consentingPlayer&&id===s.player)&&!(priorConsent&&id!==leader)&&!(consentingLeader&&id===leader)&&!interestFor(kind,s,id,target,estimateStrength).interested))return {ok:false,reason:'interest'};
 s.coalitions||=[];
 if(s.coalitions.some(c=>c.status==='active'&&c.target===target&&c.parties.some(id=>parties.includes(id))))return {ok:false,reason:'existing'};
 for(const id of parties)s.factions[id].treasury-=5;
 let fundingAssigned=false;const contributions=Object.fromEntries(parties.map(id=>{const f=s.factions[id];let policy;if(nonMilitaryCharter(kind)||f.food<10)policy='diplomacy';else if(id===leader)policy='military';else if(!fundingAssigned&&f.treasury>50){policy='funding';fundingAssigned=true}else policy=f.food>40?'supplies':f.treasury>50?'funding':'military';return [id,{policy,paid:0,supplies:0}]}));
 if(consentingPlayer&&contributions[s.player])contributions[s.player].policy='diplomacy';
 const trust=Object.fromEntries(parties.flatMap((a,i)=>parties.slice(i+1).map(b=>[pair(a,b),Math.round((rel(s,a,b)+100)/2)])));
 const id=s.nextCoalitionId||1;
 const purpose=coalitionPurpose(kind);
 const c={id:`coalition:${id}`,name:chosenName,kind,foundingMembers:[...parties],charter:{purpose,admission:'invitation_and_consent',decision:'independent_members',dues:'contribution_policy',expulsion:'member_majority',dissolution:'two_thirds_member_vote',contributionChanges:'member_majority',separatePeace:militaryCharter(kind)?'permitted_with_notice':'not_applicable',participation:militaryCharter(kind)?'request_and_consent':'member_vote_only'},leader,parties,target,objective:purpose,start:{year:s.year,month:s.month},expiresAt:now(s)+36,status:'active',cohesion:70,trust,contributions,admissions:[],departures:[],motions:[],resolutions:[],separatePeaces:[],obligations:[kind==='political'?'consult_on_target_policy':kind==='offensive'?'consider_campaign_call':'defend_members'],jointPlan:{target,kind:kind==='political'?'coordinate_diplomacy':kind==='offensive'?'coordinate_campaign':'coordinate_defense'},disagreements:[]};
 if(kind==='confederal'){c.charter.dues='quarterly_common_reserve';c.charter.quarterlyDues=1;c.charter.commonFund='quarterly_member_levy_and_council_grants';c.reserve=0;c.obligations=['fund_common_reserve','consult_on_target_policy'];c.jointPlan.kind='coordinate_autonomous_courts'}
 if(kind==='federal'){c.charter.externalPolicy='binding_two_thirds_council_position';c.obligations=['enact_council_external_position'];c.jointPlan.kind='delegate_common_external_position'}
 completeCoalitionRecord(c);
 s.nextCoalitionId=(s.nextCoalitionId||1)+1;s.coalitions.push(c);rememberTreatyCopy(s,treatyDocument(c,'coalition'));return {ok:true,coalition:c};
}
export function ratifyCoalitionCharter(s,leader,members,target,pledges,reference,name=null,kind='defensive'){
 const parties=[leader,...members],f=s.factions[leader];
 if(!f||f.treasury<5||!s.regions.some(r=>r.owner===leader))return {ok:false,reason:'resources'};
 if(!['defensive','offensive','political','confederal','federal'].includes(kind))return {ok:false,reason:'kind'};
 const chosenName=name===null?`${coalitionLabel(kind)} ${s.nextCoalitionId||1}`:normalizeCoalitionName(name);
 if(!chosenName)return {ok:false,reason:'name'};
 const complete=Object.fromEntries(parties.map(id=>[id,id===leader?{policy:f.food<10?'diplomacy':'military',trust:Object.fromEntries(parties.filter(p=>p!==id).map(p=>[p,rel(s,id,p)]))}:pledges[id]]));
 if(parties.some(id=>!complete[id]||!['military','funding','supplies','diplomacy'].includes(complete[id].policy)))return {ok:false,reason:'consent'};
 const contributions=Object.fromEntries(parties.map(id=>[id,{policy:nonMilitaryCharter(kind)?'diplomacy':complete[id].policy,paid:0,supplies:0}]));
 const trust=Object.fromEntries(parties.flatMap((a,i)=>parties.slice(i+1).map(b=>[pair(a,b),Math.round(((complete[a]?.trust?.[b]??rel(s,a,b))+100)/2)])));
 const purpose=coalitionPurpose(kind);
 const c={id:`coalition:${s.nextCoalitionId||1}`,name:chosenName,kind,foundingMembers:[...parties],charter:{purpose,admission:'invitation_and_consent',decision:'independent_members',dues:'contribution_policy',expulsion:'member_majority',dissolution:'two_thirds_member_vote',contributionChanges:'member_majority',separatePeace:militaryCharter(kind)?'permitted_with_notice':'not_applicable',participation:militaryCharter(kind)?'request_and_consent':'member_vote_only'},leader,parties,target,objective:purpose,start:{year:s.year,month:s.month},expiresAt:now(s)+36,status:'active',cohesion:70,trust,contributions,admissions:[],departures:[],motions:[],resolutions:[],separatePeaces:[],obligations:[kind==='political'?'consult_on_target_policy':kind==='offensive'?'consider_campaign_call':'defend_members'],jointPlan:{target,kind:kind==='political'?'coordinate_diplomacy':kind==='offensive'?'coordinate_campaign':'coordinate_defense'},disagreements:[],reference};
 if(kind==='confederal'){c.charter.dues='quarterly_common_reserve';c.charter.quarterlyDues=1;c.charter.commonFund='quarterly_member_levy_and_council_grants';c.reserve=0;c.obligations=['fund_common_reserve','consult_on_target_policy'];c.jointPlan.kind='coordinate_autonomous_courts'}
 if(kind==='federal'){c.charter.externalPolicy='binding_two_thirds_council_position';c.obligations=['enact_council_external_position'];c.jointPlan.kind='delegate_common_external_position'}
 completeCoalitionRecord(c);
 const legal=parties.every(id=>s.factions[id]&&s.regions.some(r=>r.owner===id))&&s.factions[target]&&!parties.some((id,i)=>militaryCharter(kind)&&(activeAgreement(s,id,target,'non_aggression')||neutralityBlocksWar(s,id,target))||parties.slice(i+1).some(other=>war(s,id,other))||s.alliances.some(a=>a.includes(id)&&a.includes(target)))&&!(s.coalitions||[]).some(t=>t.status==='active'&&t.target===target&&t.parties.some(id=>parties.includes(id)));
 f.treasury-=5;s.nextCoalitionId=(s.nextCoalitionId||1)+1;(s.coalitions||=[]).push({...c,status:legal?'active':'not_effective'});
 const paper=treatyDocument(c,'coalition');rememberTreatyCopy(s,paper,[leader],{source:'own_ratification'});return {ok:true,coalition:paper};
}
export function renameCoalition(s,id,actor,name){
 const c=(s.coalitions||[]).find(x=>x.id===id&&x.status==='active');
 if(!c||c.leader!==actor)return {ok:false,reason:'authority'};
 const clean=normalizeCoalitionName(name);
 if(!clean)return {ok:false,reason:'name'};
 c.name=clean;return {ok:true,name:clean};
}
export function admitCoalitionMember(s,id,leader,member,estimateStrength,{consentingPlayer=false}={}){
 const c=(s.coalitions||[]).find(x=>x.id===id&&x.status==='active'&&now(s)<x.expiresAt);
 if(!c||c.leader!==leader||c.parties.length>=5||c.parties.includes(member)||member===c.target||!s.factions[member]||!s.regions.some(r=>r.owner===member)||typeof estimateStrength!=='function')return {ok:false,reason:'members'};
 if(member===s.player&&!consentingPlayer&&leader!==s.player)return {ok:false,reason:'player_decision'};
 if(s.factions[member].treasury<5)return {ok:false,reason:'resources'};
 if(c.parties.some(id=>war(s,id,member))||s.alliances.some(a=>a.includes(member)&&a.includes(c.target))||militaryCharter(c.kind)&&(activeAgreement(s,member,c.target,'non_aggression')||neutralityBlocksWar(s,member,c.target)))return {ok:false,reason:'conflict'};
 if(rel(s,member,leader)<15||rel(s,member,leader)-(100-(s.diplomaticCredibility?.[leader]??100))*.4<15)return {ok:false,reason:'relations'};
 if(!consentingPlayer&&!interestFor(c.kind||'defensive',s,member,c.target,estimateStrength).interested)return {ok:false,reason:'interest'};
 s.factions[member].treasury-=5;c.parties.push(member);c.admissions||=[];c.admissions.push({member,year:s.year,month:s.month,invitedBy:leader});
 const f=s.factions[member];c.contributions[member]={policy:nonMilitaryCharter(c.kind)||consentingPlayer?'diplomacy':f.food<10?'diplomacy':f.treasury>50?'funding':f.food>40?'supplies':'military',paid:0,supplies:0};
 c.trust||={};for(const other of c.parties)if(other!==member)c.trust[pair(other,member)]=Math.round((rel(s,other,member)+100)/2);
 c.cohesion=Math.max(0,c.cohesion-3);
 // Confirmation reaches the joining court and the leader. Other members must
 // learn of the amendment through their own later diplomatic reports.
 rememberTreatyCopy(s,treatyDocument(c,'coalition'),[leader,member]);
 if(c.kind==='offensive'&&war(s,c.leader,c.target))queueCoalitionOffenseCalls(s,c.leader,c.target,member);
 return {ok:true,coalition:c};
}
export function leaveCoalition(s,id,actor){
 const known=knownTreatyDocuments(s,actor,'coalition').find(c=>c.id===id);if(!known)return {ok:false,reason:'unavailable'};
 const c=(s.coalitions||[]).find(c=>c.id===id&&c.status==='active'&&c.parties.includes(actor));
 if(c){c.parties=c.parties.filter(p=>p!==actor);c.departures.push({actor,year:s.year,month:s.month});if(c.leader===actor)c.leader=c.parties[0];if(c.parties.length<3)c.status='dissolved'}
 s.diplomaticCredibility||={};s.diplomaticCredibility[actor]=Math.max(0,(s.diplomaticCredibility[actor]??100)-15);
 const remaining=known.parties.filter(p=>p!==actor),document={...known,parties:remaining,leader:known.leader===actor?remaining[0]:known.leader,status:remaining.length<3?'dissolved':'active',ended:{year:s.year,month:s.month,actor}};
 announceTreatyChange(s,document,actor,{relationPenalty:15,memoryKind:'coalition_departure',memoryWeight:-8,viewers:known.parties});
 s.world.diplomaticKnowledge[actor][id].status='withdrawn';return {ok:true};
}
// Peace remains a bilateral decision. A member that makes peace while its
// partners continue the same war is temporarily excused from a new coalition
// call to arms; other members keep their wars and sovereign decisions.
export function recordCoalitionSeparatePeace(s,member,target){
 for(const c of s.coalitions||[]){
  if(c.status!=='active'||now(s)>=c.expiresAt||c.target!==target||!c.parties.includes(member)||c.charter?.separatePeace!=='permitted_with_notice')continue;
  const fighting=c.parties.filter(id=>id!==member&&war(s,id,target));
  if(!fighting.length)continue;
  const record={member,target,year:s.year,month:s.month,until:now(s)+12,remainingBelligerents:[...fighting]};
  c.separatePeaces||=[];c.separatePeaces.push(record);if(c.separatePeaces.length>30)c.separatePeaces.shift();
  c.cohesion=Math.max(0,c.cohesion-12);
  for(const ally of fighting){const key=pair(member,ally);s.relations[key]=Math.max(-100,rel(s,member,ally)-5);rememberPoliticalEvent(s,ally,member,'coalition_separate_peace',-5)}
 }
}
export function coalitionPeaceExemption(s,c,member,target){
 if(c?.status!=='active'||now(s)>=c.expiresAt||c.target!==target||c.charter?.separatePeace!=='permitted_with_notice')return false;
 return (c.separatePeaces||[]).some(x=>x.member===member&&x.target===target&&Number.isInteger(x.until)&&now(s)<x.until);
}
// A defensive charter asks each member to decide. A declaration against one
// member never changes another sovereign state's war status on its own.
export function queueCoalitionDefenseCalls(s,defender,aggressor){
 s.world.coalitionDefenseCalls||=[];let queued=0;
 for(const c of s.coalitions||[]){
  if(c.status!=='active'||c.kind!=='defensive'||now(s)>=c.expiresAt||c.target!==aggressor||!c.parties.includes(defender))continue;
  for(const member of c.parties){
   if(member===defender||!s.factions[member]||war(s,member,aggressor)||coalitionPeaceExemption(s,c,member,aggressor))continue;
   if(s.world.coalitionDefenseCalls.some(call=>call.coalitionId===c.id&&call.member===member&&call.aggressor===aggressor&&['travelling','awaiting_player'].includes(call.status)))continue;
   const id=s.world.nextCoalitionDefenseCallId||1;s.world.nextCoalitionDefenseCallId=id+1;
   s.world.coalitionDefenseCalls.push({id,coalitionId:c.id,defender,aggressor,member,sent:{year:s.year,month:s.month},arrivesAt:now(s)+2,expiresAt:now(s)+8,status:'travelling'});queued++;
  }
 }
 if(s.world.coalitionDefenseCalls.length>100)s.world.coalitionDefenseCalls=s.world.coalitionDefenseCalls.filter(call=>['travelling','awaiting_player'].includes(call.status)).concat(s.world.coalitionDefenseCalls.filter(call=>!['travelling','awaiting_player'].includes(call.status)).slice(-40));
 return queued;
}
// The leader's declaration creates requests, never automatic wars for the
// other signatories. Each courier can be lost, refused, or accepted later.
export function queueCoalitionOffenseCalls(s,leader,target,onlyMember=null){
 s.world.coalitionDefenseCalls||=[];let queued=0;
 for(const c of s.coalitions||[]){
  if(c.status!=='active'||c.kind!=='offensive'||c.leader!==leader||c.target!==target||now(s)>=c.expiresAt)continue;
  for(const member of c.parties){
   if(member===leader||onlyMember&&member!==onlyMember||!s.factions[member]||war(s,member,target)||coalitionPeaceExemption(s,c,member,target))continue;
   const invitation=c.reference&&(s.world.coalitionInvitations||[]).find(x=>`coalition-letter:${x.id}`===c.reference);
   if(invitation&&c.foundingMembers.includes(member)&&invitation.signedCopies?.[member]?.outcome!=='signed')continue;
   if(s.world.coalitionDefenseCalls.some(call=>call.coalitionId===c.id&&call.member===member&&call.aggressor===target&&['travelling','awaiting_player'].includes(call.status)))continue;
   const id=s.world.nextCoalitionDefenseCallId||1;s.world.nextCoalitionDefenseCallId=id+1;
   s.world.coalitionDefenseCalls.push({id,kind:'offensive',coalitionId:c.id,defender:leader,aggressor:target,member,sent:{year:s.year,month:s.month},arrivesAt:now(s)+2,expiresAt:now(s)+8,status:'travelling'});queued++;
  }
 }
 return queued;
}
const validDefenseCall=(s,call)=>{
 const c=(s.coalitions||[]).find(item=>item.id===call.coalitionId);
 return !!(c&&c.status==='active'&&now(s)<c.expiresAt&&!justSettled(s,call.member,call.aggressor)&&!coalitionPeaceExemption(s,c,call.member,call.aggressor)&&c.parties.includes(call.defender)&&c.parties.includes(call.member)&&c.target===call.aggressor&&s.factions[call.member]&&s.factions[call.aggressor]&&war(s,call.defender,call.aggressor)&&(call.kind==='offensive'?c.kind==='offensive'&&c.leader===call.defender:c.kind==='defensive'));
};
function decideDefenseCall(s,call,accept){
 const c=(s.coalitions||[]).find(item=>item.id===call.coalitionId);
 if(!validDefenseCall(s,call)){call.status='lapsed';return {ok:false,reason:'lapsed'}}
 if(war(s,call.member,call.aggressor)){call.status='already_fighting';return {ok:true,status:call.status}}
 if(accept&&(s.alliances.some(a=>a.includes(call.member)&&a.includes(call.aggressor))||activeAgreement(s,call.member,call.aggressor,'non_aggression')||neutralityBlocksWar(s,call.member,call.aggressor)))return {ok:false,reason:'treaty'};
 call.status=accept?'accepted':'refused';call.decided={year:s.year,month:s.month};
 if(accept){s.wars.push([call.member,call.aggressor]);c.cohesion=Math.min(100,c.cohesion+3)}
 else {c.cohesion=Math.max(0,c.cohesion-6);const key=pair(call.member,call.defender);s.relations[key]=Math.max(-100,rel(s,call.member,call.defender)-4)}
 if(call.member===s.player||call.defender===s.player)s.log.unshift({year:s.year,month:s.month,en:accept?call.kind==='offensive'?`${call.member} joined ${call.defender}'s campaign against ${call.aggressor}.`:`${call.member} joined the defense of ${call.defender} against ${call.aggressor}.`:`${call.member} declined ${call.defender}'s coalition ${call.kind==='offensive'?'campaign':'defense'} request.`,zh:accept?call.kind==='offensive'?`${call.member}加入${call.defender}对${call.aggressor}的战役。`:`${call.member}决定协防${call.defender}，对抗${call.aggressor}。`:`${call.member}拒绝了${call.defender}的联盟${call.kind==='offensive'?'参战':'协防'}请求。`});
 return {ok:true,status:call.status};
}
export function answerCoalitionDefenseCall(s,id,decision){
 const call=(s.world?.coalitionDefenseCalls||[]).find(item=>item.id===id&&item.member===s.player&&item.status==='awaiting_player');
 if(!call||now(s)>=call.expiresAt||!['accept','refuse'].includes(decision))return {ok:false,reason:'unavailable'};
 return decideDefenseCall(s,call,decision==='accept');
}
export function advanceCoalitionDefenseCalls(s){
 for(const call of s.world?.coalitionDefenseCalls||[]){
  if(!['travelling','awaiting_player'].includes(call.status))continue;
  if(!validDefenseCall(s,call)){call.status='lapsed';continue}
  if(call.status==='travelling'&&now(s)>=call.arrivesAt){
   if(call.member===s.player){call.status='awaiting_player';continue}
   const f=s.factions[call.member],relationToDefender=rel(s,call.member,call.defender),policy=(s.coalitions||[]).find(c=>c.id===call.coalitionId)?.contributions?.[call.member]?.policy;
   const willing=relationToDefender>=0&&f.stability>=35&&f.treasury>=8&&f.food>=4&&s.wars.filter(w=>w.includes(call.member)).length<2&&(policy==='military'||relationToDefender>=20);
   decideDefenseCall(s,call,willing&&!s.alliances.some(a=>a.includes(call.member)&&a.includes(call.aggressor))&&!activeAgreement(s,call.member,call.aggressor,'non_aggression')&&!neutralityBlocksWar(s,call.member,call.aggressor));continue;
  }
  if(call.status==='awaiting_player'&&now(s)>=call.expiresAt)decideDefenseCall(s,call,false);
 }
 return s;
}
export function advanceCoalitions(s){
 for(const c of s.coalitions||[]){
  if(c.status!=='active')continue;
  if(now(s)>=c.expiresAt||!s.factions[c.target]){c.status='expired';continue}
  c.parties=c.parties.filter(id=>s.factions[id]);if(c.parties.length<3){c.status='dissolved';continue}if(!c.parties.includes(c.leader))c.leader=c.parties[0];
  c.trust||={};const scores=[];for(let i=0;i<c.parties.length;i++)for(let j=i+1;j<c.parties.length;j++){const a=c.parties[i],b=c.parties[j],relation=rel(s,a,b);scores.push(relation);c.trust[pair(a,b)]=Math.round((relation+100)/2)}
  const average=scores.reduce((a,b)=>a+b,0)/Math.max(1,scores.length);
  c.cohesion=Math.max(0,Math.min(100,Math.round(c.cohesion+(average<0?-3:average>30?1:0))));
  c.disagreements=[...(average<0?['rival_members']:[]),...((c.separatePeaces||[]).some(x=>now(s)<x.until)?['separate_peace']:[])];
  if(c.cohesion<15){c.status='fractured';continue}
  if(c.kind==='confederal'&&s.month%3===0&&c.lastDuesAt!==now(s)){
   c.lastDuesAt=now(s);c.reserve||=0;
   const rate=c.charter.quarterlyDues??1;
   for(const member of c.parties){
    const f=s.factions[member],signed=!c.reference||member===c.leader||knownTreatyDocuments(s,member,'coalition').some(p=>p.id===c.id&&p.type==='confederal');
    if(!rate||c.reserve+rate>60||!f||f.treasury-rate<10||!signed)continue;
    f.treasury-=rate;c.reserve+=rate;
    if(c.contributions?.[member])c.contributions[member].paid=(c.contributions[member].paid||0)+rate;
   }
  }
 }
 // Each member executes the charter it has received, even while another
 // court's withdrawal remains in transit.
 if(s.month%3===0)for(const actor of Object.keys(s.factions))for(const known of knownTreatyDocuments(s,actor,'coalition')){
  if(actor===known.leader)continue;
  const c=(s.coalitions||[]).find(t=>t.id===known.id&&(!known.reference||t.reference===known.reference)),f=s.factions[actor],leader=s.factions[known.leader],p=s.world.diplomaticKnowledge?.[actor]?.[known.id]?.contributions?.[actor];
  if(!f||!p)continue;
  if(p.policy==='funding'&&f.treasury>35){f.treasury--;p.paid++;if(leader)leader.treasury++;if(c?.contributions?.[actor])c.contributions[actor].paid=p.paid}
  else if(p.policy==='supplies'&&f.food>25){f.food-=2;p.supplies=(p.supplies||0)+2;if(leader)leader.food+=2;if(c?.contributions?.[actor])c.contributions[actor].supplies=p.supplies}
  else if(p.policy==='diplomacy'){const k=pair(actor,known.leader);s.relations[k]=Math.min(100,rel(s,actor,known.leader)+1)}
 }
 advanceCoalitionDefenseCalls(s);
}

// Members pursuing a military contribution retain their own armies and
// information. The shared threat only affects which known enemy they weigh
// first; it does not give the coalition control over their orders.
export function coalitionMilitaryObjective(s,actor){
 const c=knownTreatyDocuments(s,actor,'coalition').find(c=>!nonMilitaryCharter(c.type)&&c.contributions?.[actor]?.policy==='military'&&war(s,actor,c.target));
 return c?.target||null;
}
