import {FACTIONS,ROUTES} from './data.js?v=world-main-merge-1';
import {initializeTerritories,transferTerritory} from './territory.js';
import {hasDiplomaticSeat,diplomaticCitySite} from './political-seat.js';
import {sendLetter} from './epistulae.js?v=world-main-merge-1';
import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';

const clock=s=>s.year*12+s.month;
const pair=(a,b)=>[a,b].sort().join(':');
const atWar=(s,a,b)=>(s.wars||[]).some(w=>w.includes(a)&&w.includes(b));
const neighbors=id=>ROUTES.filter(([a,b])=>a===id||b===id).map(([a,b])=>a===id?b:a);
const core=id=>({caesar:'cisalpine',senate:'roma',egypt_claimant:'egypt',parthia_claimant:'parthia'}[id]||id);
const active=c=>c.status==='pending';
const signatories=c=>[c.proposer,c.opponent,c.claimant];
const roll=s=>{s.seed=(Math.imul(s.seed>>>0,1664525)+1013904223)>>>0;return s.seed/4294967296};

// A frontier held by one belligerent can be restored to its separate legal
// sovereign, but only after both the enemy and the claimant independently agree.
export function restitutionOptions(s,proposer,opponent,{current=false}={}){
 if(!atWar(s,proposer,opponent)||!s.factions[proposer]||!s.factions[opponent]||!hasDiplomaticSeat(s,proposer)||!hasDiplomaticSeat(s,opponent))return [];
 initializeTerritories(s);
 if(s.regions.filter(r=>r.owner===proposer).length<2)return [];
 return s.regions.filter(r=>r.owner===proposer&&r.id!=='roma'&&r.id!==core(proposer)&&r.legalSovereign&&r.legalSovereign!==proposer&&r.legalSovereign!==opponent&&s.factions[r.legalSovereign]&&hasDiplomaticSeat(s,r.legalSovereign)&&!atWar(s,proposer,r.legalSovereign)&&!atWar(s,opponent,r.legalSovereign)&&neighbors(r.id).some(id=>current?s.regions.some(other=>other.id===id&&other.owner===opponent):reportedControl(s,proposer,id)?.owner===opponent));
}

export function proposeRestitution(s,proposer,opponent,regionId){
 const r=restitutionOptions(s,proposer,opponent).find(x=>x.id===regionId);
 if(!r)return {ok:false,reason:'terms'};
 const conferences=s.world.restitutionConferences||=[];
 if(conferences.some(c=>active(c)&&signatories(c).some(id=>[proposer,opponent,r.legalSovereign].includes(id))))return {ok:false,reason:'pending'};
 const fee=4;
 if(s.factions[proposer].treasury<fee)return {ok:false,reason:'treasury'};
 s.factions[proposer].treasury-=fee;
 const city=diplomaticCitySite(s,proposer);
 if(city)city.treasury=s.factions[proposer].treasury;
 const id=`restitution:${s.world.nextRestitutionId||1}`;
 s.world.nextRestitutionId=(s.world.nextRestitutionId||1)+1;
 const c={id,proposer,opponent,claimant:r.legalSovereign,region:regionId,warGeneration:s.world.warGenerations?.[pair(proposer,opponent)]||0,generations:Object.fromEntries([proposer,opponent,r.legalSovereign].map(f=>[f,s.world.dynasticGenerations?.[f]||0])),sent:{year:s.year,month:s.month},status:'pending',responses:{}};
 for(const recipient of [opponent,r.legalSovereign])c.responses[recipient]={phase:'outbound',remaining:2};
 conferences.unshift(c);
 if(conferences.length>40)s.world.restitutionConferences=conferences.filter(x=>active(x)).concat(conferences.filter(x=>!active(x)).slice(0,30));
 return {ok:true,conference:c};
}

export function answerRestitution(s,id,recipient,decision){
 const c=(s.world?.restitutionConferences||[]).find(x=>x.id===id&&active(x));
 const response=c?.responses?.[recipient];
 if(recipient!==s.player||!['accept','refuse'].includes(decision)||!response||response.phase!=='awaiting_decision')return {ok:false,reason:'unavailable'};
 response.phase='return';response.remaining=2;response.sealed=decision;response.answered={year:s.year,month:s.month};
 return {ok:true};
}

export function syncRestitutionLetters(s){
 for(const c of s.world?.restitutionConferences||[]){
  if(!active(c))continue;
  const response=c.responses?.[s.player];
  if(response?.phase!=='awaiting_decision'||response.mailId)continue;
  const place=s.regions.find(r=>r.id===c.region)?.name||[c.region,c.region];
  const enemy=FACTIONS[c.opponent]?.short||[c.opponent,c.opponent],claimant=FACTIONS[c.claimant]?.short||[c.claimant,c.claimant];
  const sent=sendLetter(s,{senderInstitution:c.proposer,senderFaction:c.proposer,recipient:s.player,category:'diplomatic',priority:'important',subject:['Three-court restitution proposal','三方领土归还提议'],body:[`The sender proposes peace with ${enemy[0]} and restoration of ${place[0]} to ${claimant[0]}. The enemy and claimant must each agree; neither peace nor transfer occurs before both replies reach the sender. The situation may change.`,`发信方提议与${enemy[1]}议和，并将${place[1]}归还${claimant[1]}。交战方和法理归属方须分别同意；两封回信均送达前，战争与领土控制不变。局势可能变化。`],options:['accept','refuse'],expires:clock(s)+response.remaining-1,context:{kind:'three_court_restitution',conferenceId:c.id,region:c.region}});
  if(!sent.ok)continue;
  sent.letter.created={...c.sent};sent.letter.delivery='received';sent.letter.arrival=clock(s);response.mailId=sent.letter.id;
 }
}

export function proposeRestitutionsAI(s,{autoplayPlayer=false,strategicRoll}={}){
 if(s.month%3!==0)return;
 for(const [left,right] of s.wars||[]){
  for(const actor of [left,right]){
   if(actor===s.player&&!autoplayPlayer)continue;
   const opponent=actor===left?right:left,f=s.factions[actor];
   if(!f||f.treasury<12||f.stability>=55&&f.food>=20)continue;
   const options=restitutionOptions(s,actor,opponent);
   if(!options.length||strategicRoll?.(s,actor,933)>.25)continue;
   const chosen=options[Math.floor((strategicRoll?.(s,actor,934)||0)*options.length)];
   if(chosen)proposeRestitution(s,actor,opponent,chosen.id);
  }
 }
}

function stillValid(s,c){
 const r=restitutionOptions(s,c.proposer,c.opponent,{current:true}).find(x=>x.id===c.region&&x.legalSovereign===c.claimant);
 return !!r&&(s.world.warGenerations?.[pair(c.proposer,c.opponent)]||0)===c.warGeneration&&signatories(c).every(id=>(s.world.dynasticGenerations?.[id]||0)===(c.generations[id]||0));
}

export function advanceRestitutions(s,{autoplayPlayer=false,settlePeace,log}={}){
 for(const c of s.world?.restitutionConferences||[]){
  if(!active(c))continue;
  if(!stillValid(s,c)){c.status='lapsed';c.resolved={year:s.year,month:s.month};continue}
  for(const recipient of [c.opponent,c.claimant]){
   const response=c.responses[recipient];
   if(response.phase==='done')continue;
   if(response.phase==='awaiting_decision'){
    if(autoplayPlayer){response.phase='return';response.remaining=2;response.sealed=recipient===c.claimant?'accept':'refuse';response.answered={year:s.year,month:s.month}}
    else if(--response.remaining<=0){response.phase='done';response.decision='no_reply'}
    continue;
   }
   if(--response.remaining>0)continue;
   if(response.phase==='outbound'){
    if(roll(s)<.08){response.phase='done';response.decision='no_reply';continue}
    if(recipient===s.player&&!autoplayPlayer){response.phase='awaiting_decision';response.remaining=6;if(log)log(s,'A three-court restitution proposal has arrived and awaits your decision.','三方领土归还提议已送达，等待你的决定。');continue}
    const f=s.factions[recipient],relation=s.relations?.[pair(c.proposer,recipient)]||0;
    const agrees=recipient===c.claimant?relation>-55&&f.stability>15:relation>-80&&(f.stability<55||f.food<20||f.treasury<15||roll(s)>.55);
    response.phase='return';response.remaining=2;response.sealed=agrees?'accept':'refuse';response.answered={year:s.year,month:s.month};continue;
   }
   if(response.phase==='return'){
    response.phase='done';response.decision=roll(s)<.08?'no_reply':response.sealed;
    delete response.sealed;
   }
  }
  if([c.opponent,c.claimant].some(id=>c.responses[id].phase!=='done'))continue;
  const decisions=[c.responses[c.opponent].decision,c.responses[c.claimant].decision];
  if(decisions.every(x=>x==='accept')&&stillValid(s,c)&&settlePeace?.(s,c.proposer,c.opponent)){
   const result=transferTerritory(s,c.region,c.claimant,'restoration');
   if(result.ok){
    const r=s.regions.find(x=>x.id===c.region);
    r.titleTreaty={from:c.proposer,to:c.claimant,year:s.year,month:s.month};
    (s.world.territorialSettlements||=[]).push({asset:{kind:'theater',id:c.region},from:c.proposer,to:c.claimant,signatories:signatories(c),conferenceId:c.id,year:s.year,month:s.month});
    if(s.world.localGovernors?.[c.region]?.faction!==c.claimant&&s.world.localGovernors?.[c.region])delete s.world.localGovernors[c.region];
    for(const army of s.armies)if(army.siege?.region===c.region){army.siege=null;army.order=null}
    c.status='concluded';
   }else c.status='lapsed';
  }else c.status=decisions.includes('refuse')?'refused':'no_reply';
  c.resolved={year:s.year,month:s.month};
  if(log&&signatories(c).includes(s.player))log(s,c.status==='concluded'?'Three courts ratified the restitution; peace and legal control now take effect.':'The three-court restitution did not take effect.',c.status==='concluded'?'三方已批准领土归还，和平与法理控制权现已生效。':'三方领土归还未能生效。');
 }
}

export function validRestitutionConferences(s){
 const list=s.world?.restitutionConferences;
 if(s.world?.nextRestitutionId!==undefined&&(!Number.isInteger(s.world.nextRestitutionId)||s.world.nextRestitutionId<1||s.world.nextRestitutionId>1000000))return false;
 if(list===undefined)return true;
 if(!Array.isArray(list)||list.length>40)return false;
 const ids=new Set();
 for(const c of list){
  if(!c||typeof c.id!=='string'||!/^restitution:\d+$/.test(c.id)||c.id.length>40||ids.has(c.id)||!['pending','concluded','refused','no_reply','lapsed'].includes(c.status)||new Set(signatories(c)).size!==3||signatories(c).some(id=>typeof id!=='string'||id.length>100||c.status==='pending'&&!Object.hasOwn(s.factions,id))||!s.regions.some(r=>r.id===c.region)||!Number.isInteger(c.warGeneration)||c.warGeneration<0||!Number.isInteger(c.sent?.year)||!Number.isInteger(c.sent?.month)||c.sent.month<1||c.sent.month>12||c.sent.year*12+c.sent.month>clock(s)||!c.generations||signatories(c).some(id=>!Number.isInteger(c.generations[id])||c.generations[id]<0)||!c.responses)return false;
  ids.add(c.id);
  for(const id of [c.opponent,c.claimant]){const x=c.responses[id];if(!x||!['outbound','awaiting_decision','return','done'].includes(x.phase)||x.phase!=='done'&&(!Number.isInteger(x.remaining)||x.remaining<1||x.remaining>6)||x.decision!==undefined&&!['accept','refuse','no_reply'].includes(x.decision)||x.sealed!==undefined&&!['accept','refuse'].includes(x.sealed)||x.mailId!==undefined&&(typeof x.mailId!=='string'||x.mailId.length>50))return false}
 }
 return true;
}
