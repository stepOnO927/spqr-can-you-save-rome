// FRONTIER AFFAIRS — the Western Regions Protectorate, the two Xiongnu
// courts, the Wusun kunmi, Kangju and the oasis kingdoms.
//
// Han authority in the Western Regions is layered: each oasis kingdom keeps
// its own ruler and internal autonomy while its standing toward Han and
// toward the Xiongnu shifts. Standing has real effects: route access and
// supply for armies and caravans, tribute, levies, and intelligence.
//
// Every AI decision uses the deciding faction's own intelligence picture
// (s.intel[faction]); nobody reads the true map.
import {OASIS,STEPPE,FACTIONS,PLAYABLE} from './data.js?v=world-main-merge-1';
import {neighbours,templateStats,routeBetween,marchMonths,recruit,recruitQuote,provisionArmy} from './military.js?v=world-main-merge-1';
import {roll,clamp,log,monthIndex} from './util.js?v=world-main-merge-1';
import {rulerMilitaryJudgment} from './rulers.js';
import {routesForArmy} from './march-routes.js';

const key=(a,b)=>[a,b].sort().join(':');
export const relation=(s,a,b)=>a===b?100:(s.relations[key(a,b)]??0);
export function setRelation(s,a,b,v){s.relations[key(a,b)]=Math.round(clamp(v,-100,100))}
export const shiftRelation=(s,a,b,d)=>setRelation(s,a,b,relation(s,a,b)+d);
export const atWar=(s,a,b)=>a!==b&&s.wars.some(w=>w.includes(a)&&w.includes(b));
// A passage letter is directional. Ordinary pacts retain their mutual lookup.
export const treaty=(s,type,a,b)=>s.treaties.find(t=>t.type===type&&(type==='military_access'?
 t.parties[0]===a&&t.parties[1]===b&&t.since<=monthIndex(s)&&t.expiresAt>monthIndex(s):
 t.parties.includes(a)&&t.parties.includes(b)));
const activeCourt=(s,id)=>!!s.factions[id]&&!s.factions[id].defeated;
const passageTerm=12;
export function validPassageLetters(s){
 const pairs=new Set();
 for(const t of s.treaties||[]){
  if(t.type!=='military_access')continue;
  if(!Array.isArray(t.parties)||t.parties.length!==2)return false;
  const [guest,host]=t.parties,key=JSON.stringify(t.parties);
  if(![guest,host].every(id=>typeof id==='string'&&Object.hasOwn(s.factions,id))||guest===host||
     !Number.isSafeInteger(t.since)||t.since>monthIndex(s)||t.expiresAt!==t.since+passageTerm||
     pairs.has(key))return false;
  pairs.add(key);
 }
 return true;
}

// These existing political compacts include reciprocal troop passage in
// the Han rules. Standing with an oasis is a separate Protectorate mandate.
function compactAccess(s,a,b){
 return !!(treaty(s,'alliance',a,b)||treaty(s,'tributary',a,b)||treaty(s,'protection',a,b))||
  a==='han'&&OASIS.includes(b)&&(s.protectorate.oasis[b]?.han||0)>=50;
}
export function access(s,a,b,months=0){
 if(!b||a===b)return true;
 if(atWar(s,a,b))return false;
 if(compactAccess(s,a,b))return true;
 const grant=treaty(s,'military_access',a,b);
 return !!grant&&activeCourt(s,a)&&activeCourt(s,b)&&monthIndex(s)+months<grant.expiresAt;
}

// Preserve the pre-existing civilian and envoy roads without turning a
// military permit into commercial privileges or a caravan pact into a levy.
export function civilianAccess(s,a,b){
 if(!b||a===b)return true;
 if(atWar(s,a,b))return false;
 return compactAccess(s,a,b)||!!treaty(s,'caravan',a,b)||
  (!(a==='han'&&OASIS.includes(b))&&relation(s,a,b)>=40);
}
export function revokePassage(s,guest,host){
 if(s.finalized||s.player!==host)return {ok:false};
 const grant=treaty(s,'military_access',guest,host);
 if(!grant)return {ok:false};
 s.treaties.splice(s.treaties.indexOf(grant),1);
 recallGuests(s,guest,host);
 shiftRelation(s,guest,host,-5);
 log(s,['%FACTION% revokes military passage for %FACTION2%.','%FACTION%撤销了%FACTION2%的军事通行许可。'],{faction:host,faction2:guest,parties:[guest,host],kind:'diplomacy'});
 return {ok:true};
}

// ---------- intelligence & fog of war ----------
const rulerReport=(s,owner)=>{const ruler=s.rulers?.[owner];return ruler?{personId:ruler.personId,name:[...ruler.name],title:[...ruler.title],record:ruler.record,portraitSeed:ruler.portraitSeed}:null};
export function initIntel(s){
 s.intel={};for(const f of Object.keys(s.factions))s.intel[f]={};
 // A border court can be named at the opening without revealing its troops.
 for(const f of Object.keys(s.factions))for(const r of s.regions){
  if(r.owner===f||!s.regions.some(own=>own.owner===f&&neighbours(own.id).includes(r.id)))continue;
  s.intel[f][r.id]={month:monthIndex(s),owner:r.owner,armies:[],leader:r.id===r.owner?rulerReport(s,r.owner):null};
 }
 observe(s)
}
export function observe(s){
 const m=monthIndex(s);
 for(const f of Object.keys(s.factions)){
  const intel=s.intel[f]||={};
  const seen=new Set();
  for(const r of s.regions)if(r.owner===f){seen.add(r.id);for(const n of neighbours(r.id))if(fortWatch(s,r))seen.add(n)}
  for(const a of s.armies)if(a.owner===f&&a.men>0){seen.add(a.region);const recon=templateStats(a.template).recon;if(recon>0.2)for(const n of neighbours(a.region))seen.add(n)}
  // the Protectorate watches oases that stand with Han
  if(f==='han')for(const o of OASIS)if((s.protectorate.oasis[o]?.han||0)>=60)for(const r of s.regions.filter(x=>x.owner===o))seen.add(r.id);
  for(const id of seen){const r=s.regions.find(x=>x.id===id);intel[id]={month:m,owner:r.owner,armies:s.armies.filter(a=>a.region===id&&a.men>0).map(a=>({owner:a.owner,men:Math.round(a.men/500)*500})),leader:r.id===r.owner?rulerReport(s,r.owner):null}}
 }
}
const fortWatch=(s,r)=>r.fort>=2||r.frontier||r.kind==='capital';
export function knownStrength(s,viewer,regionId,{hostileTo=viewer}={}){
 const i=s.intel[viewer]?.[regionId];if(!i)return null;
 return {age:monthIndex(s)-i.month,men:i.armies.filter(a=>a.owner!==hostileTo&&atWar(s,hostileTo,a.owner)).reduce((x,a)=>x+a.men,0),owner:i.owner};
}

// ---------- the Protectorate ----------
export function initProtectorate(s){
 const base={shanshan:[70,15],jushi:[55,35],yanqi:[50,30],qiuci:[65,20],yutian:[50,15],shache:[60,15],shule:[50,20]};
 s.protectorate={seat:'wulei',oasis:Object.fromEntries(OASIS.map(o=>[o,{han:(base[o]||[45,15])[0],xiongnu:(base[o]||[45,15])[1],autonomy:80,hostage:o==='shanshan'||o==='qiuci',tribute:0,levy:0,concern:0,lastAct:null}]))};
}
export const PROTECTORATE_ACTIONS={
 envoy:{name:['Send an envoy with gifts','遣使赠礼'],cost:{treasury:10},effect:(st)=>{st.han+=8}},
 hostage:{name:['Request a hostage prince','请遣质子'],cost:{},effect:(st)=>{st.hostage=true;st.han+=3;st.concern+=8}},
 levy:{name:['Call up oasis troops','征发城郭兵'],cost:{},effect:(st)=>{st.levy=2;st.concern+=12;st.han-=4}},
 garrison:{name:['Station a garrison','驻屯戍卒'],cost:{treasury:25},effect:(st)=>{st.han+=6;st.concern+=15;st.autonomy-=5}},
 market:{name:['Grant market privileges','许以互市'],cost:{treasury:5},effect:(st)=>{st.han+=6;st.trade=(st.trade||0)+1}}
};
export function protectorateAction(s,oasis,action,{owner='han'}={}){
 const st=s.protectorate.oasis[oasis],a=PROTECTORATE_ACTIONS[action];if(!st||!a)return {ok:false,reason:'unknown'};
 if(!s.regions.some(r=>r.owner==='han'&&r.id===s.protectorate.seat))return {ok:false,reason:'no_protectorate'};
 if((a.cost.treasury||0)>s.factions[owner].treasury)return {ok:false,reason:'cost'};
 s.factions[owner].treasury-=a.cost.treasury||0;
 const protector=s.court.offices.duhu&&s.persons[s.court.offices.duhu]?.alive?s.persons[s.court.offices.duhu]:null;
 const before=st.han;a.effect(st);st.han+=protector?Math.round((protector.competence||50)/25):-2;
 st.han=clamp(st.han);st.autonomy=clamp(st.autonomy);st.concern=clamp(st.concern);
 log(s,[a.name[0]+' — %REGION%.',a.name[1]+'——%REGION%。'],{region:s.regions.find(r=>r.owner===oasis)?.id,faction:owner,kind:'frontier'});
 return {ok:true,change:st.han-before};
}
// An oasis ruler decides on his own each month.
function oasisDecides(s,o){
 const st=s.protectorate.oasis[o];if(!st||!s.regions.some(r=>r.owner===o))return;
 const hanSeat=s.regions.find(r=>r.id==='wulei');const hanHere=hanSeat?.owner==='han';
 const hanForce=(s.intel[o]?.wulei?.armies||[]).filter(a=>a.owner==='han').reduce((x,a)=>x+a.men,0);
 const zhizhiNear=s.regions.some(r=>r.owner==='zhizhi'&&neighbours(r.id).some(n=>s.regions.find(x=>x.id===n)?.owner===o));
 const protector=s.court.offices.duhu&&s.persons[s.court.offices.duhu]?.alive;
 let drift=(hanHere?1:-3)+(protector?1:-1)+(hanForce>3000?1:0)-(st.concern>40?2:0)+(st.trade?1:0)-(zhizhiNear?1:0);
 st.han=clamp(st.han+drift*0.5);st.xiongnu=clamp(st.xiongnu+(zhizhiNear?1:-0.5)+(st.concern>50?1:0));
 st.concern=clamp(st.concern-1.5);if(st.levy>0)st.levy--;
 // concrete acts
 const r=roll(s,'oasis'+o);
 if(st.han>=60&&r<0.15){st.tribute+=1;s.factions.han.treasury+=2;st.lastAct='tribute'}
 else if(st.han<35&&st.xiongnu>45&&r<0.2){st.lastAct='courts_xiongnu';shiftRelation(s,o,'zhizhi',8);shiftRelation(s,o,'han',-6);log(s,['%FACTION% opens talks with Zhizhi.','%FACTION%与郅支单于暗通款曲。'],{faction:o,kind:'frontier'})}
 else if(st.concern>55&&r<0.2){st.lastAct='refuses_levy';st.levy=0;st.han=clamp(st.han-5);log(s,['%FACTION% refuses the Protectorate’s levy, citing its autonomy.','%FACTION%以自治为由拒绝都护征发。'],{faction:o,kind:'frontier'})}
 else if(zhizhiNear&&st.han>50&&r<0.15&&!treaty(s,'protection','han',o)){propose(s,o,'han','protection')}
}

// ---------- treaties & proposals ----------
export const TREATY_TYPES={
 military_access:['Military passage for the requester (12 months)','申请方军事通行（12个月）'],
 peace:['Peace','和约'],alliance:['Alliance','结盟'],tributary:['Tributary submission','称臣朝贡'],marriage:['Marriage alliance (heqin)','和亲'],
 hostage:['Hostage exchange','遣质子'],caravan:['Caravan agreement','商队协议'],market:['Frontier markets','关市互市'],protection:['Protection','请求保护'],recognition:['Recognition of a ruler','承认君位']
};
function proposalProblem(s,from,to,type){
 if(!Object.hasOwn(TREATY_TYPES,type)||from===to||!activeCourt(s,from)||!activeCourt(s,to))return 'invalid';
 if(atWar(s,from,to)!==(type==='peace'))return 'unavailable';
 if(treaty(s,type,from,to))return 'exists';
 if(type==='military_access'&&compactAccess(s,from,to))return 'exists';
}

export function propose(s,from,to,type,{terms={}}={}){
 if(s.finalized)return {ok:false,reason:'finalized'};
 const reason=proposalProblem(s,from,to,type);
 if(reason)return {ok:false,reason};
 if(s.proposals.some(p=>p.status==='pending'&&p.type===type&&(type==='military_access'?p.from===from&&p.to===to:[p.from,p.to].includes(from)&&[p.from,p.to].includes(to))))return {ok:false,reason:'pending'};
 const p={id:s.nextProposal=(s.nextProposal||1)+1,from,to,type,terms,month:monthIndex(s),status:'pending'};s.proposals.push(p);
 if(to!==s.player)decideProposal(s,p);
 return {ok:true,proposal:p};
}
// The receiving court decides from its own interests and intelligence.
export function proposalScore(s,p){
 const {from,to,type}=p;let v=relation(s,from,to)*0.5;
 const threat=threatTo(s,to);const theirPower=estimatedPower(s,to,from),myPower=estimatedPower(s,to,to);
 switch(type){
  case 'peace':v+=atWar(s,from,to)?(theirPower>myPower?30:5)+(s.factions[to].treasury<40?15:0):-100;break;
  case 'alliance':v+=threat*0.6-15+(OASIS.includes(to)&&from==='han'?10:0);break;
  case 'tributary':v+=to==='han'?40:(theirPower>myPower*1.5?20:-40);break;
  case 'marriage':v+=15;break;case 'hostage':v+=from==='han'?-10:5;break;
  case 'military_access':
   v+=10+(treaty(s,'market',from,to)&&treaty(s,'caravan',from,to)?5:0);
   if(theirPower>myPower*2&&relation(s,from,to)<25)v-=10;
   break;
  case 'caravan':case 'market':v+=20+(OASIS.includes(to)?10:0);break;
  case 'protection':v+=to==='han'?(threat>20?25:5):10;break;
  case 'recognition':v+=20;break;
 }
 if(to==='zhizhi'&&from==='han'&&['tributary','hostage'].includes(type))v-=40;
 return Math.round(v);
}
export function decideProposal(s,p){
 if(p.status!=='pending'||proposalProblem(s,p.from,p.to,p.type))return false;
 const score=proposalScore(s,p);p.score=score;
 if(score>=20){acceptProposal(s,p);return true}
 p.status='rejected';shiftRelation(s,p.from,p.to,-2);
 log(s,['%FACTION% declines the proposal ('+TREATY_TYPES[p.type][0]+').','%FACTION%拒绝提议（'+TREATY_TYPES[p.type][1]+'）。'],{faction:p.to,parties:[p.from,p.to],kind:'diplomacy'});return false;
}
export function acceptProposal(s,p){
 if(p.status!=='pending')return {ok:false,reason:'unavailable'};
 const reason=proposalProblem(s,p.from,p.to,p.type);
 if(reason){p.status='expired';return {ok:false,reason}}
 p.status='accepted';
 if(p.type==='peace'){s.wars=s.wars.filter(w=>!(w.includes(p.from)&&w.includes(p.to)))}
 else if(p.type==='military_access'){
  const since=monthIndex(s);
  s.treaties=s.treaties.filter(t=>t.type!=='military_access'||t.expiresAt>since);
  s.treaties.push({type:p.type,parties:[p.from,p.to],since,expiresAt:since+passageTerm});
  log(s,['%FACTION% grants %FACTION2% military transit for 12 months.','%FACTION%准许%FACTION2%的军队借道12个月。'],{faction:p.to,faction2:p.from,parties:[p.from,p.to],kind:'diplomacy'});
  return {ok:true};
 }
 else s.treaties.push({type:p.type,parties:[p.from,p.to],since:monthIndex(s)});
 shiftRelation(s,p.from,p.to,p.type==='marriage'?20:10);
 // Trade may improve relations, but it cannot push the military mandate over its threshold.
 if(!['market','caravan'].includes(p.type)&&OASIS.includes(p.to)&&['han'].includes(p.from)){const st=s.protectorate.oasis[p.to];st.han=clamp(st.han+8)}
 if(!['market','caravan'].includes(p.type)&&OASIS.includes(p.from)&&p.to==='han'){const st=s.protectorate.oasis[p.from];st.han=clamp(st.han+10)}
 log(s,['%FACTION% accepts: '+TREATY_TYPES[p.type][0]+'.','%FACTION%接受：'+TREATY_TYPES[p.type][1]+'。'],{faction:p.to,parties:[p.from,p.to],kind:'diplomacy'});
 return {ok:true};
}
export function answerProposal(s,id,accept){if(s.finalized)return {ok:false,reason:'finalized'};const p=s.proposals.find(x=>x.id===id&&x.status==='pending'&&x.to===s.player);if(!p)return {ok:false};if(accept)return acceptProposal(s,p);p.status='rejected';shiftRelation(s,p.from,p.to,-3);return {ok:true}}
export function declareWar(s,a,b){if(s.finalized)return {ok:false,reason:'finalized'};if(atWar(s,a,b)||a===b||!activeCourt(s,a)||!activeCourt(s,b))return {ok:false};s.wars.push([a,b]);s.treaties=s.treaties.filter(t=>!(t.parties.includes(a)&&t.parties.includes(b)));setRelation(s,a,b,Math.min(-40,relation(s,a,b)-40));
 for(const p of s.proposals)if(p.status==='pending'&&[p.from,p.to].includes(a)&&[p.from,p.to].includes(b))p.status='expired';
 // defensive coalitions: oasis states rally against an aggressor that attacks one of them
 if(OASIS.includes(b))for(const o of OASIS)if(o!==b&&o!==a&&relation(s,o,b)>20&&relation(s,o,a)<10&&roll(s,'coal'+o+a)<0.5){if(!s.coalitions.some(c=>c.against===a&&c.members.includes(o))){const c=s.coalitions.find(c=>c.against===a)||(s.coalitions.push({against:a,members:[b]}),s.coalitions[s.coalitions.length-1]);c.members.push(o);shiftRelation(s,o,a,-15)}}
 log(s,['%FACTION% declares war on %FACTION2%.','%FACTION%向%FACTION2%宣战。'],{faction:a,faction2:b,kind:'war'});return {ok:true}}

export function estimatedPower(s,viewer,target){
 // own forces are known; others only from intelligence
 if(viewer===target)return s.armies.filter(a=>a.owner===target&&a.men>0).reduce((x,a)=>x+a.men,0);
 const now=monthIndex(s);
 return Object.values(s.intel[viewer]||{}).filter(report=>report.month<=now&&now-report.month<=6).reduce((x,i)=>x+i.armies.filter(a=>a.owner===target).reduce((y,a)=>y+a.men,0),0);
}
export function threatTo(s,f){
 let t=0;for(const r of s.regions.filter(x=>x.owner===f))for(const n of neighbours(r.id)){const k=knownStrength(s,f,n);if(k&&k.owner!==f&&relation(s,f,k.owner)<0)t+=k.men/1000}
 return Math.round(t);
}

// ---------- steppe politics ----------
function steppeDecides(s,f){
 if(!s.regions.some(r=>r.owner===f)||f===s.player)return;
 const r=roll(s,'steppe'+f);
 if(f==='huhanye'){
  // a dependent ally: needs grain; may ask Han for aid, may drift if neglected
  if(s.factions.huhanye.grain<30&&r<0.2&&!s.pendingRequests.some(x=>x.from==='huhanye')){s.pendingRequests.push({id:s.nextProposal=(s.nextProposal||1)+1,from:'huhanye',to:'han',kind:'grain_aid',amount:40,deadline:3});const ruler=s.rulers?.huhanye?.name||['The allied chanyu','归附单于'];log(s,[`${ruler[0]} asks the Han court for grain.`,`${ruler[1]}请汉廷赐粮。`],{faction:'huhanye',kind:'diplomacy'})}
  if(relation(s,'huhanye','han')<20&&r<0.05)shiftRelation(s,'huhanye','zhizhi',5);
 }
 if(f==='zhizhi'){
  // westward ambitions against the northern peoples (no fixed script)
  const target=['wujie','jiankun'].find(t=>s.regions.some(x=>x.owner===t)&&!atWar(s,'zhizhi',t));
  if(target&&r<0.06)declareWar(s,'zhizhi',target);
  if(r>0.95&&!treaty(s,'alliance','zhizhi','kangju'))propose(s,'zhizhi','kangju','alliance');
  // court oasis kings who resent Han garrisons
  for(const o of OASIS){const st=s.protectorate.oasis[o];if(st.concern>45&&roll(s,'zz'+o)<0.1){st.xiongnu=clamp(st.xiongnu+6);const ruler=s.rulers?.zhizhi?.name||['The northern chanyu','北部单于'];log(s,[`${ruler[0]} offers support to %FACTION%.`,`${ruler[1]}向%FACTION%示好，许以援助。`],{faction:o,kind:'frontier'});s.westernCrisis={oasis:o,month:monthIndex(s)}}}
 }
 if(f==='wusun'||f==='wusun_lesser'){
  // the kunmi weigh the balance between Han and the Xiongnu
  const hanStanding=Object.values(s.protectorate.oasis).reduce((a,x)=>a+x.han,0)/OASIS.length;
  shiftRelation(s,f,'han',hanStanding>55?0.5:-0.5);
  if(s.westernCrisis&&monthIndex(s)-s.westernCrisis.month<3&&r<0.3){shiftRelation(s,f,'zhizhi',hanStanding>55?-4:3);s.westernCrisis.wusun=(hanStanding>55?'leans_han':'hedges')}
 }
 if(f==='kangju'&&r<0.03&&relation(s,'kangju','wusun')<0)shiftRelation(s,'kangju','zhizhi',3);
}
export function answerRequest(s,id,accept){
 if(s.finalized)return {ok:false,reason:'finalized'};
 const q=s.pendingRequests.find(x=>x.id===id);if(!q)return {ok:false};
 if(accept&&s.factions.han.grain>=q.amount){s.factions.han.grain-=q.amount;s.factions[q.from].grain+=q.amount;shiftRelation(s,q.from,'han',12)}else shiftRelation(s,q.from,'han',-8);
 s.pendingRequests=s.pendingRequests.filter(x=>x.id!==id);return {ok:true};
}

// When Han strengthens the western garrisons, neighbours notice.
function garrisonWatch(s){
 const wr=new Set(['wulei',...s.regions.filter(r=>OASIS.includes(r.owner)).map(r=>r.id)]);
 const men=s.armies.filter(a=>a.owner==='han'&&wr.has(a.region)).reduce((x,a)=>x+a.men,0);
 const prev=s.protectorate.lastGarrison||0;s.protectorate.lastGarrison=men;
 if(men>prev+4000){for(const o of OASIS){const st=s.protectorate.oasis[o];st.concern=clamp(st.concern+10)}
  s.court.debates.push({id:s.court.nextId++,kind:'western_garrison',options:['reassure','press'],deadline:2});
  log(s,['Han reinforcements reach the Western Regions; oasis rulers worry for their autonomy.','汉军增援西域，诸国忧其自主。'],{kind:'frontier'})}
}

// ---------- AI military ----------
function observedFronts(s,f){
 return s.regions.filter(r=>r.owner===f).map(r=>{
  // A hostile army remains a threat even while standing in neutral land.
  // knownStrength already filters armies by actual wars in the dated report.
  const reports=[r.id,...neighbours(r.id)].map(id=>knownStrength(s,f,id)).filter(k=>k&&k.age>=0&&k.age<=6&&k.men>0);
  const enemy=Math.max(0,...reports.map(k=>k.men));
  const defenders=s.armies.filter(a=>a.owner===f&&a.region===r.id&&a.men>0).reduce((n,a)=>n+a.men,0);
  return {r,enemy,defenders,importance:(r.kind==='capital'?4:0)+(r.frontier||r.kind==='protectorate'?2:0)+(r.supply>=5?1:0)};
 }).filter(x=>x.enemy>0);
}
function recruitHanReserve(s,fronts){
 if(!fronts.length||s.month%3!==0)return;
 const underDefended=fronts.some(x=>x.defenders+neighbours(x.r.id).reduce((n,id)=>n+s.armies.filter(a=>a.owner==='han'&&a.region===id&&a.men>0).reduce((sum,a)=>sum+a.men,0),0)<x.enemy*0.8);
 if(!underDefended||monthIndex(s)-(s.aiHanDefense?.lastRecruitMonth??-Infinity)<6)return;
 const home=s.regions.filter(r=>r.owner==='han'&&r.supply>=6).map(r=>({r,headroom:r.supply*2500-s.armies.filter(a=>a.owner==='han'&&a.region===r.id&&a.men>0).reduce((n,a)=>n+a.men,0)})).filter(x=>x.headroom>=5000).sort((a,b)=>b.headroom-a.headroom)[0]?.r;
 if(!home)return;
 (s.aiHanDefense||={}).reserveDepot=home.id;
 const quote=recruitQuote(s,'han',home.id,'field',5000),f=s.factions.han;
 if(!quote.ok||f.treasury<quote.quote.treasury+200||f.grain<quote.quote.grain+100)return;
 const result=recruit(s,'han',home.id,'field',{men:5000,log:(msg,meta)=>{if(s.player==='han'||s.intel[s.player]?.[home.id]?.month===monthIndex(s))log(s,msg,{...meta,kind:'recruit'})}});
 if(result.ok)(s.aiHanDefense||={}).lastRecruitMonth=monthIndex(s);
}
const marchRules={access,atWar,relation,treaty,compactAccess};
export function marchRoutes(s,army,destination){
 if(army?.owner!==s.player)return [];
 return routesForArmy(s,army,[destination],marchRules);
}

// Get a viable complete itinerary before dispatching a column. Ask one
// court at a time. After a refusal the next review can use another road.
function followRoute(s,f,army,path,issueMove){
 if(!path)return false;
 const need=path.legs.find(leg=>leg.right==='request');
 if(need){
  const recent=s.proposals.some(p=>p.from===f&&p.type==='military_access'&&
   (p.status==='pending'||p.month===monthIndex(s)));
  if(recent)return s.proposals.some(p=>p.type==='military_access'&&p.from===f&&p.to===need.owner&&p.status==='pending');
  const reply=propose(s,f,need.owner,'military_access').proposal;
  if(reply?.status!=='accepted')return reply?.status==='pending';
  if(path.legs.some(leg=>!access(s,f,leg.owner,leg.months)))return true;
 }
 const result=issueMove(army,path.legs[0].id);
 return !!result?.ok;
}

function seekWithdrawal(s,f,army,issueMove){
 delete army.reliefDestination;
 const home=s.regions.filter(r=>r.owner===f).map(r=>r.id);
 if(home.includes(army.region)){army.withdrawing=false;return}
 const [path]=routesForArmy(s,army,home,marchRules,{mission:'withdraw',limit:1});
 // Stay in withdrawal until actually home. A rejected order, stale
 // report or interrupted permission cannot silently cancel the retreat.
 followRoute(s,f,army,path,issueMove);
}

function recallGuests(s,guest,host){
 if(guest===s.player||access(s,guest,host)||atWar(s,guest,host))return;
 for(const army of s.armies){
  if(army.owner!==guest||army.men<=0)continue;
  if(s.regions.some(r=>r.id===army.region&&r.owner===host))army.withdrawing=true;
 }
}

// Route a reserve to an isolated threatened home position. Reserve its
// destination capacity while travelling, then check again at every stop.
function remoteRelief(s,f,army,fronts,issueMove){
 const continuing=army.reliefDestination;
 const candidates=fronts.filter(x=>x.r.id!==army.region&&(!continuing||continuing===x.r.id)&&
  x.defenders<x.enemy*0.9&&x.r.supply*2500>=x.defenders+army.men&&
  (continuing||!neighbours(army.region).includes(x.r.id)));
 if(!candidates.length||army.supply<50)return false;
 const [path]=routesForArmy(s,army,candidates.map(x=>x.r.id),marchRules,{mission:'relief',limit:1});
 if(!path||path.months>8)return false;
 // A single batch can run out at a desert way station. Load the remaining
 // soldier-months from the same finite provision market used by the player.
 const leanMonths=path.legs.reduce((n,leg)=>n+(leg.thin?leg.duration:0),0);
 const batches=Math.ceil((army.men*leanMonths-(army.fieldRations||0))/6000);
 if(batches>0&&!provisionArmy(s,f,army.id,batches).ok)return false;
 if(!followRoute(s,f,army,path,issueMove))return false;
 army.reliefDestination=path.at;
 candidates.find(x=>x.r.id===path.at).defenders+=army.men;
 return true;
}
export function aiMilitary(s,f,{issueMove}){
 if(f===s.player)return;
 const fronts=s.wars.some(w=>w.includes(f))?observedFronts(s,f):[],byRegion=new Map(fronts.map(x=>[x.r.id,x]));
 for(const a of s.armies)if(a.owner===f&&a.move&&a.men>0){
  const incoming=byRegion.get(a.reliefDestination||a.move.to);
  if(incoming&&a.region!==incoming.r.id)incoming.defenders+=a.men;
 }
 if(f==='han'){
  recruitHanReserve(s,fronts);
  if(s.wars.some(w=>w.includes('han')))for(const a of s.armies.filter(x=>x.owner==='han'&&x.men>0&&!x.move&&(x.fieldRations||0)<x.men))provisionArmy(s,'han',a.id);
 }
 const reserves=[];
 for(const a of s.armies.filter(x=>x.owner===f&&x.men>0&&!x.move&&!x.forming)){
  if(a.region===a.reliefDestination)delete a.reliefDestination;
  if(a.withdrawing){seekWithdrawal(s,f,a,issueMove);continue}
  if(a.reliefDestination){
   if(remoteRelief(s,f,a,fronts,issueMove))continue;
   delete a.reliefDestination;
   if(!s.regions.some(r=>r.owner===f&&r.id===a.region)){
    a.withdrawing=true;seekWithdrawal(s,f,a,issueMove);continue;
   }
  }
  const current=byRegion.get(a.region);
  // Keep defenders at an observed threatened position. Adjacent reserves can
  // join only where the local supply capacity can support their arrival.
  if(current&&current.enemy>current.defenders*0.7)continue;
  const relief=neighbours(a.region).map(id=>byRegion.get(id)).filter(x=>x&&x.defenders<x.enemy*0.9&&x.r.supply*2500>=x.defenders+a.men)
   .sort((x,y)=>y.importance-x.importance||y.enemy-y.defenders-(x.enemy-x.defenders))[0];
  if(relief&&(!current||current.defenders-a.men>=current.enemy*0.8)){
   const order=issueMove(a,relief.r.id);
   if(order?.ok){relief.defenders+=a.men;continue}
  }
  const mine=a.men;
  const options=neighbours(a.region).map(n=>{const r=s.regions.find(x=>x.id===n),k=knownStrength(s,f,n);return {n,r,k}})
   .filter(o=>o.k?.owner&&o.k.age>=0&&o.k.age<=6&&atWar(s,f,o.k.owner));
  // The reigning ruler's military judgment changes risk tolerance. Only
  // dated observations in knownStrength may inform the target choice.
  const target=options.filter(o=>o.k.men<mine*rulerMilitaryJudgment(s,f)).sort((x,y)=>x.k.men-y.k.men)[0];
  if(target)issueMove(a,target.n);
  else if(!current&&fronts.length&&s.regions.some(r=>r.id===a.region&&r.owner===f&&r.kind!=='capital'))reserves.push(a);
 }
 // Commit adjacent defenders first, then offer the remaining space to distant columns.
 for(const army of reserves)remoteRelief(s,f,army,fronts,issueMove);
}

export function advanceFrontier(s,{issueMove}){
 const expired=s.treaties.filter(t=>t.type==='military_access'&&
  (t.expiresAt<=monthIndex(s)||!t.parties.every(id=>activeCourt(s,id))||atWar(s,...t.parties)));
 if(expired.length){
  s.treaties=s.treaties.filter(t=>!expired.includes(t));
  for(const t of expired)recallGuests(s,...t.parties);
 }
 observe(s);
 for(const o of OASIS)if(o!==s.player)oasisDecides(s,o);
 for(const f of STEPPE)steppeDecides(s,f);
 garrisonWatch(s);
 for(const q of [...s.pendingRequests])if(--q.deadline<=0)answerRequest(s,q.id,s.player!=='han'&&s.factions.han.grain>q.amount*2);
 for(const p of s.proposals)if(p.status==='pending'&&(monthIndex(s)-p.month>=3||proposalProblem(s,p.from,p.to,p.type)))p.status='expired';
 for(const f of Object.keys(s.factions))if(f!==s.player&&!s.factions[f].defeated)aiMilitary(s,f,{issueMove});
}
export {FACTIONS,PLAYABLE};
