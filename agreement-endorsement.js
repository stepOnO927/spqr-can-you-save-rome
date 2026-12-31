// A signature travels with the proposal. Only witnessed visits to this
// particular court may be cited. No live foreign attributes enter review.
import {CHARACTER_CATALOG} from './characters.js?v=world-main-merge-1';

import {witnessedTitles} from './legend.js?v=world-main-merge-1';

export const endorseableTypes=['trade','military_access','intelligence'];
// Territorial settlements use separate couriers and can never appear in
// the ordinary agreement menu. Their two belligerents can cite the same visits.
const acceptsSignature=type=>type==='restitution'||endorseableTypes.includes(type);
const month=d=>Number.isInteger(d?.year)&&Number.isInteger(d.month)&&d.month>=1&&d.month<=12?d.year*12+d.month:NaN;

function attended(s,actor,target,e){
 const date=month(e);
 if(!Number.isFinite(date)||typeof e.reference!=='string')return false;
 if(e.reference.startsWith('gathering:')){
  const visit=s.mail?.events?.find(v=>'gathering:'+v.id+':promise'===e.reference);
  return visit?.status==='held'&&visit.date===date&&visit.hostFaction===target&&
   visit.participantId===e.characterId&&s.mail.messages?.some(m=>m.id===visit.letterId&&m.senderFaction===target&&m.recipient===actor);
 }
 return s.world.aiSocialGatherings?.some(v=>!v.retiredCourts&&v.id+':promise'===e.reference&&v.status==='held'&&v.actor===actor&&
  v.target===target&&v.guestId===e.characterId&&v.date===date&&month(v.resolved)===date&&v.invitationCost>0);
}

// The sender can cite only its own dated record. The host independently
// checks its copy on receipt. Repeated copies of a visit never stack.
function records(s,actor,target,viewer,when){
 const byPerson=new Map();
 for(const e of s.world?.legend?.evidence||[]){
  if(e?.kind!=='kept_commitment'||e.public!==true||!Array.isArray(e.knownBy)||!e.knownBy.includes(viewer)||
   !Number.isSafeInteger(e.id)||e.id<=0||typeof e.characterId!=='string')continue;
  // Require a fresh contact, but allow the host to recall older promises.
  const age=when-month(e);
  if(!(age>=0&&age<120)||!attended(s,actor,target,e))continue;
  if(!byPerson.has(e.characterId))byPerson.set(e.characterId,new Map());
  byPerson.get(e.characterId).set(e.reference,e);
 }
 return byPerson;
}

export function agreementEndorsers(s,actor,target,type){
 if(!acceptsSignature(type)||actor===target)return [];
 const rows=[];
 for(const [id,visits] of records(s,actor,target,actor,month(s))){
  const p=s.world.characters?.[id],name=(s.world.dynasties?.catalog?.[id]||CHARACTER_CATALOG[id])?.name;
  if(!p?.alive||p.faction!==actor||p.missing||p.travel||['seriously_ill','dying','deceased'].includes(p.health)||
   s.armies.some(a=>a.characterId===id&&a.move)||!Array.isArray(name)||name.length!==2||!name.every(n=>typeof n==='string'&&n.trim()))continue;
  const evidence=[...visits.values()].sort((a,b)=>month(b)-month(a)||b.id-a.id).slice(0,3);
  if(month(s)-month(evidence[0])>=36)continue;
  rows.push({id,name:[...name],visits:evidence.map(e=>e.id),last:{year:evidence[0].year,month:evidence[0].month}});
 }
 return rows.sort((a,b)=>b.visits.length-a.visits.length||month(b.last)-month(a.last)||a.id.localeCompare(b.id));
}

export function endorsementCredit(s,letter){
 const signature=letter.endorsement,when=month(letter.sent);
 if(!acceptsSignature(letter.type)||!Number.isFinite(when)||!(when<=month(s))||
  typeof signature?.id!=='string'||!Array.isArray(signature.visits)||signature.visits.length>3||!signature.visits.length)return 0;
 const host=records(s,letter.actor,letter.target,letter.target,when).get(signature.id);
 if(!host)return 0;
 const valid=new Map([...host.values()].map(e=>[e.id,e]));
 if(new Set(signature.visits).size!==signature.visits.length||!signature.visits.every(id=>valid.has(id)))return 0;
 if(!signature.visits.some(id=>when-month(valid.get(id))<36))return 0;
 // The title is local to the audience which earned its own evidence.
 const reliable=witnessedTitles(s,signature.id,letter.target).some(({claim})=>claim.key==='reliable'&&month(claim)<=when);
 return signature.visits.length===3&&reliable?4:signature.visits.length;
}
