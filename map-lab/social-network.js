import {visiblePersonalRelationships} from './character-ui.js?v=world-main-merge-1';
import {localContactQuote,offerLocalContact} from '../local-polities.js';
import {renderNeighborIntroduction} from './neighbor-introduction-ui.js';
import {councilIntroduction,councilVisitResult,isCouncilInvite} from '../local-court-visits.js';
import {gatheringActivityResult} from '../dynastic-social-occasions.js';
import {visiblePersonName,isDeliveredReport} from '../person-knowledge.js?v=world-main-merge-1';
import {campaignYear,campaignDate} from '../campaign-date.js?v=world-main-merge-1';
import {knownTreatyDocuments} from '../treaty-observation.js?v=treaty-observation-1';
import {reportedDiplomacy} from '../diplomatic-knowledge.js?v=world-main-merge-1';
import {EPITHETS,witnessedTitles} from '../legend.js?v=world-main-merge-1';
import {FACTIONS} from '../data.js?v=world-main-merge-1';

// Build the overview from the same viewer-filtered records as person dossiers.
// In particular, foreign live trust and unobserved meetings never enter it.
export function visibleSocialLinks(state){
 const viewer=state.player,links=[];
 for(const person of Object.values(state.world?.characters||{})){
  if(person.faction!==viewer||person.missing)continue;
  for(const row of visiblePersonalRelationships(state,person.id,true)){
   if(row.kind==='own'&&person.id>row.other)continue;
   if(!visiblePersonName(state,viewer,person.id)||!visiblePersonName(state,viewer,row.other))continue;
   links.push({from:person.id,to:row.other,...row});
  }
 }
 return links.sort((a,b)=>a.kind===b.kind?(a.kind==='contact'?(b.year*12+b.month)-(a.year*12+a.month):b.trust-a.trust):a.kind==='own'?-1:1);
}

export function visiblePublicWorks(state){
 const viewer=state.player;
 return (state.world?.cursus?.proposals||[]).filter(row=>{
  if(row.actor!==viewer||row.kind!=='public_works'||row.status!=='implemented'||row.workTeam?.venue!=='roma'||!row.completed)return false;
  return [row.workTeam.sponsor?.id,row.workTeam.administrator?.id].every(id=>{
   const p=state.world.characters[id];
   return p?.faction===viewer&&!p.missing&&visiblePersonName(state,viewer,id);
  });
 }).map(row=>({
  from:row.workTeam.sponsor.id,to:row.workTeam.administrator.id,venue:row.workTeam.venue,
  month:row.completed.month,year:row.completed.year
 })).reverse();
}

export function visiblePoliticalLinks(state){
 return knownTreatyDocuments(state,state.player).filter(paper=>paper.parties?.includes(state.player)&&paper.parties.length>=2).map(paper=>({id:paper.id,kind:paper.kind,type:paper.type,parties:[...paper.parties],year:paper.year,month:paper.month}));
}

// A foreign tie is only a dated report in the viewer's own knowledge ledger.
export function visibleForeignPoliticalLinks(state){
 return reportedDiplomacy(state,state.player).filter(report=>!report.participantCopy&&['war','alliance','coalition','agreement','organization'].includes(report.kind)&&['active','ended'].includes(report.status)&&report.parties.length>=2&&!report.parties.includes(state.player)&&report.parties.every(id=>!!FACTIONS[id])&&Number.isInteger(report.year)&&Number.isInteger(report.month)&&isDeliveredReport(state,report)).map(report=>({id:report.id,kind:report.kind,type:report.type,parties:[...report.parties],status:report.status,year:report.year,month:report.month})).sort((a,b)=>b.year*12+b.month-(a.year*12+a.month)||String(a.id).localeCompare(String(b.id)));
}

export function visibleContactExperiences(state){
 const viewer=state.player;
 const recorded=value=>Number.isFinite(value)?Math.max(0,Math.min(100,Math.round(value))):null;
 return (state.world?.cursus?.contacts||[]).filter(contact=>contact.actor===viewer&&contact.status==='open'&&visiblePersonName(state,viewer,contact.id)).map(contact=>{
  const relationship=contact.relationship||{},metrics={
   familiarity:recorded(relationship.familiarity),trust:recorded(relationship.trust??contact.trust),respect:recorded(relationship.respect),
   rivalry:recorded(relationship.rivalry),professional:recorded(relationship.professional),alignment:recorded(relationship.alignment),
   obligation:recorded(relationship.obligation),familyObligation:recorded(relationship.familyObligation),sympathy:recorded(relationship.diplomaticSympathy),strain:recorded(relationship.grievances)
  };
  return {id:contact.id,target:contact.target,metrics,sympathy:metrics.sympathy??0,strain:metrics.strain??0};
 }).filter(row=>Object.values(row.metrics).some(value=>value!==null));
}

const banquetChoices={
 speak_host:['Spoke with the host','与主人交谈'],meet_guest:['Met a guest','结识宾客'],
 discuss_issue:['Discussed public affairs','商议政务'],join_activity:['Joined the activity','参加活动'],
 leave_early:['Left early','提前离席'],no_reply:['No response at the gathering','宴席期间未作答']
};
const gatheringStatus={
 scheduled:['Scheduled','已安排'],held:['Held','已举行'],missed:['Missed','未能举行'],
 awaiting_choice:['In progress · reply in your mailbox','宴会进行中 · 请在信箱答复'],completed:['Completed','已结束']
};

// The letter supplies the announced names. Only the eventual guest list can
// confirm who attended. A scheduled appointment never forecasts attendance.
function householdRecord(state,event,letter,followUps){
 const context=letter.context;
 if(context?.kind!=='banquet'||context.foreign||!event.venueId||context.venueId!==event.venueId)return null;
 const venue=state.mail.venues?.[event.venueId];
 if(!venue||venue.territoryId!==event.venue||venue.hostId!==event.hostId)return null;
 const completed=event.status==='completed',present=completed||event.status==='awaiting_choice';
 const invited=event.privateMeeting?[]:(context.guestIds||[]).filter(id=>id!==event.participantId&&id!==event.hostId);
 const guests=[...new Set(invited)].flatMap(id=>{
  const name=visiblePersonName(state,state.player,id);
  return name?[{id,name:[...name],attended:present&&event.attendees?.includes(id)===true}]:[];
 });
 const choice=completed&&Object.hasOwn(banquetChoices,event.choice)?event.choice:null;
 const target=event.outcome?.targetId;
 const recipient=choice&&choice!=='no_reply'&&(target===event.hostId||guests.some(g=>g.id===target&&g.attended))?target:null;
 return {place:venue.name,guests,choice,recipient,trust:recipient&&Number.isFinite(event.outcome?.trust)?event.outcome.trust:null,
  followUp:completed&&followUps.has(event.id),gift:letter.responses?.some(row=>row.choice==='send_gift')===true};
}

// A ratification is correspondence, not a face-to-face encounter. Draw
// exclusively from the exchanged copies, never today's leadership or trust.
export function visiblePeaceSignatures(state){
 const viewer=state.player,now=state.year*12+state.month;
 return (state.world?.restitutionConferences||[]).flatMap(c=>{
  const date=c.resolved,reply=c.responses?.[c.opponent];
  if(c.status!=='concluded'||(viewer!==c.proposer&&viewer!==c.opponent)||
     !Number.isInteger(date?.year)||!Number.isInteger(date.month)||date.month<1||date.month>12||
     date.year*12+date.month>now||reply?.decision!=='accept'||reply.phase!=='done')return [];
  const names=[c.issuer,c.endorsement,reply.negotiator].map(seal=>seal?.name?[...seal.name]:null);
  if(!names.some(Boolean))return [];
  return [{id:c.id,year:date.year,month:date.month,proposer:c.proposer,opponent:c.opponent,names}];
 });
}

function appendPeaceSignatures(root,state,zh){
 const rows=visiblePeaceSignatures(state);
 if(!rows.length)return;
 const section=document.createElement('section'),title=document.createElement('strong');
 section.className='help-list social-network-group';
 title.textContent=zh?'领土和约签署记录':'TERRITORIAL PEACE SIGNATURES';
 const note=document.createElement('p');
 note.textContent=zh?'这里记录双方交换的签名。签署和约不等于亲自会面，继任者不会继承当事人的记忆。':
  'These signatures were exchanged by letter. They establish no personal meeting, and successors do not inherit the memory.';
 section.append(title,note);
 const i=zh?1:0,court=id=>FACTIONS[id]?.short?.[i]||id;
 const roles=zh?['提议人','联署人','接受方签署人']:['Proposed by','Co-signed by','Accepted by'];
 for(const row of rows){
  const entry=document.createElement('details'),summary=document.createElement('summary');
  entry.dataset.peaceSignatures=row.id;
  summary.textContent=campaignDate(row.month,row.year,zh?'zh':'en')+' · '+court(row.proposer)+' / '+court(row.opponent);
  entry.append(summary);
  row.names.forEach((name,n)=>{
   if(!name)return;
   const line=document.createElement('p');
   line.textContent=roles[n]+' · '+name[i];
   entry.append(line);
  });
  section.append(entry);
 }
 root.append(section);
}

export function visibleReputations(state){
 const viewer=state.player,rows=[];
 for(const id of Object.keys(state.world?.legend?.reputations||{})){
  if(!visiblePersonName(state,viewer,id))continue;
  for(const {claim,actions} of witnessedTitles(state,id,viewer)){
   rows.push({id,key:claim.key,year:claim.year,month:claim.month,contested:!!claim.contested,
    actions:actions.map(a=>({year:a.year,month:a.month,detail:Array.isArray(a.detail)?[...a.detail]:null}))});
  }
 }
 return rows.sort((a,b)=>b.year*12+b.month-(a.year*12+a.month)||a.id.localeCompare(b.id));
}

function appendReputations(root,state,zh,name,onPerson){
 const records=visibleReputations(state);
 if(!records.length)return;
 const section=document.createElement('section'),heading=document.createElement('strong');
 section.className='help-list social-network-group';heading.textContent=zh?'本方见证的声誉':'REPUTATIONS WITNESSED BY OUR COURT';
 section.append(heading);
 const lang=zh?'zh':'en',index=zh?1:0;
 for(const row of records){
  const details=document.createElement('details'),summary=document.createElement('summary');
  details.dataset.reputation=row.key;
  const date=campaignDate(row.month,row.year,lang);
  summary.textContent=[name(row.id),EPITHETS[row.key].name[index],date,row.contested?(zh?'有争议':'contested'):''].filter(Boolean).join(' · ');
  details.append(summary);
  for(const action of row.actions){
   const line=document.createElement('p');
   line.textContent=campaignDate(action.month,action.year,lang)+' · '+(action.detail?.[index]||(zh?'本方见证的公开行动':'Witnessed public action'));
   details.append(line);
  }
  const link=document.createElement('button');link.type='button';link.className='identity-focus-map';link.textContent=name(row.id);link.onclick=()=>onPerson(row.id);
  details.append(link);section.append(details);
 }
 root.append(section);
}

// Only invitations received by this court can appear on its social calendar.
// Older saves have no event metadata beyond the linked letter, so retain that
// letter as the dated record rather than inferring unseen guests or intentions.
export function visibleGatherings(state){
 const letters=new Map((state.mail?.messages||[]).filter(m=>m.recipient===state.player&&m.delivery==='received').map(m=>[m.id,m]));
 const followUps=new Set([...letters.values()].filter(m=>m.context?.kind==='banquet_followup').map(m=>m.context.eventId));
 return (state.mail?.events||[]).filter(e=>e.id===`invitation:${e.letterId}`&&Object.hasOwn(gatheringStatus,e.status)&&Number.isInteger(e.date)&&(e.status==='scheduled'||e.date<=state.year*12+state.month)&&state.regions?.some(r=>r.id===e.venue)&&letters.has(e.letterId)).map(e=>{
  const letter=letters.get(e.letterId),year=Math.floor((e.date-1)/12),month=e.date-year*12;
  const household=householdRecord(state,e,letter,followUps);
  const announced=!e.privateMeeting&&Array.isArray(letter.context?.courtGuests)?letter.context.courtGuests:[];
  const heldPublic=e.status==='held'&&!e.privateMeeting;
  const seat=isCouncilInvite(letter)&&state.regions.find(r=>r.id===e.venue)?.localEntities?.find(site=>site.id===letter.senderFaction);
  const courtGuests=household?.guests??announced.filter(row=>row&&typeof row.id==='string'&&Array.isArray(row.name)&&row.name.length===2).map(row=>({id:row.id,name:[...row.name],attended:e.status==='held'&&(e.attendedCourtGuests||[]).includes(row.id)}));
  return {...(household?{household,localVenue:household.place}:{}),id:e.id,hostId:e.hostId,guestId:e.guestId,participantId:e.participantId,venue:e.venue,status:e.status,year,month,reason:letter.subject,gatheringKind:e.gatheringKind||letter.context?.gatheringKind||null,activity:letter.context?.activity||null,privateMeeting:!!e.privateMeeting,representative:!!e.representative,representativeName:e.representativeName||null,introducedFamilyGuests:Array.isArray(e.introducedFamilyGuests)?[...e.introducedFamilyGuests]:[],introducedOfficialId:e.status==='held'&&e.introducedOfficialId===letter.context?.appointeeId?e.introducedOfficialId:null,
   ...(seat?{localHost:letter.senderName,localVenue:letter.context.seatName,coordinates:[...seat.coordinates],councilChoice:e.councilChoice,referral:councilIntroduction(state,e.id,state.player)}:{}),
   completedFamilyOccasion:e.status==='held'&&e.completedFamilyOccasion===letter.context?.gatheringKind?e.completedFamilyOccasion:null,
   completedProvincialVisit:e.status==='held'&&letter.context?.gatheringKind==='provincial_visit'&&e.completedProvincialVisit===true,
   militaryCeremonyHeld:heldPublic&&letter.context?.gatheringKind==='military_ceremony'?e.militaryCeremonyHeld:undefined,
   festivalHeld:heldPublic&&letter.context?.gatheringKind==='religious_festival'?e.festivalHeld:undefined,
   tradeDiscussionHeld:heldPublic&&letter.context?.gatheringKind==='merchant_audience'?e.tradeDiscussionHeld:undefined,
   honoreeName:letter.context?.gatheringKind==='funeral'&&Array.isArray(letter.context.honoreeName)?[...letter.context.honoreeName]:null,courtGuests};
 }).sort((a,b)=>b.year*12+b.month-(a.year*12+a.month));
}

function renderPetition(article,event,site,{state,language,refresh}){
 if(!['city_state','microstate','tribe'].includes(site.type))return;
 const zh=language==='zh',actor=state.player;
 const received=state.mail.messages.find(m=>m.recipient===actor&&m.delivery==='received'&&
  m.context?.kind==='local_contact_result'&&m.context.introduction===event.id&&m.context.polityId===site.id);
 const p=document.createElement('p');p.className='introduction-petition';article.append(p);
 if(received){
  const reply=received.context;
  p.textContent=reply.interrupted?(zh?'转交中断，未获通行权。':'Delivery interrupted. No permission granted.'):
   reply.accepted?(zh?'当时获准在该据点通行24个月。不含所在国的军事通行权。':'The council granted 24 months of site access. National military passage was excluded.'):
    (zh?'议事会拒绝了通行请求。':'The council declined the petition.');
  return;
 }
 if(site.pending?.actor===actor&&site.pending.introduction===event.id){
  p.textContent=zh?`通行请求已转交，剩余 ${site.pending.remaining} 个月。`:`Petition in transit, ${site.pending.remaining} months left.`;
  return;
 }
 const quote=localContactQuote(state,site.id,actor,'access',event.id);
 if(!quote.ok){
  p.textContent=quote.reason==='resources'?(zh?'转交请求需要8国库。':'The petition costs 8 treasury.'):
   (zh?'目前无法经原介绍人转交通行请求。':'A petition through this officer is unavailable.');
  return;
 }
 p.textContent=zh?'原介绍人可代为转交一次据点通行请求。两个月后由当地决定，旅费不退。':'The officer can forward one petition for site access. The local council decides in two months. Travel costs are spent either way.';
 const button=document.createElement('button');button.type='button';button.className='petition-send';
 button.textContent=zh?'请介绍人转交 · 8国库':'FORWARD PETITION · 8 TREASURY';
 p.append(button);
 button.onclick=()=>{
  const confirm=document.createElement('button');confirm.type='button';confirm.className='petition-confirm';
  confirm.textContent=zh?'确认花费8国库':'CONFIRM 8 TREASURY';
  button.replaceWith(confirm);
  confirm.onclick=()=>{offerLocalContact(state,site.id,actor,'access',event.id);refresh()};
 };
}

function renderCouncilLetter(article,event,{state,language,onVenue,refresh}){
 const zh=language==='zh',r=event.referral,i=zh?1:0;
 const p=document.createElement('p');p.className='council-letter';
 const scope=r.role==='steward'?(zh?'村庄、城镇、城邦或小政权':'villages, towns, city-states or microstates'):
   (zh?'部落、地方强人、城邦或小政权':'tribes, strongmen, city-states or microstates');
 const lastMonth=r.expires-1,finalYear=Math.floor((lastMonth-1)/12);
 const end=campaignDate(lastMonth-finalYear*12,finalYear,language);
 const pledge=r.role==='steward'?(zh?'贸易和采购':'trade and purchases'):(zh?'通行':'passage');
 p.textContent=zh?`已收到宴后回函 · ${r.name[i]}可引荐${scope}。`:`Signed follow-up received · ${r.name[i]} offered introductions to ${scope}.`;
 article.append(p);
 p.append(zh?` 席间承诺支持${pledge}提案至${end}。`:` At the supper they pledged support for ${pledge} through ${end}.`);
 const mission=state.world.neighborIntroductions?.find(m=>m.actor===state.player&&m.councilEvent===event.id);
 if(mission){
  const target=state.regions.find(x=>x.id===mission.destination);
  const found=mission.status==='complete'&&target?.localEntities?.find(x=>x.id===mission.found);
  const status={pending:[`Messenger en route, ${mission.remaining} months left`,`在途，剩余 ${mission.remaining} 个月`],
   complete:['Introduced','已引荐'],no_reply:['No usable reply','未收到可用回信'],no_finding:['No new contact','未找到新的联系']};
  const button=document.createElement('button');button.type='button';button.className='identity-focus-map council-destination';
  button.textContent=[target?.name?.[i],status[mission.status]?.[i],found?.name?.[i]].filter(Boolean).join(' · ');
  button.onclick=()=>onVenue?.(mission.destination);
  article.append(button);
  if(found)renderPetition(article,event,found,{state,language,refresh});
  return;
 }
 const last=r.expires-3,year=Math.floor((last-1)/12),date=campaignDate(last-year*12,year,language);
 if(last<state.year*12+state.month){
  p.append(zh?' 已过最迟派遣日期。':' The dispatch window has closed.');
  return;
 }
 p.append(zh?` 最迟派遣日期为${date}。`:` Send by ${date}.`);
 renderNeighborIntroduction({state,language,actor:state.player,sourceId:r.source,councilEvent:event.id,panel:article,refresh});
}

export function renderSocialNetwork({root,state,language,onPerson,onFaction,onVenue,refresh}){
 const zh=language==='zh',links=visibleSocialLinks(state),name=id=>visiblePersonName(state,state.player,id)?.[zh?1:0]||(zh?'姓名未记录':'Unrecorded name');
 const projects=visiblePublicWorks(state);
 root.replaceChildren();
 const note=document.createElement('p');note.className='battle-note';note.textContent=zh?'本方人物间显示内部记录的信任；跨国连线只显示已送达的个人会面，不代表外国人物现在的立场。':'Own-court links show recorded trust. Foreign links show only delivered personal meetings, not a foreign person’s current stance.';root.append(note);
 for(const [kind,title,empty] of [['own',zh?'本方人物关系':'OWN COURT RELATIONSHIPS',zh?'暂无可见的本方个人关系。':'No own-court relationships are visible.'],['contact',zh?'跨国个人联系':'INTERNATIONAL PERSONAL CONTACTS',zh?'暂无已送达的跨国会面记录。':'No delivered international meetings are recorded.']]){
  const section=document.createElement('section');section.className='help-list social-network-group';const heading=document.createElement('strong');heading.textContent=title;section.append(heading);
  const rows=links.filter(link=>link.kind===kind);
  if(!rows.length){const p=document.createElement('p');p.textContent=empty;section.append(p)}
  for(const link of rows){
   const p=document.createElement('p'),from=document.createElement('button'),to=document.createElement('button');
   from.type=to.type='button';from.className=to.className='identity-focus-map';from.textContent=name(link.from);to.textContent=name(link.to);
   from.onclick=()=>onPerson(link.from);to.onclick=()=>onPerson(link.to);
   p.append(from,document.createTextNode(' ↔ '),to,document.createTextNode(kind==='own'?(zh?` · 内部信任 ${link.trust}`:` · recorded trust ${link.trust}`):(zh?` · 会面 ${link.month}/${campaignYear(link.year)} · 联系加成 ${link.credit}/10`:` · met ${link.month}/${campaignYear(link.year)} · contact credit ${link.credit}/10`)));
   if(link.privateAsylum){
    const text=link.protectionRemembered
     ?(zh?'受庇护者记得对方曾签署庇护信。':'The guest remembered who signed the offer of protection.')
     :(zh?'庇护期间的私人会面。':'Private audience under asylum.');
    p.append(document.createTextNode(' · '+text+(zh?' 原宫廷未参与。':' The former court did not participate.')));
   }
   if(kind==='own'){
    const project=projects.find(item=>(item.from===link.from&&item.to===link.to)||(item.to===link.from&&item.from===link.to));
    if(project){
     const cooperation=state.world.personalRelations[[link.from,link.to].sort().join(':')]?.professional||0;
     const site=document.createElement('button');
     site.type='button';site.className='identity-focus-map public-works-venue';
     site.textContent=(zh?'罗马公共工程':'Public works in Rome')+' · '+campaignDate(project.month,project.year,language);
     site.onclick=()=>onVenue?.(project.venue);
     p.append(document.createTextNode(zh?` · 专业合作 ${cooperation} · `:` · professional cooperation ${cooperation} · `),site);
    }
   }
   section.append(p);
  }
  root.append(section);
 }
 const experiences=visibleContactExperiences(state);
 if(experiences.length){
  const section=document.createElement('section');section.className='help-list social-network-group';
  const heading=document.createElement('strong');heading.textContent=zh?'有记录的跨国交往':'RECORDED FOREIGN CONTACT EXPERIENCES';section.append(heading);
  const explanation=document.createElement('p');explanation.textContent=zh?'这是本方留存的联系档案，来自已建立的接触、回信、会面和失约；可能过时，不代表对方当前的秘密想法。':'This is our recorded contact profile from established contact, replies, meetings and missed promises. It may be stale and does not reveal the other court’s present private thoughts.';section.append(explanation);
  const dimensions=[['familiarity','familiarity','熟悉度'],['trust','trust','信任'],['respect','respect','尊重'],['rivalry','rivalry','竞争'],['professional','professional cooperation','专业合作'],['alignment','political alignment','政治立场'],['obligation','personal obligation','个人义务'],['familyObligation','family obligation','家族义务'],['sympathy','diplomatic sympathy','外交好感'],['strain','missed-promise strain','失约压力']];
  for(const row of experiences){
   const line=document.createElement('p'),button=document.createElement('button');button.type='button';button.className='identity-focus-map';button.textContent=name(row.id);button.onclick=()=>onPerson(row.id);
   line.append(button,document.createTextNode(dimensions.filter(([key])=>row.metrics[key]!==null).map(([key,en,cn])=>` · ${zh?cn:en} ${row.metrics[key]}`).join('')));section.append(line);
  }
  root.append(section);
 }
 const political=document.createElement('section');political.className='help-list social-network-group';const politicalHeading=document.createElement('strong');politicalHeading.textContent=zh?'本方持有的政治协定':'POLITICAL COMMITMENTS HELD BY YOUR COURT';political.append(politicalHeading);
 const commitments=visiblePoliticalLinks(state),types={war:['War','战争'],alliance:['Alliance','同盟'],coalition:['Coalition','联盟'],commercial:['Commercial league','商业联盟'],cultural:['Cultural league','文化联盟'],organization:['Organization','组织'],trade:['Trade agreement','贸易条约'],non_aggression:['Non-aggression agreement','互不侵犯条约'],military_access:['Military access','军事通行'],protectorate:['Protectorate','保护关系'],client_kingdom:['Client kingdom','附属王国'],puppet_government:['Puppet court charter','傀儡宫廷特许状']};
 if(!commitments.length){const p=document.createElement('p');p.textContent=zh?'暂无本方持有的有效政治协定副本。':'No active political commitment is held by your court.';political.append(p)}
 for(const paper of commitments){const p=document.createElement('p'),label=types[paper.type]||types[paper.kind]||[paper.type||paper.kind,paper.type||paper.kind];p.append(document.createTextNode((zh?label[1]:label[0])+' · '));for(const [index,id] of paper.parties.entries()){if(index)p.append(document.createTextNode(' ↔ '));const button=document.createElement('button');button.type='button';button.className='identity-focus-map';button.textContent=FACTIONS[id]?.short?.[zh?1:0]||id;button.onclick=()=>onFaction(id);p.append(button)}if(Number.isInteger(paper.year)&&Number.isInteger(paper.month))p.append(document.createTextNode(` · ${paper.month}/${campaignYear(paper.year)}`));political.append(p)}
 root.append(political);
 appendPeaceSignatures(root,state,zh);

 const foreign=document.createElement('section');foreign.className='help-list social-network-group';const foreignHeading=document.createElement('strong');foreignHeading.textContent=zh?'已报告的外国政治关系':'REPORTED FOREIGN POLITICAL TIES';foreign.append(foreignHeading);
 const caution=document.createElement('p');caution.textContent=zh?'以下仅为本方收到报告时的情况，可能已经变化；未报告的关系仍未知。':'These are dated reports held by our court, not proof of current foreign commitments. Unreported ties remain unknown.';foreign.append(caution);
 const reported=visibleForeignPoliticalLinks(state);
 if(!reported.length){const p=document.createElement('p');p.textContent=zh?'暂无第三方政治关系报告。':'No third-party political ties have been reported.';foreign.append(p)}
 for(const link of reported){const p=document.createElement('p'),label=types[link.type]||types[link.kind]||[link.type||link.kind,link.type||link.kind];p.append(document.createTextNode(`${label[zh?1:0]} · ${link.status==='active'?(zh?'报告为有效':'reported active'):(zh?'报告已结束':'reported ended')} · ${link.month}/${campaignYear(link.year)} · `));for(const [index,id] of link.parties.entries()){if(index)p.append(document.createTextNode(' ↔ '));const button=document.createElement('button');button.type='button';button.className='identity-focus-map';button.textContent=FACTIONS[id].short[zh?1:0];button.onclick=()=>onFaction(id);p.append(button)}foreign.append(p)}
 root.append(foreign);

 appendReputations(root,state,zh,name,onPerson);
 const calendar=document.createElement('section');calendar.className='help-list social-network-group social-calendar';const calendarHeading=document.createElement('strong');calendarHeading.textContent=zh?'聚会日程与记录':'GATHERING CALENDAR';calendar.append(calendarHeading);
 const gatherings=visibleGatherings(state);
 if(!gatherings.length){const p=document.createElement('p');p.textContent=zh?'尚无本方已收到邀请所安排的聚会。':'No gathering from an invitation received by your court is recorded.';calendar.append(p)}
 for(const event of gatherings){
  const article=document.createElement('article');article.className='social-gathering';article.dataset.gathering=event.id;
  const place=state.regions.find(r=>r.id===event.venue),person=id=>{const button=document.createElement('button');button.type='button';button.className='identity-focus-map';button.textContent=name(id);button.onclick=()=>onPerson(id);return button};
  const heading=document.createElement('p');heading.append(document.createTextNode(`${campaignDate(event.month,event.year,language)} · ${gatheringStatus[event.status][zh?1:0]} · `));const venue=document.createElement('button');venue.type='button';venue.className='identity-focus-map';venue.textContent=event.localVenue?.[zh?1:0]||place?.name?.[zh?1:0]||event.venue;venue.onclick=()=>onVenue?.(event.venue);heading.append(venue);article.append(heading);
  const reason=document.createElement('p');reason.textContent=(zh?'缘由：':'Reason: ')+(event.reason?.[zh?1:0]|| (zh?'邀请':'Invitation'));article.append(reason);
  const attendees=document.createElement('p');attendees.append(document.createTextNode(zh?'主人：':'Host: '),event.localHost?document.createTextNode(event.localHost[zh?1:0]):person(event.hostId),document.createTextNode(zh?' · 受邀者：':' · Invited: '),person(event.guestId));if(event.representative&&event.participantId!==event.guestId)attendees.append(document.createTextNode(zh?' · 代表：':' · Delegate: '),person(event.participantId));article.append(attendees);
  if(event.courtGuests.length){const guests=document.createElement('p');guests.append(document.createTextNode(zh?'其他具名宾客：':'Other named guests: '));for(const [index,row] of event.courtGuests.entries()){if(index)guests.append(document.createTextNode(zh?'、':', '));guests.append(document.createTextNode(row.name[zh?1:0]));if(event.status!=='scheduled')guests.append(document.createTextNode(row.attended?(zh?'（到场）':' (attended)'):(zh?'（未到场）':' (absent)')));if(event.introducedFamilyGuests.includes(row.id))guests.append(document.createTextNode(zh?'（已引见亲属）':' (introduced relative)'));if(event.introducedOfficialId===row.id)guests.append(document.createTextNode(zh?'（已引见官员）':' (introduced official)'))}article.append(guests)}
  const mode=document.createElement('p');mode.textContent=event.privateMeeting?(zh?'活动：私下会谈':'Activity: private conversation'):event.activity?(zh?'活动：':'Activity: ')+(event.activity[zh?1:0]||''):event.representative?(zh?'活动：代表出席与会面':'Activity: delegated attendance and meeting'):(zh?'活动：亲自出席与会面':'Activity: personal attendance and meeting');article.append(mode);
  if(event.household){
   const {gift,choice,recipient,trust,followUp}=event.household;
   const notes=[];
   if(gift)notes.push(zh?'已赠礼 · 支出 2 国库':'Gift sent · 2 treasury spent');
   if(choice)notes.push(banquetChoices[choice][zh?1:0]);
   if(recipient)notes.push(name(recipient));
   if(trust!==null)notes.push((zh?'本次信任变化 ':'Trust change ')+(trust>0?'+':'')+trust);
   if(followUp)notes.push(zh?'宴后致意已送达':'Follow-up received');
   if(notes.length){const result=document.createElement('p');result.className='banquet-record';result.textContent=notes.join(' · ');article.append(result)}
  }
  if(event.completedFamilyOccasion){const result=document.createElement('p');result.textContent=event.completedFamilyOccasion==='wedding'?(zh?'婚礼致贺已举行。':'Wedding greetings took place.'):(zh?`为${event.honoreeName?.[1]||'逝者'}举行悼念。`:`A memorial for ${event.honoreeName?.[0]||'the deceased'} was held.`);article.append(result)}
  if(event.completedProvincialVisit){const result=document.createElement('p');result.textContent=zh?'与任职的地方行政官共同巡视已完成。':'The visit with the appointed theater administrator took place.';article.append(result)}
  const outcome=councilVisitResult(event)||gatheringActivityResult(event);
  if(event.referral)renderCouncilLetter(article,event,{state,language,onVenue,refresh});
  else if(outcome){
   const result=document.createElement('p');
   result.textContent=outcome[zh?1:0];
   article.append(result);
  }
  if(event.status==='scheduled'){const travel=document.createElement('p');travel.textContent=event.localHost?(zh?'已安排旅程。来宾须在约定月份身处当地且能出席。':'Travel arranged. The visitor must be present and available in the appointed month.'):zh?'出行要求：人物须在约定月份抵达该战区，且未失联、生病、旅行或随军行军；接受邀请不会自动移动人物。':'Travel: participants must reach this theater by the appointed month and be available; accepting does not move anyone automatically.';article.append(travel)}
  calendar.append(article);
 }
 root.append(calendar);
}
