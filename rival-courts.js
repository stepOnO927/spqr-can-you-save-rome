import {eligible,turn} from './living.js';
import {knownAlliance,knownRelation} from './treaty-observation.js?v=treaty-observation-1';
import {CHARACTER_CATALOG} from './characters.js?v=world-main-merge-1';
import {considerDefection} from './character-system.js?v=world-main-merge-1';

const atWar=(s,a,b)=>s.wars.some(w=>w.includes(a)&&w.includes(b));
const seat=(s,id)=>s.regions.some(r=>r.owner===id);
const opponent=s=>s.player==='caesar'?'senate':'caesar';
const bond=(s,id,n)=>{
 const key=[id,s.player].sort().join(':');
 s.relations[key]=Math.min(100,Math.max(-100,(s.relations[key]||0)+n));
};
const clamp=n=>Math.max(0,Math.min(100,n));
const friendly=(s,id)=>s.factions[id]&&seat(s,id)&&!atWar(s,id,s.player);
const allied=(s,id)=>friendly(s,id)&&knownAlliance(s,id,s.player)&&knownAlliance(s,s.player,id)&&
 s.alliances.some(p=>p.includes(id)&&p.includes(s.player));
const idle=(s,id)=>{
 const c=s.world.characters[id],p=s.player;
 return c?.alive&&c.faction===p&&!c.missing&&!c.travel&&!c.capturedBy&&
 !['seriously_ill','dying','deceased'].includes(c.health)&&
 !s.world.leadership[p]?.includes(id)&&!s.world.governments?.[p]?.acting?.includes(id)&&
 !Object.values(s.world.offices?.[p]||{}).includes(id)&&s.living?.patron!==id&&
 !s.armies.some(a=>a.characterId===id)&&s.regions.some(r=>r.id===c.location&&r.owner===p);
};
export function councilState(s){
 if(!eligible(s)||s.defeat)return null;
 return s.courtsAI??={owner:s.player,started:turn(s),pending:[],history:[],next:{},idle:{},serial:0};
}
function record(s,item,outcome,value=0){
 const w=s.courtsAI;
 w.history.unshift({kind:item.kind,actor:item.actor,place:item.place,at:turn(s),outcome,value});
 w.history.length=Math.min(10,w.history.length);
 w.pending=w.pending.filter(q=>q!==item);
}
function offer(s,kind,actor,wait,cooldown,place){
 const w=s.courtsAI;
 w.pending.push({id:++w.serial,kind,actor,place,until:turn(s)+wait});
 w.next[kind]=turn(s)+cooldown;
}
const available=(s,k)=>!s.courtsAI.pending.some(item=>item.kind===k)&&(s.courtsAI.next[k]??-Infinity)<=turn(s);
export const guardAt=(s,id)=>s.armies.some(a=>a.owner===s.player&&a.region===id&&!a.move&&!a.siege&&!a.reorg&&a.men>=2000);

// The caller supplies only border contacts in this actor's military reports.
// Spend a real field turn, food and money. No inspection of the player's orders.
export function tryInterdiction(s,army,contacts){
 const p=s.player,actor=army.owner,enemy=s.factions[actor],w=s.courtsAI;
 if(!w||w.owner!==p||!eligible(s)||actor!==opponent(s)||p==='han'||!atWar(s,p,actor)||
    !available(s,'raid')||turn(s)-w.started<2||army.move||army.siege||army.reorg||
    army.men<3000||army.morale<55||enemy.food<12||enemy.treasury<10)return false;
 const target=contacts.slice().sort((a,b)=>b.supply-a.supply)[0];
 if(!target)return false;
 enemy.food-=3;enemy.treasury-=4;
 army.morale-=2;
 w.next.raid=turn(s)+5;
 // A stale report can waste the sortie without disclosing a hidden position.
 if(target.owner===p)offer(s,'raid',actor,1,5,target.id);
 return true;
}
function officerCheck(s,w){
 const p=s.player;
 if(p==='han'||!seat(s,opponent(s))||!atWar(s,p,opponent(s)))return;
 const choices=[];
 for(const c of Object.values(s.world.characters)){
  const id=c.id;
  if(!CHARACTER_CATALOG[id]||CHARACTER_CATALOG[id].fictional||!idle(s,id)||w.steward?.actor===id){
   delete w.idle[id];continue;
  }
  w.idle[id]=(w.idle[id]||0)+1;
  if(w.idle[id]>=4)choices.push(c);
 }
 const candidate=choices.sort((a,b)=>a.loyalty-b.loyalty||w.idle[b.id]-w.idle[a.id])[0];
 if(candidate&&available(s,'officer'))offer(s,'officer',candidate.id,1,4);
}
function unresolved(s,item,diplomacy){
 const p=s.player,id=item.actor,f=s.factions[p];
 if(item.kind==='aid')return record(s,item,'expired');
 if(item.kind==='raid'){
  if(!atWar(s,id,p)||!s.regions.some(r=>r.owner===p&&r.id===item.place))return record(s,item,'ended');
  if(guardAt(s,item.place))return record(s,item,'held');
  const taken=Math.max(0,Math.min(9,Math.floor(f.food)));
  f.food-=taken;s.factions[id].food+=taken;
  const c=s.living?.convoy;
  if(c&&[c.from,c.to].includes(item.place))c.health=Math.max(1,c.health-18);
  return record(s,item,'raided',taken);
 }
 if(item.kind==='ally'){
  if(!allied(s,id)||knownRelation(s,id,p)>10)return record(s,item,'held');
  if(!diplomacy(s,id,p,'break'))return record(s,item,'ended');
  // The player learns of an actual treaty change through the normal courier.
  const rival=opponent(s);
  if(p!=='han'&&atWar(s,p,rival)&&knownRelation(s,id,rival)>=35&&knownRelation(s,rival,id)>=35)
   diplomacy(s,id,rival,'alliance');
  return record(s,item,'awaitNotice');
 }
 if(!idle(s,id)||!atWar(s,p,opponent(s)))return record(s,item,'ended');
 const officer=s.world.characters[id];
 officer.loyalty=clamp(officer.loyalty-20);
 clearNeglect(s,id);
 const left=officer.loyalty<=20&&s.month!==1&&considerDefection(s,id);
 record(s,item,left?'defected':'snub',officer.loyalty);
}
function clearNeglect(s,id){delete s.courtsAI.idle[id]}
export function advanceCourts(s,diplomacy){
 const w=councilState(s);
 if(!w||w.last===turn(s)||w.owner!==s.player)return;
 const p=s.player,now=turn(s),f=s.factions[p];
 w.last=now;
 for(const item of [...w.pending])if(item.until<=now)unresolved(s,item,diplomacy);
 if(w.steward){
  if(!idle(s,w.steward.actor))delete w.steward;
  else{f.food+=3;if(!--w.steward.left)delete w.steward}
 }
 if(w.loan&&w.loan.due<=now){
  const {actor}=w.loan;
  if(!friendly(s,actor))record(s,{actor,kind:'aid'},'ended');
  else if(f.treasury>=8){
   f.treasury-=8;s.factions[actor].treasury+=8;bond(s,actor,6);
   record(s,{actor,kind:'aid'},'repaid');
  }else{bond(s,actor,-12);record(s,{actor,kind:'aid'},'default')}
  delete w.loan;
 }
 if(available(s,'ally')){
  const ally=Object.keys(s.factions).find(id=>id!==p&&allied(s,id)&&knownRelation(s,id,p)<=10);
  if(ally)offer(s,'ally',ally,2,6);
 }
 if(available(s,'aid')&&!w.loan){
  const donor=p==='han'?'shanshan':'egypt';
  const frontier=p==='han'&&s.regions.some(r=>r.id==='hanHexi'&&r.owner===p);
  const need=f.food<40||now-w.started===1&&(frontier||s.wars.some(war=>war.includes(p)));
  if(need&&!w.pending.some(q=>q.kind==='ally'&&q.actor===donor)&&friendly(s,donor)&&s.factions[donor].food>=36&&knownRelation(s,donor,p)>=-10)
   offer(s,'aid',donor,2,8);
 }
 officerCheck(s,w);
}
export function answerCourt(s,id,choice){
 const w=s.courtsAI,p=s.player,f=s.factions[p];
 const item=w?.pending.find(q=>q.id===id);
 if(!item||w.owner!==p||!eligible(s)||s.defeat||turn(s)>=item.until)return false;
 const {actor,kind}=item,other=s.factions[actor];
 if(choice==='pass'&&kind==='aid')record(s,item,'declined');
 else if(choice==='accept'&&kind==='aid'){
  if(!friendly(s,actor)||other.food<18||w.loan)return false;
  other.food-=18;f.food+=18;w.loan={actor,due:turn(s)+3};
  record(s,item,'accepted');
 }else if(choice==='patrol'&&kind==='raid'){
  if(!atWar(s,actor,p)||f.treasury<5||!s.regions.some(r=>r.id===item.place&&r.owner===p))return false;
  f.treasury-=5;record(s,item,'patrolled');
 }else if(choice==='repair'&&kind==='ally'){
  if(!allied(s,actor)||f.treasury<12)return false;
  f.treasury-=12;other.treasury+=12;bond(s,actor,25);record(s,item,'renewed');
 }else if(choice==='appoint'&&kind==='officer'){
  if(!idle(s,actor)||w.steward||f.treasury<7)return false;
  f.treasury-=7;
  const c=s.world.characters[actor];
  c.loyalty=clamp(c.loyalty+15);w.steward={actor,left:3};clearNeglect(s,actor);record(s,item,'appointed');
 }else return false;
 return true;
}
export function validateCourts(s){
 const w=s.courtsAI;
 if(w==null)return;
 const num=Number.isSafeInteger,dict=o=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.values(o).every(num);
 const person=id=>typeof id==='string'&&Object.hasOwn(s.world.characters,id);
 const nation=id=>typeof id==='string'&&id!==s.player&&Object.hasOwn(s.factions,id);
 const valid=(w.last==null||num(w.last))&&w.owner===s.player&&num(w.started)&&num(w.serial)&&dict(w.idle)&&dict(w.next)&&
  Array.isArray(w.pending)&&w.pending.length<=4&&new Set(w.pending.map(q=>q?.kind)).size===w.pending.length&&
  w.pending.every(q=>q&&num(q.id)&&q.id>0&&q.id<=w.serial&&num(q.until)&&['officer','raid','ally','aid'].includes(q.kind)&&
   (q.kind==='officer'?person(q.actor):nation(q.actor))&&(q.kind!=='raid'||s.regions.some(r=>r.id===q.place)))&&
  Array.isArray(w.history)&&w.history.length<=10&&w.history.every(q=>q&&num(q.at)&&num(q.value)&&typeof q.outcome==='string'&&['officer','raid','ally','aid'].includes(q.kind)&&(q.kind==='officer'?person(q.actor):nation(q.actor)))&&
  (!w.loan||nation(w.loan.actor)&&num(w.loan.due))&&(!w.steward||person(w.steward.actor)&&[1,2,3].includes(w.steward.left));
 if(!valid)throw new Error('Invalid court events');
}
