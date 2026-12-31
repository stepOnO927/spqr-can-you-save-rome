import {observeOwnBilateralWar,coalitionTypeLabel} from './treaty-observation.js?v=treaty-observation-1';
import {ROUTES,FACTIONS} from './data.js?v=world-main-merge-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';

// Public announcements are learned by participants and adjacent observers.
// Snapshots are not live links: an observer who loses contact keeps old news.
export function initializeDiplomaticKnowledge(s){s.world.diplomaticKnowledge||={};return s}
function hasContact(s,viewer,parties){
 if(parties.includes(viewer))return true;
 const owned=new Set(s.regions.filter(r=>r.owner===viewer).map(r=>r.id));
 return ROUTES.some(([a,b])=>owned.has(a)&&parties.includes(reportedControl(s,viewer,b)?.owner)||owned.has(b)&&parties.includes(reportedControl(s,viewer,a)?.owner));
}
function currentDocuments(s,viewer){
 const result=[];
 for(const war of s.wars||[]){const parties=war.slice(0,2);if(parties.length===2)result.push({id:'war:'+parties.slice().sort().join('|'),kind:'war',type:'war',parties})}
 for(const pair of s.alliances||[]){const parties=pair.slice(0,2),id='alliance:'+parties.slice().sort().join('|');result.push({id,kind:'alliance',type:'full',parties})}
 for(const t of s.agreements||[])if(t.status==='active'&&s.year*12+s.month<t.expiresAt&&!s.wars.some(w=>t.parties.every(p=>w.includes(p)))&&(!t.secret||t.parties.includes(viewer)))result.push({id:t.id,kind:'agreement',type:t.type,parties:[...t.parties],secret:!!t.secret});
 for(const c of s.coalitions||[])if(c.status==='active'&&s.year*12+s.month<c.expiresAt)result.push({id:c.id,kind:'coalition',type:c.kind||'defensive',name:c.name||`${coalitionTypeLabel(c.kind)[0]} ${c.id.split(':').pop()}`,parties:[...c.parties],leader:c.leader,target:c.target});
 for(const c of s.world?.commercialLeagues||[])if(c.status==='active'&&s.year*12+s.month<c.expiresAt)result.push({id:c.id,kind:'organization',type:'commercial',name:c.name,parties:[...c.parties],leader:c.leader});
 for(const c of s.world?.culturalLeagues||[])if(c.status==='active'&&s.year*12+s.month<c.expiresAt)result.push({id:c.id,kind:'organization',type:'cultural',name:c.name,parties:[...c.parties],leader:c.leader,tradition:c.tradition});
 return result;
}
function reportAgreementChange(s,doc,ended=false){
 const names=doc.parties.map(id=>FACTIONS[id]?.short||[id,id]),en=names.map(n=>n[0]).join(', '),zh=names.map(n=>n[1]).join('、');
 const label=doc.kind==='alliance'?['alliance','同盟']:doc.kind==='coalition'?coalitionTypeLabel(doc.type):doc.kind==='organization'?(doc.type==='cultural'?['cultural league','文化同盟']:['commercial league','商业同盟']):['treaty','条约'];
 s.log.unshift({year:s.year,month:s.month,en:ended?`Frontier reports that the ${label[0]} involving ${en} has ended; this report may be outdated.`:`Frontier reports ${label[0]==='offensive coalition'?'an':'a'} ${label[0]} involving ${en}; this report may be outdated.`,zh:ended?`边境报告${zh}之间的${label[1]}已经结束；消息可能过时。`:`边境报告${zh}之间出现${label[1]}；消息可能过时。`});s.log=s.log.slice(0,80);
}
export function observeDiplomacy(s){
 initializeDiplomaticKnowledge(s);
 for(const war of s.wars||[])observeOwnBilateralWar(s,war[0],war[1]);
 for(const viewer of Object.keys(s.factions)){
  const records=s.world.diplomaticKnowledge[viewer]||={},seen=new Set();
  for(const doc of currentDocuments(s,viewer)){
   if(doc.kind!=='war'&&doc.parties.includes(viewer))continue;
   if(!hasContact(s,viewer,doc.parties))continue;seen.add(doc.id);
   if(viewer===s.player&&doc.kind==='war'&&!doc.parties.includes(viewer)&&records[doc.id]?.status!=='active'){
    const [a,b]=doc.parties.map(id=>FACTIONS[id]?.short||[id,id]);
    s.log.unshift({year:s.year,month:s.month,en:`Frontier reports a war between ${a[0]} and ${b[0]}; the report may become outdated.`,zh:`边境报告${a[1]}与${b[1]}发生战争；消息可能过时。`});s.log=s.log.slice(0,80);
   }
   if(viewer===s.player&&['alliance','coalition','organization','agreement'].includes(doc.kind)&&!doc.parties.includes(viewer)&&records[doc.id]?.status!=='active')reportAgreementChange(s,doc);
   records[doc.id]={...doc,status:'active',year:s.year,month:s.month,source:doc.parties.includes(viewer)?'participant':'frontier'};
  }
  for(const report of Object.values(records))if(!report.participantCopy&&report.kind!=='private_standing'&&report.status==='active'&&!seen.has(report.id)&&hasContact(s,viewer,report.parties)){
   report.status='ended';report.year=s.year;report.month=s.month;
   if(viewer===s.player&&report.kind==='war'&&!report.parties.includes(viewer)){const [a,b]=report.parties.map(id=>FACTIONS[id]?.short||[id,id]);s.log.unshift({year:s.year,month:s.month,en:`Frontier reports that the war between ${a[0]} and ${b[0]} has ended; the report may become outdated.`,zh:`边境报告${a[1]}与${b[1]}的战争已经结束；消息可能过时。`});s.log=s.log.slice(0,80)}
   if(viewer===s.player&&['alliance','coalition','organization','agreement'].includes(report.kind)&&!report.parties.includes(viewer))reportAgreementChange(s,report,true);
  }
  const entries=Object.values(records).sort((a,b)=>(b.year*12+b.month)-(a.year*12+a.month));for(const stale of entries.filter(r=>!r.participantCopy&&r.kind!=='private_standing').slice(100))delete records[stale.id];
 }
}
export function reportedDiplomacy(s,viewer){return Object.values(s.world?.diplomaticKnowledge?.[viewer]||{}).filter(r=>r.kind!=='private_standing'&&Array.isArray(r.parties)).map(r=>({...r,parties:[...r.parties]}))}
