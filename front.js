// Shared rules are read by the engine and its UI forecast. The calibration
// tool runs a fresh Node process for each setting with paired campaign seeds.
export const balance={veteran:1.98,shipping:1.35,clemency:18,defence:1.03,rotation:3000,screen:1.12,reliefMonths:8,occupationRisk:45,coastal:false,centralReserve:null,entrench:1.18,sortieFood:18,rapidSortie:true,loanFloor:12,passPlan:3,waveSize:2,levyTerm:4,taxBuffer:48,peaceReserve:true,pursuit:true,sortieMargin:1};
const italy=new Set(['italiaN','picenum','roma','italiaS']);
const overseas=new Set(['illyricum','epirus','achaia','africa','sicilia','anatolia','syria','hispaniaS','hispaniaN']);
export function occupation(s,r){
 if(!s.front||!civil(s,'caesar','senate')||r.owner!=='caesar'||!italy.has(r.id))return;
 const f=s.factions.caesar;
 if(s.front.noAmnesty||f.legitimacy<35||f.food<10||time(s)-(r.lastAmnesty??-Infinity)<24)return;
 f.food-=4;f.legitimacy-=2;r.lastAmnesty=time(s);
 r.loyalty=cap(r.loyalty+balance.clemency);
}
// Per-campaign field service. A casualty is debited by resolveBattle only.
const roman=id=>id==='caesar'||id==='senate';
const time=s=>s.year*12+s.month;
const site=(s,id)=>s.regions.find(r=>r.id===id);
const cap=x=>Math.max(0,Math.min(100,x));
// Eurasian campaigns already have a route planner and court budgets.
// Keep scoring and player projects, but don't let a second planner spend
// their reserves or redirect an expedition to a victory objective.
export function campaignPlanner(s){
 return !s.eurasia&&(!roman(s.player)||!!s.front||civil(s,'caesar','senate'));
}
export const civil=(s,a,b)=>!s.eurasia&&roman(s.player)&&s.scenario!=='revolution'&&!s.localCampaign&&roman(a)&&roman(b)&&a!==b&&s.wars.some(w=>w.includes(a)&&w.includes(b));
export function ledger(s){
 return s.front??={care:[],captives:[],returned:0,history:[],operations:{},routes:{},levies:{},tradition:{},exchanges:0,opened:time(s)};
}
export function validateFront(s){
 const w=s.front;if(!w)return;
 if(w.chamber){
  const c=w.chamber;
  for(const id of ['caesar','senate'])if(c[id]!=null&&(!Number.isInteger(c[id])||c[id]<0||c[id]>quorum))throw Error('Invalid vote');
  if(!Number.isInteger(c.session)||(c.candidate&&(!roman(c.candidate)||c[c.candidate]!==quorum||!Number.isInteger(c.debate))))throw Error('Invalid assembly');
 }
 for(const k of ['care','captives','history'])if(!Array.isArray(w[k]))throw Error('Invalid field register');
 for(const p of [...w.care,...w.captives])if(!Number.isSafeInteger(p.count)||p.count<=0||!roman(p.owner)||!Number.isInteger(p.due))throw Error('Invalid casualty batch');
}
export function losses(s,a,n,won,captor,side){
 if(s.world?.imperium?.enabled===false||!civil(s,a.owner,captor)||!n)return;
 const w=ledger(s),now=time(s),stats=side.casualties??={dead:0,wounded:0,lost:0,captured:0,deserted:0,detached:0};
 const split={wounded:Math.floor(n*(won?.44:.32)),captured:won?0:Math.floor(n*.16),lost:Math.floor(n*.08),deserted:Math.floor(n*(a.morale<40?.13:.05)),detached:Math.floor(n*.10)};
 split.dead=n-Object.values(split).reduce((x,y)=>x+y,0);
 for(const [k,v] of Object.entries(split))stats[k]+=v;
 const batch={owner:a.owner,id:a.id,experience:a.experience,due:now+2};
 if(split.captured)w.captives.push({...batch,captor,count:split.captured});
 for(const [kind,count,delay] of [['wounded',split.wounded,a.owner==='caesar'?1:2],['detached',split.detached,-1],['lost',Math.floor(split.lost/2),3]])
  if(count)w.care.push({...batch,kind,count,due:batch.due+delay});
 w.tradition[a.id]={name:a.name,experience:a.experience,owner:a.owner};
 a.organization=cap((a.organization??85)-(won?9:26));
}
// Survivors with no friendly retreat are interned, separate from casualties
// sustained in the battle. Their later exchange cannot pay out twice.
export function surrender(s,u,captor,report){
 if(!s.front||u.men<=0||!civil(s,u.owner,captor))return;
 s.front.captives.push({owner:u.owner,id:u.id,count:u.men,captor,due:time(s)+2,experience:u.experience});
 report.interned=(report.interned||0)+u.men;
 u.men=0;
}

// Public ratification of the supreme command. Each session seats one
// delegation. There is no elapsed-time award: the sponsor must fund the
// session, keep an army in Italy and secure the capital through the vote.
export const quorum=14;
export function resistingSiege(s,owner,notice){
 if(!s.front||!civil(s,'caesar','senate'))return false;
 // A courier can be recalled if the last provincial seat itself is
 // under siege. An attack on an outlying district cannot renew grace.
 if(notice&&s.regions.filter(r=>r.owner===owner).length!==1)return false;
 return s.armies.some(a=>a.owner!==owner&&roman(a.owner)&&a.men>0&&a.siege?.remaining>0&&
  !a.siege.localEntityId&&site(s,a.siege.region)?.owner===owner);
}
export function convention(s,owner,departing=[]){
 const rival=owner==='caesar'?'senate':'caesar',f=s.factions[owner],w=s.front;
 const chamber=w?.chamber||{},votes=chamber[owner]||0,opposition=chamber[rival]||0;
 const capital=site(s,'roma')?.owner===owner;
 const italian=s.regions.filter(r=>italy.has(r.id)&&r.owner===owner).length;
 const army=s.armies.some(a=>!departing.includes(a.id)&&a.owner===owner&&a.men>=1800&&a.morale>=40&&italy.has(a.region)&&!a.move&&!a.siege&&site(s,a.region)?.owner===owner);
 const held=capital&&italian>=2&&army&&!s.armies.some(a=>a.siege?.region==='roma');
 const cost=f?.food>=12?'grain':f?.treasury>=5?'cash':f?.manpower>=1400?'service':null;
 const session=Math.floor(time(s)/3);
 const active=!!w&&civil(s,owner,rival)&&!s.defeat&&!s.victory&&!s.peacefulVictory;
 const open=active&&held&&chamber.session!==session&&votes<quorum&&!!cost;
 return {active,capital,italian,army,held,cost,session,open,votes,opposition,rival};
}
// A government close to ratification has a reason to reject a status-quo
// truce. An army that just secured disputed land can instead accept its
// recognition to protect gains. Only own holdings and public seats matter.
// Paid embassies can rebuild trust once after the civil war. Repeated
// gifts or a new declaration of war cannot farm the reconciliation bonus.
export function reconcile(s,actor,target,before,after,log){
 if(!s.front||!roman(actor)||!roman(target)||actor===target||before>=0||after<0||
    s.wars.some(w=>w.includes(actor))||s.front.reconciled?.[actor])return;
 (s.front.reconciled??={})[actor]=time(s);
 const f=s.factions[actor],gain=Math.min(8,100-f.stability);
 f.stability+=gain;
 if(actor===s.player)log(s,'Relations normalized after the civil war · stability +'+gain,'内战双方恢复正常往来 · 稳定 +'+gain);
}
export function stalledAssembly(s){
 const c=s.front?.chamber;
 if(!Number.isInteger(c?.session)||c.candidate)return false;
 // A solvent command which can still convene has a credible alternative
 // to a truce. Stale seats alone must never bar an armistice indefinitely.
 if(['caesar','senate'].some(id=>convention(s,id).held&&convention(s,id).cost))return false;
 return Math.floor(time(s)/3)-c.session>=10;
}
// Allow a solvent field command one campaigning season to contest Italy.
// A broken command, a stalled vote or a later truce can still negotiate.
export function sustainCampaign(s,id,other){
 if(s.difficulty!=='expert'||!s.front||!civil(s,id,other)||stalledAssembly(s))return false;
 const age=time(s)-s.front.opened,f=s.factions[id];
 return age>=0&&age<18&&f.food>=8&&f.treasury>=6&&f.stability>=35&&
  s.armies.some(a=>a.owner===id&&a.men>=4500&&a.morale>=50&&
   (italy.has(a.region)||a.region==='cisalpine'||italy.has(a.move?.to)));
}
// A diplomatic focus and the ordinary foreign office must not work
// against a viable bid for command. Never suppress a player's letter.
export function pursueMandate(s,id,other){
 if(!s.difficulty||!s.front||!civil(s,id,other)||stalledAssembly(s))return false;
 const q=convention(s,id),f=s.factions[id];
 return sustainCampaign(s,id,other)||(time(s)-s.front.opened<60&&q.held&&q.votes>=2&&!!q.cost&&f.stability>=25&&q.votes>=q.opposition);
}
export function peaceInterest(s,id,other){
 if(!s.front||!civil(s,id,other))return 'normal';
 if(seekSettlement(s,id,other))return 'secure';
 if(pursueMandate(s,id,other))return 'contest';
 const q=convention(s,id);
 const own=s.regions.filter(r=>r.owner===id);
 const f=s.factions[id];
 if(!stalledAssembly(s)&&(q.votes>=6||q.held&&q.votes>=3&&f.food>=25&&f.treasury>=40)&&q.votes>=q.opposition&&f.stability>=25&&s.armies.some(a=>a.owner===id&&a.men>=1800))return 'contest';
 const gains=own.filter(r=>r.administrativeStatus==='occupied'||Number.isInteger(r.lastChest)&&time(s)-r.lastChest<18);
 if(q.votes<6&&gains.length&&q.capital&&(f.treasury<40||f.food<25||gains.length>=2))return 'secure';
 return 'normal';
}
export function petition(s,owner){
 const q=convention(s,owner);
 if(!q.open)return false;
 const f=s.factions[owner];
 if(q.cost==='grain')f.food-=4;
 else if(q.cost==='cash')f.treasury-=3;
 else f.manpower-=300;
 const c=s.front.chamber??={};
 c.session=q.session;c[owner]=q.votes+1;
 return true;
}
// Only the two belligerents' own field reports count. A raid against
// a token detachment cannot create a mandate for capitulation.
export function fieldTerms(s,id){
 const q=convention(s,id),f=s.factions[id];
 let margin=0,loss=0;
 for(const b of s.battles||[]){
  const age=time(s)-time(b);
  if(age<0||age>17||![id,q.rival].includes(b.attacker.owner)||
    b.defender.owner!==(b.attacker.owner===id?q.rival:id)||
    Math.min(b.attacker.men,b.defender.men)<1500)continue;
  const attacking=b.attacker.owner===id;
  if(attacking===b.attackerWins){margin++;loss+=attacking?b.lossD:b.lossA}
  else margin--;
 }
 const eligible=q.active&&q.held&&q.italian>=3&&margin>=3&&loss>=5500;
 const last=s.front?.lastTerms?.[id];
 const advanced=last==null||loss>(s.front.lastClaims?.[id]||0)||q.italian>(s.front.lastControl?.[id]||0);
 return {margin,loss,eligible,ready:eligible&&advanced&&!s.front.chamber?.candidate&&f.treasury>=12&&f.food>=12&&
  !s.front.parley&&time(s)-(s.front.lastTerms?.[id]??-Infinity)>=12};
}
export function offerTerms(s,id){
 const claim=fieldTerms(s,id);
 if(!claim.ready)return false;
 (s.front.lastClaims??={})[id]=claim.loss;
 (s.front.lastControl??={})[id]=convention(s,id).italian;
 const f=s.factions[id];f.treasury-=6;f.food-=6;
 (s.front.lastTerms??={})[id]=time(s);
 s.front.parley={id,due:time(s)+4};
 return true;
}
export function answerTerms(s,id,accept){
 const p=s.front?.parley;
 if(!p||p.id===id||!roman(id)||p.answer!==undefined||!civil(s,id,p.id))return false;
 p.answer=!!accept;return true;
}
function negotiate(s,automatic,settle,log){
 const w=s.front;
 if(!w.parley){
  for(const id of ['caesar','senate']){
   // Fund a first demand while retaining a reserve for replacements. If
   // rejected, reconsider only after securing the entire peninsula.
   const f=s.factions[id],q=convention(s,id);
   if((automatic||id!==s.player)&&q.held&&q.votes<10&&f.treasury>=18&&f.food>=16&&
      (w.lastTerms?.[id]==null||q.italian===4)&&offerTerms(s,id)){
    log(s,'Field terms offered. Retake Rome or contest Italy within four months.','前线提出议降。四个月内反攻罗马或夺回意大利地区可中断。');
    break;
   }
  }
  return false;
 }
 const p=w.parley,id=p.id,other=id==='caesar'?'senate':'caesar';
 if(p.answer===false||!fieldTerms(s,id).eligible){
  delete w.parley;log(s,'Field talks broke down.','前线议降中断。');return false;
 }
 if(time(s)<p.due)return false;
 delete w.parley;
 // Silence is not acceptance. AI governments use the ordinary peace
 // evaluation, including their own strength and delivered estimates.
 const human=other===s.player&&!automatic;
 if((human&&p.answer!==true)||!settle(s,id,other,'peace',{acceptedByPlayer:human})){
  log(s,'The opposing command declined the field terms.','对方拒绝议降。');return false;
 }
 w.fieldPeace={id,date:time(s)};s.victor=id;
 delete s.world.romanVictoryNotice;delete s.world.romanDefeatNotice;
 if(id===s.player)s.victory=true;
 else{s.defeat=true;s.defeatDate={year:s.year,month:s.month}}
 log(s,'The opposing command accepted field terms and stood down.','对方接受前线议降，停止军事抵抗。');
 return true;
}
export function convene(s,automatic,settle,log){
 if(!s.front||s.defeat||s.victory||!civil(s,'caesar','senate'))return;
 if(negotiate(s,automatic,settle,log))return;
 for(const owner of ['caesar','senate']){
  const q=convention(s,owner);
  if(!q.active)continue;
  const c=s.front.chamber;
  if(c?.candidate===owner&&!q.held){
   delete c.candidate;delete c.debate;c[owner]=Math.max(0,q.votes-2);
   log(s,'The assembly lost its quorum. Two delegations withdrew.','大会失去议事条件，两席撤回支持。');
   continue;
  }
  if(!q.held)continue;
  if(q.open&&(owner!==s.player||automatic)&&petition(s,owner)){
   if([7,quorum-1].includes(q.votes+1))log(s,'Public pledges for '+(owner==='caesar'?'Caesar':'the Senate')+' · '+(q.votes+1)+'/'+quorum,(owner==='caesar'?'凯撒':'元老院')+'获统帅权支持 · '+(q.votes+1)+'/'+quorum);
  }
  if(s.front.chamber?.[owner]!==quorum)continue;
  const vote=s.front.chamber;
  if(!vote.candidate){
   vote.candidate=owner;vote.debate=time(s);
   log(s,'Final vote in six months. Contest Rome, isolate Italy or dislodge the field command.','统帅权表决将在六个月后举行。可争夺罗马、孤立首都或驱逐驻意主力。');
  }else if(vote.candidate===owner&&time(s)-vote.debate>=6&&settle(s,owner,q.rival,'peace',{acceptedTerms:true})){
   delete s.front.parley;vote.ratified=owner;vote.date=time(s);s.victor=owner;
   delete s.world.romanVictoryNotice;delete s.world.romanDefeatNotice;
   if(owner===s.player)s.victory=true;
   else{s.defeat=true;s.defeatDate={year:s.year,month:s.month}}
   log(s,'The assembly ratified a single command. Provincial armies stand down under the truce.','大会授予唯一统帅权。各行省依协议停战，保留属地与军队。');
  }
 }
}

// A town funds returning households and restores civil administration.
// Peace qualification still requires twelve consecutive secure months.
export function civilRelief(s,id,commit=false){
 const w=s.front,f=s.factions[id];
 if(!w||!roman(id)||s.defeat||s.victory||s.peacefulVictory||s.wars.some(pair=>pair.includes(id))||
    !f||f.treasury<22||f.food<18||time(s)-(w.reliefDate?.[id]??-Infinity)<6||
    !(f.stability<55||f.legitimacy<40))return;
 const town=s.regions.filter(r=>r.owner===id&&!s.armies.some(a=>a.siege?.region===r.id)).sort((a,b)=>a.loyalty-b.loyalty)[0];
 if(!town)return;
 if(commit){
  (w.reliefDate??={})[id]=time(s);
  f.treasury-=10;f.food-=8;
  town.loyalty=cap(town.loyalty+6);f.stability=cap(f.stability+5);f.legitimacy=cap(f.legitimacy+3);
 }
 return town.id;
}
// Retain the standards and a cadre. Personnel move once from payroll
// to reserves. No cash, weapons or rations are created on release.
export function discharge(s,id,commit=false){
 const w=s.front,f=s.factions[id];
 if(!w||!roman(id)||(s.defeat&&s.player===id)||!f||s.wars.some(pair=>pair.includes(id))||
    time(s)-(w.releaseDate?.[id]??-Infinity)<3)return;
 const army=s.armies.filter(a=>a.owner===id&&!a.move&&!a.reorg&&!a.siege&&a.men>=1500&&
    site(s,a.region)?.owner===id&&!s.armies.some(b=>b.siege?.region===a.region))
    .sort((a,b)=>b.men-a.men)[0];
 if(!army)return;
 const count=Math.min(3000,army.men-1200,Math.floor(army.men/2));
 if(commit){
  (w.releaseDate??={})[id]=time(s);
  if(army.mounted)army.mounted=Math.floor(army.mounted*(army.men-count)/army.men);
  army.men-=count;f.manpower+=count;
 }
 return {army,count};
}
export function fieldAction(s,id,kind,owner=s.player){
 const w=ledger(s),f=s.factions[owner],a=s.armies.find(u=>u.id===id&&u.owner===owner&&u.men>0);
 if(!roman(owner)||s.defeat||!f)return false;
 const home=a&&!a.move&&!a.siege&&!a.reorg&&site(s,a.region)?.owner===owner;
 const own=w.captives.find(p=>p.owner===owner),other=w.captives.find(p=>p.captor===owner);
 const market=a&&s.markets?.regions?.[a.region]?.goods?.grain;
 if(kind==='discharge')return !!discharge(s,owner,true);
 if(kind==='recoverTown')return !!civilRelief(s,owner,true);
 if(kind==='petition')return petition(s,owner);
 if(kind==='amnestyPolicy'&&owner==='caesar'){w.noAmnesty=!w.noAmnesty;return true}
 if(kind==='payPolicy'){
  const policy=w.inKind??={};policy[owner]=!policy[owner];return true;
 }
 if(kind==='grain'&&home&&market?.stock>=1&&market.price>0&&f.treasury>=market.price){
  market.stock--;market.consumed=(market.consumed||0)+1;
  f.treasury-=market.price;f.food+=4;
 }else if(kind==='bonds'&&!w.bonds?.[owner]&&f.stability>=35&&f.legitimacy>=35&&f.treasury>=-24&&
  s.regions.filter(r=>r.owner===owner&&r.loyalty>=50).reduce((n,r)=>n+r.tax,0)>=6){
  w.bonds??={};w.bonds[owner]={due:36,start:time(s)};
  f.treasury+=30;f.legitimacy-=3;
 }else if(kind==='exchange'&&own&&other){
  const n=Math.min(own.count,other.count);
  for(const p of [own,other]){s.factions[p.owner].manpower+=n;p.count-=n}
  w.exchanges+=n;
 }else if(kind==='ransom'&&own){
  const price=Math.ceil(own.count/120);
  if(f.treasury<price)return false;
  f.treasury-=price;s.factions[own.captor].treasury+=price;f.manpower+=own.count;own.count=0;
 }else if(kind==='enlist'&&other&&f.treasury>=6&&f.food>=3&&time(s)>=other.due){
  f.treasury-=6;f.food-=3;f.manpower+=Math.floor(other.count/2);f.legitimacy=cap(f.legitimacy-2);
  s.factions[other.owner].manpower+=Math.ceil(other.count/2);other.count=0;
 }else if(kind==='depot'&&home&&f.treasury>=14&&f.food>=6&&site(s,a.region).depot!==owner){
  f.treasury-=14;f.food-=6;site(s,a.region).depot=owner;
 }else if(kind==='levyGrain'&&home&&f.food>=24&&f.manpower>=600&&f.stability>=12&&a.men<=13400&&a.lastReinforcedAt!==time(s)&&time(s)-(a.lastLevy??-Infinity)>=3){
  f.food-=16;f.manpower-=600;f.stability-=2;
  a.experience=Math.round(a.men*a.experience*100/(a.men+600))/100;
  a.men+=600;a.lastLevy=a.lastReinforcedAt=time(s);a.organization=cap((a.organization??80)-12);
 }else if(kind==='draft'&&home&&f.treasury>=8&&f.food>=4&&f.manpower>=600&&a.men<=13400&&a.lastDraft!==time(s)&&a.lastReinforcedAt!==time(s)){
  f.treasury-=8;f.food-=4;f.manpower-=600;
  a.experience=Math.round(100*a.experience*a.men/(a.men+600))/100;a.men+=600;
  a.organization=cap((a.organization??80)-10);a.lastDraft=time(s);a.lastReinforcedAt=time(s);
 }else if(kind==='aid'&&home&&f.treasury>=4&&f.food>=2){
  const p=w.care.find(p=>p.id===id&&p.owner===owner&&p.due>time(s)+1);
  if(!p)return false;
  p.due--;f.treasury-=4;f.food-=2;
 }else if(kind==='train'&&home&&f.treasury>=12&&a.skill<5&&!a.school){
  f.treasury-=12;a.school=3;
 }else return false;
 w.captives=w.captives.filter(p=>p.count);return true;
}
export function recover(s){
 const w=s.front;if(!w)return;
 for(const [id,debt] of Object.entries(w.bonds||{})){
  const f=s.factions[id],today=time(s);
  if(today<=debt.start||today===debt.last)continue;
  debt.last=today;
  const charge=Math.min(3,debt.due,Math.max(0,f.treasury));
  if(charge<Math.min(3,debt.due))f.stability=cap(f.stability-1);
  debt.due-=charge;f.treasury-=charge;
  if(!debt.due)delete w.bonds[id];
 }
 w.care=w.care.filter(p=>{
  if(time(s)<p.due)return true;
  const f=s.factions[p.owner],a=s.armies.find(u=>u.owner===p.owner&&u.id===p.id&&u.men>0);
  const home=a&&!a.move&&!a.siege&&site(s,a.region)?.owner===p.owner;
  if((!home||f.food<2||f.treasury<1)&&time(s)-p.due<3)return true;
  if(home&&f.food>=2&&f.treasury>=1){
   f.food--;f.treasury--;
   const n=Math.max(0,Math.min(p.count,14000-a.men));if(n&&Number.isFinite(p.experience))a.experience=Math.round(100*(a.experience*a.men+n*p.experience)/(a.men+n))/100;a.men+=n;f.manpower+=p.count-n;
  }else f.manpower+=p.count;
  w.returned+=p.count;w.restored??={};w.restored[p.owner]=(w.restored[p.owner]||0)+p.count;return false;
 });
 for(const a of s.armies.filter(u=>roman(u.owner)&&u.men>0)){
  const rest=!a.move&&!a.siege&&site(s,a.region)?.owner===a.owner&&s.factions[a.owner].food>0;
  if(rest){
   a.organization=cap((a.organization??85)+(a.owner==='caesar'?10:7));
   a.fatigue=Math.max(0,(a.fatigue||0)-9);
   if(a.morale<65&&s.factions[a.owner].treasury>=0)a.morale=Math.min(65,a.morale+3);
   if(a.school&&!--a.school){a.skill=Math.min(5,a.skill+1);w.graduates??={};w.graduates[a.owner]=(w.graduates[a.owner]||0)+1}
  }else a.organization=Math.max(30,(a.organization??85)-3);
 }
}

// The encounter is resolved only after both columns actually travel this month.
export function intersect(s,previous,log){
 const moving=s.armies.filter(a=>a.move&&!a.move.sea&&!a.move.paused&&!a.move.blocked&&a.men>0&&a.move.progress>(previous.get(a)||0));
 const stopped=new Set();
 for(const a of moving){
  if(stopped.has(a))continue;
  const b=moving.find(b=>!stopped.has(b)&&b.region===a.move.to&&b.move.to===a.region&&civil(s,a.owner,b.owner)&&a.move.progress+b.move.progress>=1);
  if(!b)continue;
  const route=site(s,a.region),end=site(s,b.region);
  const score=u=>u.skill*2+Math.min(6,(u.mounted||0)*20/u.men)+u.morale/20-(u.fatigue||0)/12+
    (u.move.pace==='cautious'?4:0)+(u.move.tactic==='reserve'?3:0)-(u.men/5000);
  const scout=score(a)>=score(b)?a:b,other=scout===a?b:a;
  const narrow=[route,end].some(r=>['forest','hills'].includes(r?.terrain));
  const evade=scout.move.pace==='cautious'&&score(scout)-score(other)>(narrow?7:4)&&scout.provisions>=3;
  if(evade){scout.provisions-=3;scout.fatigue=cap((scout.fatigue||0)+10);stopped.add(a);stopped.add(b);continue}
  const defend=scout.move.progress<1&&other.move.progress===1?scout:other;
  const attack=defend===a?b:a;
  for(const u of moving.filter(u=>u.region===defend.region&&u.owner===defend.owner&&u.move?.to===attack.region)){
   stopped.add(u);u.move=null;u.order={kind:'hold',target:null};u.siege=null;
   u.fatigue=cap((u.fatigue||0)+5);
  }
  stopped.add(attack);
  if([a.owner,b.owner].includes(s.player))log(s,'Opposing columns blocked the road. One column has turned to defend its approach.','敌我纵队在路上接触，一方停止推进，转入阻击。');
 }
}
export function militia(s,a,r){
 if(!civil(s,a.owner,r.owner)||r.fort>0||r.loyalty<55||!s.front)return false;
 const w=s.front,f=s.factions[r.owner];
 if(w.levies[r.id]?.owner===r.owner)return true;
 const n=Math.min(900,Math.floor((r.tax+r.food)*40+r.loyalty*2));
 if(!(n>0)||f.manpower<n||f.food<2||f.treasury<3||a.men>n*15)return false;
 f.manpower-=n;f.food-=2;f.treasury-=3;
 w.levies[r.id]={owner:r.owner,n};return true;
}
export function lines(s,adjacent){
 const w=ledger(s);
 for(const [id,p] of Object.entries(w.levies)){
  if(!s.armies.some(a=>a.siege?.region===id)){
   if(site(s,id)?.owner===p.owner)s.factions[p.owner].manpower+=p.n;
   delete w.levies[id];
  }
 }
 for(const id of ['caesar','senate']){
  const bases=s.regions.filter(r=>r.owner===id);
  const queue=bases.filter(r=>!s.armies.some(a=>a.siege?.region===r.id)&&
   (r.id==='roma'||r.id==='cisalpine'||r.food>=5||r.depot===id)).map(r=>[r.id]);
  const network=new Map();
  for(const path of queue){
   const here=path.at(-1);if(network.has(here))continue;
   network.set(here,path);
   for(const e of adjacent(here)){
    if(network.has(e.to)||!bases.some(r=>r.id===e.to)||s.armies.some(a=>a.siege?.region===e.to))continue;
    if(e.sea&&s.factions[id].treasury<5)continue;
    queue.push([...path,e.to]);
   }
  }
  const f=s.factions[id];
  for(const u of s.armies.filter(u=>u.owner===id)){
   const path=network.get(u.region)||[];
   w.routes[u.id]=path;
   if(!path.length&&!u.move&&!u.siege&&u.provisions>0)u.provisions--;
   
  }
 }
}
// Diluting a veteran core below two experience points should gradually
// erode its advantage instead of wiping out all training at once.
export function cadre(u){
 return u.owner==='caesar'?Math.max(0,Math.min(1,(u.experience||0)-1)):0;
}
// A prepared second line can face a second approach. Detached, shaken
// and exhausted formations do not count towards the screen.
export function coverFlanks(s,defenders,target){
 if(!s.front||!civil(s,'caesar','senate'))return false;
 return defenders.filter(a=>a.owner===target.owner&&a.region===target.id&&
  !a.move&&!a.siege&&!a.reorg&&a.men>=1400&&a.morale>=55&&
  (a.organization??85)>=65&&(a.fatigue||0)<=35&&['guard','defend'].includes(a.order?.kind)).length>=2;
}
export function power(s,u,r){
 if(!s.front||!roman(u.owner)||!civil(s,'caesar','senate'))return 1;
 const local=s.front.routes[u.id];
 const quality=(u.organization??85)/500+.83;
 const defending=u.region===r.id;
 let veteran=1+cadre(u)*((defending?balance.defence:balance.veteran)-1);
 const alert=defending&&s.armies.some(b=>b!==u&&b.owner===u.owner&&b.region===u.region&&!b.move&&!b.siege&&!b.reorg&&b.men>=1600&&b.morale>=50&&(b.organization??85)>=60);
 const prepared=alert&&r.owner===u.owner&&u.morale>=50?balance.screen:1;
 // Veterans can organize a second line at a prepared home station.
 // A marching column or a lone garrison receives no extra benefit.
 if(prepared>1&&u.order?.kind==='defend'&&(u.organization??85)>=65&&
    (u.fatigue||0)<35&&(local?.length||u.provisions>0))
  veteran=1+cadre(u)*(balance.entrench-1);
 const cohesion=u.owner==='senate'&&s.factions.senate.stability<45?.92:1;
 const width=['hills','forest'].includes(r.terrain)?6000:12000;
 // A local watch knows the approaches. A second formation must still be
 // present, and the watch cannot screen while marching or reorganizing.
 const watch=prepared>1&&u.order?.kind==='guard'&&s.armies.some(a=>
  a.owner===u.owner&&a.region===r.id&&a.musterRegion===r.id&&a.order?.kind==='guard'&&
  !a.move&&!a.siege&&!a.reorg&&a.men>=1500);
 return (watch?prepared+.04:prepared)*veteran*cohesion*quality*(1-Math.min(.16,(u.fatigue||0)/600))*
  (local?.length===0&&!(u.provisions>0) ? .88 : 1)*
  (.7+.3*Math.min(1,width/Math.max(1,u.men)));
}

export function strategy(s,owner,targets,owned){
 const w=s.front;
 if(!w||!roman(owner)||!targets.length||!civil(s,'caesar','senate'))return;
 const f=s.factions[owner],prev=w.operations[owner],now=time(s);
 const base=owned.find(r=>r.id==='roma')||owned.find(r=>r.id==='cisalpine')||owned[0];
 const posture=s.doctrines?.[owner]||(f.food<18?'raid':owner==='caesar'?'rush':'guard');
 if(prev&&prev.end>now&&prev.base===base?.id&&prev.posture===posture&&targets.some(r=>r.id===prev.target))return prev;
 const score=r=>r.food*(posture==='raid'?5:1)+r.tax+(r.id==='roma'?17:0)+(r.id==='italiaN'?11:0)+(r.id==='cisalpine'?9:0)
  -(base?Math.hypot(base.x-r.x,base.y-r.y)/16:0);
 const target=targets.slice().sort((a,b)=>score(b)-score(a))[0];
 return w.operations[owner]={base:base?.id,target:target.id,posture,end:now+(posture==='rush'?6:12)};
}
// Give the operational planner the first call on the field command only
// while there is a separate reserve. Existing approved plans keep their units.
export function localCommand(s,a){
 if(!s.front||!civil(s,'caesar','senate'))return false;
 // Leave the veteran spearhead with the theatre commander when a
 // second force can cover the pass. Otherwise automatic plans can split
 // the Italian advance before the senior commander has issued orders.
 if(a.id==='xiii'&&a.owner==='caesar'&&['hard','expert'].includes(s.difficulty)&&
   ['cisalpine','italiaN','roma'].includes(a.region)&&site(s,a.region)?.owner===a.owner&&
   s.armies.some(b=>b!==a&&b.owner===a.owner&&b.men>=2500&&!b.move&&!b.siege&&
    ['narbo','cisalpine','italiaN','roma'].includes(b.region)))return true;
 if(a.region==='narbo'&&site(s,'narbo')?.owner===a.owner&&site(s,'cisalpine')?.owner==='senate'&&
    (a.owner==='caesar'||['hard','expert'].includes(s.difficulty))&&
    s.armies.some(b=>b!==a&&b.owner===a.owner&&b.region===a.region&&!b.move&&!b.siege&&b.men>=1400))return true;
 if(westWing(s,a)&&s.factions.senate.food>=18&&s.armies.some(b=>westWing(s,b)&&b.region!==a.region))return true;
 if(a.owner==='senate'&&((balance.centralReserve??(s.front.italianPlan==='hold'))&&['hard','expert'].includes(s.difficulty)||!['hard','expert'].includes(s.difficulty))&&['italy','pompey'].includes(a.id)&&['roma','italiaN'].includes(a.region)&&site(s,'italiaN')?.owner==='senate'&&site(s,'roma')?.owner==='senate'&&site(s,'cisalpine')?.owner!=='senate')
  return s.armies.some(b=>b!==a&&b.owner===a.owner&&['italy','pompey'].includes(b.id)&&b.men>=3200);
 if(s.front.chamber?.[a.owner]>=4&&italy.has(a.region)&&site(s,'roma')?.owner===a.owner&&a.men>=1800&&
   !s.armies.some(b=>b!==a&&b.owner===a.owner&&italy.has(b.region)&&b.men>=1800&&!b.move&&!b.siege))return true;
 if(a.owner!=='caesar'||a.id!=='xiii')return false;
 if(!italy.has(a.region)&&a.region!=='cisalpine')return false;
 return !s.armies.some(b=>b!==a&&b.owner===a.owner&&!b.move&&!b.siege&&b.men>=3000&&(italy.has(b.region)||b.region==='cisalpine'));
}
export function recentSetback(s,owner,to){
 const seen=(s.battles||[]).filter(b=>b.region===to&&time(s)>=time(b)&&time(s)-time(b)<=6&&
  (b.attacker.owner===owner||b.defender.owner===owner));
 let losses=0;
 for(const b of seen){
  if((b.attackerWins?b.attacker.owner:b.defender.owner)===owner)break;
  if(b.attacker.owner===owner)losses++;
 }
 return losses;
}
// Remember a supply withdrawal until the previous station can support
// the column again. This only affects discretionary friendly transfers.
export function overloadedReturn(s,a,to){
 const previous=a.lastRelief;
 if(!previous||previous.from!==to||time(s)-previous.at>balance.reliefMonths||!s.front||!civil(s,'caesar','senate'))return false;
 const district=site(s,to);
 // An insecure occupation can justify returning to defend it despite the strain.
 if(district?.owner!==a.owner||s.armies.some(b=>b.siege?.region===to)||
    (district.administrativeStatus==='occupied'&&district.loyalty<balance.occupationRisk))return false;
 const load=s.armies.filter(b=>b!==a&&b.owner===a.owner&&b.men>0&&
  (b.move?b.move.to===to:b.region===to)).reduce((n,b)=>n+b.men,a.men);
 return load>district.supply*1000||district.administrativeStatus==='occupied'&&!district.depot;
}
export function backtrack(s,a,to){
 if(!s.front||!roman(a.owner)||!civil(s,'caesar','senate'))return false;
 const last=a.journeyHistory?.findLast(j=>j.kind==='departure');
 if(!last||last.from!==to||last.to!==a.region||time(s)-time(last)>4)return false;
 const here=site(s,a.region),end=site(s,to);
 // Never strand a retreat, cut a relief column off or prevent recapture.
 return here?.owner===a.owner&&end?.owner===a.owner&&a.morale>=50&&
  !s.armies.some(b=>b.owner===a.owner&&b.region===to&&b.men>0&&b.morale<50)&&
  !(end.administrativeStatus==='occupied'&&end.loyalty<35)&&
  !s.armies.some(b=>b.siege?.region===to);
}
// Do not exhaust the next payroll on discretionary purchases.
function buyReserveGrain(s,a){
 const f=s.factions[a.owner],g=s.markets?.regions?.[a.region]?.goods?.grain;
 if(['hard','expert'].includes(s.difficulty)&&civil(s,'caesar','senate')&&
    (f.treasury-(g?.price||0)<10||g?.stock<=Math.max(1,g?.consumption||0)))return false;
 return fieldAction(s,a.id,'grain',a.owner);
}
export function fieldOrders(s,a,plan,threats,estimate,issue){
 if(!plan)return false;
 const f=s.factions[a.owner],here=site(s,a.region);
 if(here?.owner!==a.owner)return false;
 if(f.food<10&&f.treasury>12&&buyReserveGrain(s,a))return true;
 if(f.treasury<10&&f.stability>=50&&f.food>=10&&fieldAction(s,a.id,'bonds',a.owner))return true;
 const alone=!s.armies.some(b=>b!==a&&b.owner===a.owner&&!b.move&&b.men>0&&b.region===a.region);
 if(a.men<4500&&f.treasury<15&&f.food>=48&&f.stability>=35&&fieldAction(s,a.id,'levyGrain',a.owner))return true;
 // At an isolated pass a second guard would sit out the engagement.
 // Commit rested line units when an enemy is reported on the approach.
 if(a.owner==='caesar'&&here.id==='narbo'&&!alone&&a.men>=1400&&a.morale>=50&&
    (a.organization??85)>=60&&threats.some(r=>r.id==='cisalpine')&&
    s.armies.some(b=>b!==a&&b.owner===a.owner&&b.region===here.id&&b.men>=1400&&!b.move&&!b.reorg&&!b.siege)){
  return a.order?.kind==='defend'||issue(s,a.id,'defend',null,a.owner).ok;
 }
 // Keep a port watch rather than moving the same army back and forth
 // across the strait when neither station reports hostile access.
 if(['africa','sicilia'].includes(here.id)&&a.owner==='senate'&&!threats.length&&alone&&f.treasury<35&&
    s.armies.some(b=>b.owner===a.owner&&b!==a&&['roma','italiaN','italiaS'].includes(b.region)&&b.men>=3000)){
  if(a.order?.kind!=='guard')issue(s,a.id,'guard',null,a.owner);
  return true;
 }
 const pressure=threats.reduce((m,r)=>Math.max(m,estimate(r)),0);
 const vulnerable=pressure>0&&alone&&here.id===plan.base;
 const name=a.commander?.join(' ')||'';
 if(a.owner==='senate'&&localCommand(s,a)&&(here.id==='italiaN'&&time(s)-s.front.opened<=5||here.id==='roma'&&time(s)-s.front.opened<2)){
  if(a.order?.kind!=='guard')issue(s,a.id,'guard',null,a.owner);
  return true;
 }
 const rapid=/Caesar|Antony|凯撒|安东尼/.test(name)||plan.posture==='rush';
 const cautious=/Pompey|Cato|庞培|加图/.test(name)||plan.posture==='guard';
 // A mobile command can move to Brundisium before the northern route closes.
 if(cautious&&here.id==='roma'&&a.id==='pompey'&&threats.some(r=>r.id==='italiaN')&&
    site(s,'italiaS')?.owner===a.owner&&!a.fellBack&&f.food>18&&
    !s.armies.some(b=>b.owner===a.owner&&b.region==='italiaN'&&!b.move&&b.men>0)&&
    issue(s,a.id,'retreat','italiaS',a.owner).ok){a.fellBack=true;return true}
 if(s.front.chamber?.[a.owner]>=4&&italy.has(a.region)&&site(s,'roma')?.owner===a.owner&&localCommand(s,a)){
  const breakIn=threats.some(r=>r.id==='roma');
  if(!breakIn&&[...italy].filter(k=>site(s,k)?.owner===a.owner).length>=2){
   if(a.region!=='roma'&&issue(s,a.id,'move','roma',a.owner).ok)return true;
   if(a.order?.kind!=='guard')issue(s,a.id,'guard',null,a.owner);
   return true;
  }
 }
 if(rapid&&a.id==='xiii'&&['roma','italiaS','picenum','italiaN'].includes(here.id)&&site(s,'roma')?.owner===a.owner){
  const corridor=['italiaN','roma','picenum','italiaS'];
  const breach=threats.find(r=>corridor.includes(r.id)&&a.men>estimate(r)*.8);
  if(breach&&a.morale>=62&&a.organization>=60&&a.men>=5300&&f.food>=8&&issue(s,a.id,'attack',breach.id,a.owner).ok){
   if(a.move)a.move.tactic='cover';
   return true;
  }
  // The last Italian field force should not board ship while the land
  // route north is broken or there is no reserve capable of relieving Rome.
  const reserve=s.armies.some(b=>b!==a&&b.owner===a.owner&&b.men>=3000&&!b.move&&corridor.includes(b.region));
  if(!reserve&&(!corridor.every(k=>site(s,k)?.owner===a.owner)||f.food<30)){
   if(here.id==='roma'&&a.men<6800&&f.treasury>=12&&f.food>=16&&fieldAction(s,a.id,'draft',a.owner))return true;
   if(!breach&&here.id!=='roma'&&issue(s,a.id,'move','roma',a.owner).ok)return true;
   if(a.order?.kind!=='guard')issue(s,a.id,'guard',null,a.owner);
   return true;
  }
 }
 if(rapid&&alone&&here.id==='roma'&&a.men<7300&&threats.length&&f.food>=6){
  if(a.order?.kind!=='guard')issue(s,a.id,'guard',null,a.owner);
  return true;
 }
 // After a repulse, open the alternate approach instead of repeating
 // the same unsupported assault against a fortified capital.
 if(rapid&&alone&&here.id==='italiaN'&&['hard','expert'].includes(s.difficulty)&&
    (recentSetback(s,a.owner,'roma')||balance.coastal&&site(s,'picenum')?.owner!==a.owner)&&a.men>=4200&&a.morale>=60&&f.food>=14){
  const coast=threats.find(r=>r.id==='picenum');
  if(coast&&a.men>estimate(coast)&&issue(s,a.id,'attack',coast.id,a.owner).ok){
   if(a.move)a.move.tactic='cover';
   return true;
  }
 }
 if(rapid&&here.id==='italiaN'&&a.men>=5300&&threats.some(r=>r.id==='roma')&&a.morale>=70&&
    issue(s,a.id,'attack','roma',a.owner).ok){if(a.move)a.move.tactic='charge';return true}
 if(rapid&&a.experience>=2&&a.men<8400&&f.treasury>=24&&f.food>=14&&
    (here.id==='italiaN'||a.men<4800)&&fieldAction(s,a.id,'draft',a.owner))return true;
 if(a.owner==='caesar'&&here.id==='narbo'&&site(s,'roma')?.owner===a.owner&&a.experience>=2&&a.morale>=75&&a.organization>=70&&f.food>=20){
  const west=threats.find(r=>r.id==='hispaniaN');
  if(west&&a.men>=4800&&a.men*1.12>estimate(west)&&issue(s,a.id,'attack',west.id,a.owner).ok){
   if(a.move)a.move.tactic='cover';
   return true;
  }
 }
 if(a.owner==='caesar'&&here.id==='narbo'&&a.men<5700&&threats.some(r=>r.id==='hispaniaN')&&f.food>8){
  if(f.treasury>=50&&fieldAction(s,a.id,'draft',a.owner))return true;
  if(a.order?.kind!=='guard')issue(s,a.id,'guard',null,a.owner);
  return true;
 }
 if(a.men<(rapid?7500:4800)&&a.experience<2&&f.food>=20&&f.treasury>=28&&a.morale<70&&fieldAction(s,a.id,'draft',a.owner))return true;
 if((a.organization<58||a.morale<43||vulnerable&&cautious&&pressure>a.men*.55)&&f.food>0){
  if(a.order?.kind!=='guard')issue(s,a.id,'guard',null,a.owner);
  return true;
 }
 // Secure the open southern road before pressing a fortified capital alone.
 const wing=threats.find(r=>r.id==='picenum'&&here.id==='italiaN'&&rapid&&alone);
 const local=threats.filter(r=>a.men>estimate(r)*.95&&a.morale>=60&&a.men>=5500&&a.organization>=65)
  .sort((x,y)=>y.tax+y.food-x.tax-x.food)[0];
 const target=wing||threats.find(r=>r.id===plan.target)||threats.find(r=>rapid&&r.id==='roma')||threats.find(r=>rapid&&r.id==='italiaN')||local;
 if(!target||f.food<5||a.men<estimate(target)*(rapid?.75:1.2))return false;
 if(a.lastFront&&a.lastFront.origin===target.id&&time(s)-a.lastFront.at<3&&a.morale<75){
  issue(s,a.id,'guard',null,a.owner);return true;
 }
 const pace=rapid&&a.fatigue<40?'forced':/Labienus|拉比埃努斯/.test(name)?'cautious':'attack';
 if(!issue(s,a.id,pace,target.id,a.owner).ok)return false;
 a.lastFront={origin:a.region,at:time(s)};
 if(a.move)a.move.tactic=rapid&&a.morale>75?'charge':cautious?'cover':'line';
 return true;
}
export function allowRecruit(s,owner,owned){
 if(!s.front||!roman(owner))return true;
 const count=s.armies.filter(a=>a.owner===owner&&a.men>0).length;
 if(count<2)return true;
 const f=s.factions[owner];
 return count<Math.max(3,Math.ceil(owned.length/3))&&
  (owner!=='senate'||(s.month%6===0&&f.stability>=45));
}

// Grain and pay consumed by men on external campaigns, in place of a flat share
// of civilian subsistence. Local inhabitants retain subsistence production.
// Food retained locally is subtracted from this month's national credit.
// A garrison can release it at its station. A depot also enables forwarding.
// Stores remain with the province after conquest.
export function stores(s,id,owned,commit=false){
 let held=0,issued=0;
 const home=owned.some(r=>italy.has(r.id)||r.id==='cisalpine');
 for(const r of owned){
  const local=s.armies.some(a=>a.owner===id&&a.men>0&&!a.move&&a.region===r.id);
  const besieged=s.armies.some(a=>a.siege?.region===r.id);
  const previous=r.fieldStock||0;
  let amount=0;
  if(!besieged&&(local||r.depot===id)){
   amount=-Math.min(previous,local?4:2);
  }else if(home&&overseas.has(r.id)&&r.depot!==id){
   amount=Math.min(Math.max(0,Math.floor(r.food)-2),2,Math.max(0,36-previous));
  }
  if(commit&&amount)r.fieldStock=previous+amount;
  if(amount>0)held+=amount;else issued-=amount;
 }
 return {held,issued};
}
// A settled district has one rotation of citizen watchmen. These men
// already left the manpower pool on recruitment. Their households keep
// supplying them locally at the cost of the district's next enlistments.
// Displaced citizen soldiers can register at a loyal rear district after
// two months at rest. The new levy replaces the old roll, never duplicates it.
export function resettle(s,log){
 if(!s.front||!civil(s,'caesar','senate'))return;
 for(const a of s.armies){
  if(!roman(a.owner)||!a.musterRegion)continue;
  const r=site(s,a.region),home=site(s,a.musterRegion);
  if(!r||!home||home.owner===a.owner||r.owner!==a.owner||a.men<=0||a.move||a.siege||a.reorg||
     r.loyalty<55||r.administrativeStatus==='occupied'||s.armies.some(u=>u.siege?.region===a.region)){
   delete a.billeting;continue;
  }
  const now=time(s);
  if(a.billeting?.place!==r.id||a.billeting.last<now-1)a.billeting={place:r.id,start:now};
  a.billeting.last=now;
  if(now-a.billeting.start<2)continue;
  a.musterRegion=r.id;delete a.billeting;
  if(a.owner===s.player)log(s,a.name[0]+' joined the local watch at '+r.name[0],a.name[1]+'已在'+r.name[1]+'重新登记，参与当地轮值');
 }
}
export function quarters(s,id,owned){
 const result={men:0,labour:0,pay:0,food:0,detail:0};
 if(!s.front||!roman(id)||!civil(s,'caesar','senate'))return result;
 for(const r of owned){
  if(r.loyalty<40||r.administrativeStatus==='occupied'||s.armies.some(a=>a.siege?.region===r.id))continue;
  const eligible=s.armies.filter(a=>a.owner===id&&a.musterRegion===r.id&&a.region===r.id&&!a.move&&!a.siege&&!a.reorg&&a.men>0);
  if(!eligible.length)continue;
  const n=Math.min(3000,eligible.reduce((sum,a)=>sum+a.men,0));
  const scale=n/3000;
  result.men+=n;result.labour+=Math.ceil(150*scale);
  result.pay+=Math.min(r.tax||0,Math.round(n/1100));
  result.food+=Math.min(r.food||0,Math.round(n/1200));
  // When the citizen watch takes the walls, regulars from the same
  // station can take civilian work or tend fields instead of drawing pay.
  const resting=s.armies.filter(a=>a.owner===id&&a.region===r.id&&!eligible.includes(a)&&!a.siege&&!a.move&&!a.reorg&&a.men>0);
  const detail=Math.floor(Math.min(n*balance.rotation/3000,resting.reduce((v,a)=>v+a.men/2,0)));
  result.detail+=detail;
  result.pay+=Math.min(Math.round(detail/1100),Math.floor((r.tax||0)*.6));
  result.food+=Math.min(Math.round(detail/1200),Math.floor((r.food||0)*.6));
 }
 return result;
}
export function accounts(s,id,owned,commit=false){
 if(!s.front||!roman(id))return {food:0,pay:0};
 // An elected grain payroll remains useful after the civil war. It can
 // replace wages, never earn cash. Keep a two-month food reserve.
 if(!civil(s,'caesar','senate')){
  const f=s.factions[id];
  if(!s.front.inKind?.[id]||f.treasury>=35||!owned.length)return {food:0,pay:0};
  const payroll=s.armies.reduce((m,a)=>m+(a.owner===id?a.men:0),0)/1100;
  const inKind=Math.min(Math.floor(payroll/2),Math.max(0,Math.floor((f.food-40)/3)));
  return {food:-inKind*3,pay:-inKind,inKind};
 }
 const corps=s.armies.filter(a=>a.owner===id&&a.men>0);
 const veterans=corps.filter(a=>a.experience>=2).reduce((n,a)=>n+a.men,0);
 const distance=corps.reduce((n,a)=>n+Math.max(0,(s.front.routes[a.id]?.length||0)-2),0);
 // Each additional independent enemy requires a separate courier and
 // supply detail. Domestic rebels and duplicate war records do not count.
 const external=new Set(s.wars.filter(w=>w.includes(id)).flatMap(w=>w.filter(k=>!roman(k)&&k!=='rebels'&&s.factions[k]))).size;
 const administration=owned.reduce((n,r)=>n+(r.administrativeStatus==='occupied'?1:r.loyalty<55?.75:.35),0);
 const fleets=owned.filter(r=>overseas.has(r.id)&&r.depot!==id).length;
 const shipping=fleets&&owned.some(r=>italy.has(r.id)||r.id==='cisalpine')?Math.max(2,Math.round(fleets*balance.shipping)):0;
 const local=owned.reduce((n,r)=>n+(r.loyalty>=65&&r.food>=4&&corps.some(a=>a.region===r.id&&!a.move)?1:0),0);
 // Pay part of wages in kind from the previous month's surplus. Keep
 // a 40-unit safety stock, with a hard ceiling of half of base payroll.
 const payroll=corps.reduce((n,a)=>n+a.men,0)/1100;
 const {held,issued}=stores(s,id,owned,commit),watch=quarters(s,id,owned);
 const saving=Math.min(Math.floor(veterans/3600),Math.floor(Math.max(0,payroll-watch.pay)));
 const inKind=s.front.inKind?.[id]&&s.factions[id].treasury<35?Math.min(Math.floor(payroll/2),Math.max(0,Math.floor(payroll-watch.pay-saving)),Math.max(0,Math.floor((s.factions[id].food-40)/3))):0;
 return {held,issued,watch,external,food:watch.food+issued-held-external+Math.min(local,Math.floor(veterans/3000))-Math.floor(distance/3)-Math.floor(shipping/2)-inKind*3,
 shipping,pay:shipping+2*external-watch.pay+Math.round(administration+distance/2)-saving-inKind,inKind};
}
export function allegiance(s,transfer,adjacent,log){
 if(!s.front||!civil(s,'caesar','senate'))return;
 const w=s.front;w.pressure??={};w.pressureOwner??={};
 for(const owner of ['caesar','senate']){
  const rival=owner==='caesar'?'senate':'caesar';
  const core=['roma','italiaN','picenum','italiaS'];
  const victories=(s.battles||[]).filter(b=>time(s)-time(b)<=10&&[b.attacker.owner,b.defender.owner].includes(owner)&&[b.attacker.owner,b.defender.owner].includes(rival));
  const defeats=victories.reduce((n,b)=>n+((b.attackerWins?b.attacker.owner:b.defender.owner)===owner?-1:1),0);
  const controlled=core.filter(id=>site(s,id)?.owner===rival).length;
  const f=s.factions[owner];
  const mandate=controlled>=3&&site(s,'roma')?.owner===rival;
  const fractured=mandate&&defeats>=2;
  if(fractured&&s.month%3===0){
   f.legitimacy=cap(f.legitimacy-3);
   f.stability=cap(f.stability-2);
  }
  for(const r of s.regions.filter(r=>r.owner===owner)){
   const garrison=s.armies.some(a=>a.owner===owner&&a.region===r.id&&a.men>0&&!a.move);
   if(w.pressureOwner[r.id]!==owner){delete w.pressure[r.id];delete w.pressureOwner[r.id]}
   const relief=s.armies.some(a=>a.owner===owner&&a.men>0&&a.move?.to===r.id&&a.move.progress>0&&!a.move.paused&&!a.move.blocked);
   if(garrison||!fractured||!adjacent(r.id).some(e=>site(s,e.to)?.owner===rival)){
    delete w.pressure[r.id];delete w.pressureOwner[r.id];continue;
   }
   if((relief&&w.pressure[r.id]>=3)||s.armies.some(a=>a.siege?.region===r.id))continue;
   w.pressureOwner[r.id]=owner;w.pressure[r.id]=(w.pressure[r.id]||0)+1;
   r.loyalty=cap(r.loyalty-5);
   if(w.pressure[r.id]===1)log(s,r.name[0]+' asks for a garrison after repeated defeats.',r.name[1]+'因连败动摇，请派驻军稳定局势。');
   if(w.pressure[r.id]>=4&&r.loyalty<55&&transfer(s,r.id,rival,'peaceful').ok){
    delete w.pressure[r.id];delete w.pressureOwner[r.id];r.loyalty=55;
    log(s,r.name[0]+' opened its gates.',r.name[1]+'守军无援，地方议会开城。');
   }
  }
 }
}

export function phase(s){
 const id=s.player,w=s.front,f=s.factions[id],own=s.regions.filter(r=>r.owner===id);
 if(s.victory||s.peacefulVictory||!civil(s,'caesar','senate'))return 6;
 if(s.world?.romanVictoryNotice||s.world?.romanDefeatNotice)return 5;
 if(f.stability<36||f.legitimacy<30||own.some(r=>w?.pressure?.[r.id]>=2))return 4;
 if(s.wars.filter(pair=>pair.includes(id)).length>1||s.armies.filter(a=>a.owner===id&&a.siege).length>1)return 3;
 if(s.armies.some(a=>a.owner===id&&(a.move?.sea||a.journeyHistory?.some(x=>x.sea)))||own.some(r=>r.id==='roma')&&id==='caesar')return 2;
 return s.battles?.length||own.some(r=>r.id==='italiaN')&&id==='caesar'?1:0;
}
export function recordFront(s){
 const w=ledger(s),id=s.player,f=s.factions[id],last=w.history.at(-1);
 const land=s.regions.filter(r=>r.owner===id).map(r=>r.id);
 const stage=phase(s);
 const previous=new Set(last?.land);
 if(last&&stage===last.stage&&land.length===previous.size&&land.every(r=>previous.has(r))&&s.year===last.year)return;
 w.history.push({year:s.year,month:s.month,land,stage,gold:f.treasury,food:f.food,
  allies:s.alliances.filter(p=>p.includes(id)).map(p=>p.find(x=>x!==id)),
  legitimacy:f.legitimacy,restored:w.restored?.[id]||0});
}
export function zone(s,r){
 const units=s.armies.filter(a=>a.owner===r.owner&&a.region===r.id&&!a.move&&!a.siege&&a.men>0);
 const garrison=units.reduce((n,a)=>n+a.men*a.morale/100+(a.mounted||0)*.5,0);
 return Math.round((garrison+(r.fort||0)*1500)*(r.terrain==='hills'?1.2:1));
}
export function screenRoad(s,a,end,adjacent,log){
 if(!a.move||a.move.sea||a.move.screened||!end||!civil(s,a.owner,end.owner))return;
 const posts=adjacent(end.id).filter(e=>!e.sea&&e.to!==a.region).map(e=>site(s,e.to)).filter(r=>r&&r.owner===end.owner);
 const force=posts.reduce((v,r)=>Math.max(v,zone(s,r)),0);
 if(force<Math.max(2400,a.men*.7))return;
 a.move.screened=true;
 const cost=Math.max(1,Math.ceil(a.men/3000));
 const used=Math.min(cost,a.provisions||0);
 a.provisions=(a.provisions||0)-used;
 a.fatigue=cap((a.fatigue||0)+(a.move.pace==='cautious'?2:5)+3*(cost-used));
 if(a.owner===s.player)log(s,'Enemy patrols cost '+used+' rations and increased fatigue.','遭敌巡骑袭扰，消耗 '+used+' 份口粮，疲劳增加。');
}

export function rebuild(s,old,where,recruit){
 const w=s.front,reg=w?.tradition?.[old],r=site(s,where);
 if(!reg||reg.owner!==s.player||reg.rebuilt||s.defeat||s.armies.some(a=>a.id===old)||r?.owner!==s.player)return false;
 if(!recruit(s,where,s.player))return false;
 const force=s.armies.at(-1);
 force.name=reg.name.slice();force.predecessor=old;reg.rebuilt=force.id;
 for(const batch of w.care)if(batch.id===old&&batch.owner===s.player)batch.id=force.id;
 return true;
}

// Political settlement is a player choice with persistent fiscal consequences.
// It never declares victory. A Principate still requires the existing reform.
export function settlement(s,kind){
 const id=s.player,w=s.front,f=s.factions[id];
 if(!w||w.settlement||!s.victory||s.defeat||site(s,'roma')?.owner!==id||
    s.world?.romanRegimes?.[id]||!['senatus','dictator'].includes(kind))return false;
 const veterans=s.armies.filter(a=>a.owner===id&&a.experience>=2);
 if(kind==='senatus'){
  if(f.treasury<18)return false;
  f.treasury-=18;f.legitimacy=cap(f.legitimacy+8);
  for(const r of s.regions.filter(r=>r.owner===id))r.loyalty=cap(r.loyalty+5);
 }else{
  if(!veterans.length||f.legitimacy<12)return false;
  f.legitimacy-=12;f.stability=cap(f.stability+9);
  for(const a of veterans)a.morale=cap(a.morale+12);
 }
 w.settlement={kind,year:s.year,month:s.month};return true;
}
export function campaignReview(s){
 const id=s.player,w=s.front,history=w?.history||[],events=[],leaders=new Map();
 let first=true,rome=history[0]?.land.includes('roma'),held=rome,loss=0,big=false,capitalChanges=0;
 const record=(h,type,place)=>events.push({year:h.year,month:h.month,type,place});
 for(const h of history){
  if(first&&id==='caesar'&&h.land.includes('italiaN')){record(h,'cross','italiaN');first=false}
  const control=h.land.includes('roma');
  if(control!==rome){record(h,control?(held?'recover':'take'):'fall','roma');rome=control;held||=control;capitalChanges++}
 }
 for(const b of [...(s.battles||[])].reverse()){
  const attack=b.attacker.owner===id;
  if(!attack&&b.defender.owner!==id)continue;
  const a=attack?b.attacker:b.defender,other=attack?b.defender:b.attacker;
  const won=attack===b.attackerWins;
  const key=a.characterId||a.id;
  if(!leaders.has(key))leaders.set(key,{name:a.commander,wins:0,losses:0});
  const commander=leaders.get(key);commander[won?'wins':'losses']++;
  loss+=attack?b.lossA:b.lossD+(b.dispersed||0);
  if(!big&&a.men+other.men>=10000){record(b,'battle',b.region);big=true}
  if(won&&['pompey','xiii'].includes(other.id))record(b,'rival',b.region);
  if((attack?b.attackerRemaining:b.defenderRemaining)===0)record(b,'rout',b.region);
 }
 for(const d of s.world?.disputeHistory||[])if(d.faction===id&&d.outcome?.includes('civil_war'))record(d,'civil');
 for(const d of s.world?.romanReforms||[])if(d.faction===id)record(d,'empire','roma');
 if(w?.settlement)record(w.settlement,w.settlement.kind,'roma');
 if(s.victory||s.defeat||s.peacefulVictory)record(history.find(h=>h.stage===6)||s,'end');
 return {events:events.sort((a,b)=>time(a)-time(b)),leaders:[...leaders.values()].sort((a,b)=>b.wins-a.wins||a.losses-b.losses),loss,capitalChanges};
}

// Coordinate the pass from Spain and Cisalpine Gaul on the same
// arrival date. Use the commander's report, never stationed enemy units.
export function westWing(s,a){
 return ['hard','expert'].includes(s.difficulty)&&a.owner==='senate'&&
  ['hispaniaN','cisalpine'].includes(a.region)&&a.men>=3600&&a.morale>=55&&!a.move&&!a.siege&&!a.reorg&&
  site(s,a.region)?.owner===a.owner;
}
// Exploit a bridgehead without stripping the line behind it. This also
// gives a force driven back to Narbo a way to reopen the Cisalpine road.
// A replacement order for a stranded field command. Use own holdings
// and the player's balance sheet only. Do not spend the last rations.
export function regroupTarget(s,owner,blocked=()=>false){
 if(!s.front||!roman(owner)||s.defeat||s.victory||!civil(s,'caesar','senate'))return;
 const f=s.factions[owner],now=time(s);
 const own=k=>site(s,k)?.owner===owner;
 const pass=owner==='caesar'&&!own('cisalpine')&&own('narbo');
 if(f.treasury<24||f.food<22||f.manpower<600)return;
 if(!pass&&own('roma'))return;
 const stations=pass?['narbo']:['italiaN','picenum','italiaS'];
 const candidates=s.armies.filter(a=>a.owner===owner&&stations.includes(a.region)&&own(a.region)&&
  a.men>0&&!a.move&&!a.siege&&!a.reorg&&!blocked(a.id));
 if(candidates.some(a=>a.men>=5400))return;
 return candidates.filter(a=>a.lastDraft!==now&&a.lastReinforcedAt!==now&&
  a.morale>=40&&(a.organization??80)>=65&&a.men>=1200)
  .sort((a,b)=>b.men-a.men||b.experience-a.experience)[0];
}
export function breakout(s,owner,issue,blocked,scout,preview){
 if(!s.front||!civil(s,'caesar','senate')||s.factions[owner]?.food<10||site(s,'narbo')?.owner!==owner)return;
 const pursuing=owner==='senate';
 if(pursuing&&!['hard','expert'].includes(s.difficulty))return;
 const regained=!pursuing&&site(s,'cisalpine')?.owner===owner;
 const origin=regained?'cisalpine':'narbo';
 if(regained&&(!balance.pursuit||site(s,'italiaN')?.owner===owner||
    !s.armies.some(a=>a.owner===owner&&a.region===origin&&a.journeyHistory?.some(j=>
     ['arrival','departure'].includes(j.kind)&&j.to===origin&&j.from==='narbo'&&time(s)>=time(j)&&time(s)-time(j)<=6))))return;
 // Two formations must replenish from the same magazine. Do not
 // exhaust the station to intercept the same convoy a second time.
 if(!pursuing&&s.factions[owner].food<balance.sortieFood)return;
 const target=pursuing?'gaul':regained?'italiaN':'cisalpine',report=scout(target);
 if(report?.owner!==(pursuing?'caesar':'senate')||!(report.estimate>0))return;
 const force=s.armies.filter(a=>a.owner===owner&&a.region===origin&&!a.move&&!a.siege&&!a.reorg&&a.men>0);
 const ready=force.filter(a=>!blocked(a.id)&&a.men>=1400&&a.morale>=55&&(a.organization??85)>=55)
  .sort((a,b)=>b.men*b.morale-a.men*a.morale);
 if(force.length<2||ready.length<2)return;
 // A slower levy must not prevent two ready legions from marching
 // together. Compare compatible pairs using only their own route previews.
 const waves=new Map();
 for(const a of ready){
  if(!pursuing&&(a.morale<60||(a.organization??85)<60))continue;
  const eta=preview(a.id,target);
  if(!eta?.ok||!eta.hostile||!(eta.months>0))continue;
  if(!waves.has(eta.months))waves.set(eta.months,[]);
  waves.get(eta.months).push(a);
 }
 const powerOf=a=>a.men*(1+cadre(a)*(balance.veteran-1));
 const groups=[...waves.values()].filter(g=>g.length>=2).map(g=>g.sort((a,b)=>powerOf(b)-powerOf(a)).slice(0,pursuing?2:balance.waveSize));
 const total=g=>g.reduce((n,a)=>n+powerOf(a),0);
 let group=groups.sort((a,b)=>total(b)-total(a))[0];
 // A rested slower legion can close the gap on a normal column.
 // Never force both units just to compensate for a missed departure.
 let catchUp=null;
 if(!group&&!pursuing&&balance.rapidSortie){
  for(const [months,units] of waves){
   const a=units[0];
   if(a.morale<65||(a.fatigue||0)>25)continue;
   const eta=preview(a.id,target,{pace:'forced'});
   const partner=eta?.ok&&eta.hostile&&eta.months<months&&waves.get(eta.months)?.[0];
   if(partner&&(!group||total([a,partner])>total(group))){
    group=[a,partner];catchUp=a;
   }
  }
 }
 if(!group)return;
 // A depleted column needs a larger margin to risk leaving the pass.
 const strength=group.reduce((n,a)=>n+powerOf(a)*Math.min(1,a.morale/65,(a.organization??85)/70),0);
 const fast=!pursuing&&balance.rapidSortie&&group.every(a=>(a.fatigue||0)<=25&&a.morale>=65);
 // A regional average is not a confirmed concentration. Accept some
 // uncertainty in a breakout, but retain the full margin against sightings.
 if(strength<Math.max(report.estimate*(pursuing||!fast?1.1:balance.sortieMargin),(report.local||0)*1.1)||recentSetback(s,owner,target)>=2)return;
 const forced=fast&&!catchUp?group.map(a=>preview(a.id,target,{pace:'forced'})):[];
 const rush=forced.length===group.length&&forced.every(x=>x?.ok&&x.hostile&&x.months===forced[0].months&&
  x.months<preview(group[0].id,target).months);
 for(const a of group)if(issue(s,a.id,(rush||a===catchUp)?'forced':'attack',target,owner).ok&&a.move)a.move.tactic=group.every(x=>x.morale>=65)?'charge':'line';
}
export function envelop(s,owner,issue,blocked,scout,preview){
 if(!s.front||owner!=='senate'||!civil(s,owner,'caesar')||s.factions[owner].food<18)return;
 const report=scout('narbo');
 if(report?.owner!=='caesar'||!(report.estimate>0))return;
 const wings=s.armies.filter(a=>westWing(s,a)&&!blocked(a.id)).sort((a,b)=>b.men*b.morale-a.men*a.morale);
 for(const east of wings.filter(a=>a.region==='cisalpine')){
  const left=preview(east.id,'narbo');
  if(!left?.ok||!left.hostile)continue;
  for(const west of wings.filter(a=>a.region==='hispaniaN')){
   const right=preview(west.id,'narbo');
   if(!right?.ok||!right.hostile||east.men+west.men<report.estimate*1.2)continue;
   let rush=null;
   if(left.months!==right.months){
    rush=left.months>right.months?east:west;
    if((rush.fatigue||0)>35||rush.morale<65)continue;
    const quick=preview(rush.id,'narbo',{pace:'forced'});
    if(!quick?.ok||!quick.hostile||quick.months!==Math.min(left.months,right.months))continue;
   }
   const column=[east,west];
   // Commit a fresh second echelon only when it can enter on time,
   // leaving the remaining formation to protect the pass.
   const support=wings.filter(a=>a!==east&&a.region===east.region&&a.morale>=65);
   const relief=s.armies.some(a=>a.owner===owner&&a.move?.to===east.region&&!a.move.paused&&a.men>=2500);
   if(support.length>=2||support.length&&relief){
    const reinforcement=support.find(a=>{
     const eta=preview(a.id,'narbo');
     return eta?.ok&&eta.hostile&&eta.months===Math.min(left.months,right.months);
    });
    if(reinforcement)column.push(reinforcement);
   }
   const tactic=column.every(a=>a.morale>=65&&a.men>=4000)?'charge':'line';
   for(const a of column)if(issue(s,a.id,a===rush?'forced':'attack','narbo',owner).ok&&a.move)a.move.tactic=tactic;
   return;
  }
 }
}
// Use the existing high-tax rate for a limited emergency levy, including
// its full loyalty cost. A manual change always cancels the automatic term.
export function emergencyTax(s,id,setTax){
 const w=s.front,f=s.factions[id];
 if(!w||!roman(id)||!f)return;
 const current=w.emergencyTax?.[id],now=time(s);
 const home=s.regions.filter(r=>r.owner===id);
 const loyal=home.length&&home.every(r=>r.loyalty>=55);
 if(current?.active){
  if(f.tax!=='high'||!loyal||f.food<balance.taxBuffer/2||now>=current.end||f.treasury>=30||!civil(s,'caesar','senate')){
   if(f.tax==='high')setTax(s,id,'normal');
   current.active=false;
  }
  return;
 }
 if(!balance.levyTerm||f.food<balance.taxBuffer||!civil(s,'caesar','senate')||f.tax!=='normal'||!loyal||home.length>2||
   f.treasury>=18||now<(current?.next??-Infinity)||!home.every(r=>r.loyalty>=65))return;
 if(setTax(s,id,'high'))(w.emergencyTax??={})[id]={end:now+balance.levyTerm,next:now+12,active:true};
}
export function theatreOrders(s,owner,issue,blocked){
 if(!s.front||!roman(owner)||!civil(s,'caesar','senate'))return;
 const f=s.factions[owner],core=['italiaN','roma','italiaS'],ours=k=>site(s,k)?.owner===owner;
 if(f.food>=95&&f.treasury<30&&!s.front.inKind?.[owner]||f.food<70&&s.front.inKind?.[owner])fieldAction(s,null,'payPolicy',owner);
 const corps=s.armies.filter(a=>a.owner===owner&&a.men>0);
 // Purchase existing stocks close to the front before discretionary spending.
 // Keep the emergency embassy's escrow available on its request date.
 if(f.food<22&&f.treasury>=8&&!(s.month%6===3&&f.food<8&&f.treasury>=12)){
  const depots=corps.filter(a=>!a.move&&!a.siege&&!a.reorg&&ours(a.region)&&!blocked(a.id));
  depots.sort((a,b)=>(s.markets?.regions?.[a.region]?.goods?.grain?.price??Infinity)-(s.markets?.regions?.[b.region]?.goods?.grain?.price??Infinity));
  for(let i=0;i<3&&f.food<22&&f.treasury>=8;i++)if(!depots.some(a=>buyReserveGrain(s,a)))break;
 }
 const available=a=>a&&!a.move&&!a.siege&&!a.reorg&&!blocked(a.id)&&ours(a.region);
 if(owner==='senate'){
  const commander=corps.find(a=>a.id==='pompey');
  // If the northern army still holds the gateway, concentrate before
  // attacking. A broken crossing cancels the operation instead of revealing
  // where the enemy is moving.
  if(ours('italiaN')&&ours('roma')&&!ours('cisalpine')&&f.food>=18&&time(s)-s.front.opened>=2){
   const north=corps.filter(a=>available(a)&&a.region==='italiaN'&&a.morale>=50);
   if(available(commander)&&commander.region==='roma'&&commander.morale>=62&&north.length&&
      issue(s,commander.id,'move','italiaN',owner).ok)return;
   if(north.length>=2&&north.reduce((n,a)=>n+a.men,0)>=10800){
    for(const unit of north)if(issue(s,unit.id,'attack','cisalpine',owner).ok&&unit.move)unit.move.tactic='charge';
    return;
   }
  }
  if(!available(commander)||commander.fellBack||commander.region!=='roma'||!ours('italiaS')||ours('italiaN')||f.food<15)return;
  // The northern front was lost. A damaged command can fall back on the port,
  // leaving retreating levies to defend the city. No enemy orders are read.
  if((commander.morale<72||commander.men<8000||!ours('picenum'))&&
     issue(s,commander.id,'retreat','italiaS',owner).ok)commander.fellBack=true;
  return;
 }
 // Re-form a shaken line at the pass before attempting a sortie.
 // Pay for one rally each month, leaving enough for the next cohort.
 if(!ours('cisalpine')&&ours('narbo')&&f.treasury>=15&&f.food>=14&&
    corps.filter(a=>available(a)&&a.region==='narbo'&&a.men>=1200).length>=2){
  const shaken=corps.filter(a=>available(a)&&a.region==='narbo'&&a.men>=1200&&a.morale<55&&a.trainingMonth!==time(s))
    .sort((a,b)=>b.men-a.men)[0];
  if(shaken&&issue(s,shaken.id,'rally',null,owner).ok){
   shaken.trainingMonth=time(s);
   return;
  }
 }
 const column=regroupTarget(s,owner,blocked);
 if(column?.region==='narbo'){
  // Use the regular reinforcement order first. A full cohort costs less
  // grain than the emergency draft. Keep the latter for scarce manpower.
  if((f.manpower>=1000&&issue(s,column.id,'reinforce',null,owner).ok)||
     fieldAction(s,column.id,'draft',owner))column.trainingMonth=time(s);
 }
 const spear=corps.find(a=>a.id==='xiii');
 if(!available(spear))return;
 const rear=corps.find(a=>a.id==='viii');
 if(spear.region==='cisalpine'&&spear.men<3600&&available(rear)&&rear.region==='narbo'&&rear.men<3600&&f.food>=18){
  // Set the rear guard's orders before withdrawal. Retain the funds and
  // provisions needed for the citizen watch; comparison runs also price
  // a rally and a cohort against the same minimum reserve.
  if(spear.morale<55&&rear.morale<55&&f.treasury>=55&&f.food>=30){
   const preparation=['','rally','reinforce','defend'][balance.passPlan];
   if(preparation&&issue(s,rear.id,preparation,null,owner).ok)rear.trainingMonth=time(s);
  }
  // Don't let weak cadres get separated north and south of the pass.
  // The veteran column withdraws while the paid home watch buys time.
  if(issue(s,spear.id,'retreat','narbo',owner).ok)return;
 }
 // Rebuild the northern column before trying another crossing. Rally and
 // replacement are separate paid orders, never a free morale reset.
 if(spear.region==='cisalpine'&&(spear.men<5000||spear.morale<60)&&f.food>=10&&f.treasury>=15){
  const action=spear.morale<55?'rally':'reinforce';
  if(issue(s,spear.id,action,null,owner).ok){spear.trainingMonth=time(s);return}
 }
 if(ours('roma')&&f.treasury>=28&&f.food>=18){
  const west=corps.find(a=>a.id==='viii');
  if(available(west)&&west.men<6800&&issue(s,west.id,'reinforce',null,owner).ok)west.trainingMonth=time(s);
 }
 if(!core.includes(spear.region))return;
 // Experienced treasurers avoid borrowing while the spearhead is at
 // establishment. Leave room for a replacement order when depleted.
 const floor=s.difficulty==='expert'&&spear.men>=8200?balance.loanFloor:18;
 if(f.treasury<floor&&f.stability>=45)fieldAction(s,null,'bonds',owner);
 // At a secure bridgehead, send recruits to the field before committing
 // treasury to civil projects. Preserve experienced cadres and their pay.
 if(spear.men<8200&&f.treasury>=15&&f.food>=10&&spear.morale>=45){
  if(issue(s,spear.id,'reinforce',null,owner).ok)spear.trainingMonth=time(s);
 }
}

// A town may only surrender the local tax chest once per fiscal year.
// Both debits use current assets of the former administration.
export function takeStores(s,r,previous,log){
 const w=s.front;
 if(!w||!civil(s,previous,r.owner)||!s.armies.some(a=>a.owner===r.owner&&a.region===r.id&&a.men>0))return;
 if(w.levies[r.id]?.owner===previous)delete w.levies[r.id];
 if(time(s)-(r.lastChest??-Infinity)<12)return;
 const a=s.factions[previous],b=s.factions[r.owner];
 const gold=Math.max(0,Math.min(Math.floor(a.treasury*(r.id==='roma'?.45:.15)),r.tax*4));
 const grain=Math.max(0,Math.min(Math.floor(a.food/10),r.food*2));
 if(!gold&&!grain)return;
 a.treasury-=gold;b.treasury+=gold;a.food-=grain;b.food+=grain;
 r.lastChest=time(s);
 const sign=r.owner===s.player?'+':'−';
 log(s,r.name[0]+' · tax chest '+sign+gold+' / grain '+sign+grain,r.name[1]+' · 地方税款 '+sign+gold+' / 粮食 '+sign+grain);
}
// Unsolicited diplomacy competes with field payroll.
export function reserveEnvoy(s,id){
 if(!s.front||!roman(id)||!civil(s,'caesar','senate'))return false;
 return s.difficulty==='expert'&&s.front.envoyReserve?.[id]&&s.factions[id].treasury<100&&
  site(s,'roma')?.owner!==id;
}
export function reserveBudget(s,id){
 if(!s.front||!roman(id)||!civil(s,'caesar','senate'))return false;
 const f=s.factions[id];
 const weak=s.armies.some(a=>a.owner===id&&a.men<4600);
 const exposed=s.regions.some(r=>r.owner===id&&r.administrativeStatus==='occupied');
 return f.treasury<(weak||exposed?48:28);
}
export function remobilize(s,id,recruit,blocked){
 if(!s.front||!roman(id)||!civil(s,'caesar','senate'))return false;
 const f=s.factions[id],corps=s.armies.filter(a=>a.owner===id&&a.men>0);
 const owned=s.regions.filter(r=>r.owner===id);
 // Two exhausted cadres do not constitute a full-strength field army.
 // A threatened home district may mobilize a citizen watch from its own
 // equipment and treasury, subject to the same district and hiring rules.
 const refuge=id==='caesar'&&corps.some(a=>a.move?.intent==='retreat'&&a.move.to==='narbo');
 const home=owned.find(r=>r.id===(id==='caesar'?(refuge?'narbo':'cisalpine'):'roma'));
 if(home&&home.loyalty>=55&&!blocked(home.id)&&corps.length&&corps.reduce((n,a)=>n+a.men,0)<7200&&
    f.food>=25&&f.treasury>=42&&f.manpower>=3000&&time(s)-(s.front.mobilized?.[id]??-Infinity)>=6&&
    !s.armies.some(a=>a.siege?.region===home.id||a.owner===id&&a.musterRegion===home.id&&a.men>0)&&
    recruit(s,home.id,id)){
  (s.front.mobilized??={})[id]=time(s);return true;
 }
 if(corps.length&&(s.month%3!==0||!allowRecruit(s,id,owned)||f.treasury<35||f.food<18))return false;
 const capitalReserve=owned.some(r=>r.id==='roma')&&owned.length>=4&&corps.filter(a=>italy.has(a.region)&&!a.move).length<2;
 if(corps.length>=Math.max(capitalReserve?3:0,Math.ceil(owned.length/3))||f.treasury<24||f.manpower<3000)return false;
 const value=r=>(r.id==='roma'?10:0)+r.tax+r.food-12*Number(corps.some(a=>a.region===r.id&&!a.move));
 const recruited=owned.filter(r=>!blocked(r.id)&&!s.armies.some(a=>a.siege?.region===r.id)).sort((a,b)=>value(b)-value(a)).some(r=>recruit(s,r.id,id));
 if(recruited)(s.front.mobilized??={})[id]=time(s);
 return recruited;
}

// Local public auctions use existing grain; buying a batch costs at least
// the same unit price, so buying and reselling provisions cannot mint gold.
function saleQuote(s,owner,where){
 const f=s.factions[owner],r=site(s,where),g=s.markets?.regions?.[where]?.goods?.grain;
 if(!roman(owner)||(s.defeat&&s.player===owner)||r?.owner!==owner||!g||g.price<1||!Number.isFinite(g.price)||
    r.lastAuction===time(s)||f.food<12||r.loyalty<35||s.armies.some(a=>a.siege?.region===where))return false;
 const batches=Math.min(3,Math.max(0,Math.floor(2*g.consumption+g.production-g.stock)),Math.floor((f.food-8)/4));
 if(!Number.isInteger(batches)||batches<1)return false;
 const proceeds=Math.floor(batches*g.price*.8);
 if(proceeds<=0)return false;
 return {f,r,g,batches,proceeds};
}
export function bestConsignment(s,owner){
 // Preserve the existing single sale per turn and compare only owned markets.
 let best;
 for(const r of s.regions){
  if(r.owner!==owner)continue;
  const q=saleQuote(s,owner,r.id);
  if(!q)continue;
  if(!best||q.proceeds>best.proceeds||q.proceeds===best.proceeds&&q.batches<best.batches)best=q;
 }
 return !!best&&consign(s,owner,best.r.id);
}
export function consign(s,owner,where){
 const q=saleQuote(s,owner,where);
 if(!q)return false;
 const {f,r,g,batches,proceeds}=q;
 // The physical market counts sealed lots, not the army's loose provisions.
 // As in manufacturing, debit the input and record new lots on the market
 // ledger. Track the subset packed from rations separately from harvest.
 f.food-=batches*4;
 g.stock+=batches;g.produced=(g.produced||0)+batches;
 g.packedFromRations=(g.packedFromRations||0)+batches;
 f.treasury+=proceeds;r.lastAuction=time(s);
 return true;
}
// Consume a single local lot before starvation. The treasury must still
// cover a normal sea crossing. Never reserve stock during a forecast.
export function relief(s,id,food,gold,commit=false){
 if(!s.front||!roman(id)||!civil(s,'caesar','senate')||food>=0||gold<=8)return null;
 const markets=s.markets?.regions;
 const sites=s.regions.filter(r=>r.owner===id&&r.loyalty>=35&&
  s.armies.some(a=>a.owner===id&&a.region===r.id&&a.men>0&&!a.move&&!a.siege)&&
  !s.armies.some(a=>a.siege?.region===r.id));
 let best=null;
 for(const r of sites){
  const g=markets?.[r.id]?.goods?.grain;
  if(!g||!(g.stock>=1)||!(g.price>0)||!Number.isFinite(g.price))continue;
  const cost=Math.ceil(g.price);
  if(cost<=gold-8&&(!best||cost<best.cost))best={cost,where:r.id};
 }
 if(commit&&best){
  const g=markets[best.where].goods.grain;
  g.stock--;g.consumed=(g.consumed||0)+1;
 }
 return best;
}
export function payArrears(s,id,log){
 if(!s.front||!roman(id)||!civil(s,'caesar','senate'))return;
 const f=s.factions[id],w=s.front;
 const wages=(w.wages??={})[id]??={months:0,left:0};
 const now=time(s);
 if(wages.date===now)return;
 wages.date=now;
 if(f.treasury>=0){wages.months=0;return}
 wages.months++;
 if(wages.months<4||f.stability>=40)return;
 const units=s.armies.filter(a=>a.owner===id&&a.men>0);
 let loss=0;
 for(const a of units){
  if(a.morale>=50||a.men<=0)continue;
  const n=Math.ceil(a.men*(f.treasury<=-50?.045:.015));
  if(a.mounted)a.mounted=Math.floor(a.mounted*(a.men-n)/a.men);
  a.men-=n;loss+=n;
  if(!a.men){
   w.tradition[a.id]={owner:id,name:a.name,experience:a.experience};
   const person=s.world?.characters?.[a.characterId];
   if(person?.alive)person.location=a.region;
  }
 }
 wages.left+=loss;
 if(loss){
  s.armies=s.armies.filter(a=>a.owner!==id||a.men>0);
  if(id===s.player&&(wages.months===4||wages.months%3===0||!s.armies.some(a=>a.owner===id)))
   log(s,'Arrears cost '+loss+' deserters this month. Sell surplus grain or issue war bonds.','欠饷导致本月 '+loss+' 人离队。可在军务面板出售余粮或发行战债。');
 }
}

// Civil-war fallback after paid relief and the return of surplus rations.
// Keep a month of local demand and charge loyalty for each seized lot.
// A forecast sees the market before the paid purchase has been debited.
export function requisition(s,id,food,paidAt=null,commit=false){
 if(!(food<0)||!s.front||!roman(id)||!['hard','expert'].includes(s.difficulty)||
    !civil(s,'caesar','senate')||s.front.requisitionDate?.[id]===time(s))return null;
 let best=null;
 for(const r of s.regions){
  if(r.owner!==id||!(r.loyalty>=45)||s.armies.some(a=>a.siege?.region===r.id))continue;
  const g=s.markets?.regions?.[r.id]?.goods?.grain;
  if(!Number.isFinite(g?.stock)||!Number.isFinite(g.consumption))continue;
  const spare=Math.floor(g.stock)-Math.max(1,Math.ceil(g.consumption))-Number(r.id===paidAt);
  const lots=Math.min(3,Math.ceil(-food/4),spare,Math.floor((r.loyalty-40)/2));
  if(lots>0&&(!best||lots>best.lots||lots===best.lots&&r.loyalty>best.r.loyalty))best={r,g,lots};
 }
 if(!best)return null;
 const {r,g,lots}=best;
 if(commit){
  (s.front.requisitionDate??={})[id]=time(s);
  g.stock-=lots;g.consumed=(g.consumed||0)+lots;
  r.loyalty-=2*lots;
  s.factions[id].food+=4*lots;
 }
 return {where:r.id,food:4*lots,loyalty:2*lots};
}

// Put reservists into civilian transport, harvest and tax collection instead
// of the next levy. Each work party leaves the recruitment pool permanently.
// A district under siege cannot export either money or grain.
export function civilWork(s,id,forecast,commit=false,{mobilize=false}={}){
 const w=s.front,f=s.factions[id],now=time(s);
 const truce=roman(s.player)&&!s.localCampaign&&s.scenario!=='revolution'&&!s.wars.some(war=>war.includes(id))&&f?.food<6&&forecast.food<0;
 if(!w||!f||!roman(id)||(!civil(s,'caesar','senate')&&!truce)||s.defeat||
    !['standard','hard','expert'].includes(s.difficulty)||(s.difficulty==='standard'&&!mobilize)||w.workDate?.[id]===now)return null;
 const districts=s.regions.filter(r=>r.owner===id&&r.loyalty>=30&&!s.armies.some(a=>a.siege?.region===r.id));
 if(!districts.length)return null;
 const parties=Math.max(0,Math.floor((f.manpower-1200)/180));
 const need=(stock,net)=>Math.max(0,Math.ceil(8-stock-2*Math.min(0,net)));
 const capacity=key=>districts.reduce((v,r)=>v+Math.min(6,Math.floor(r[key]||0)),0);
 const food=Math.min(need(f.food,forecast.food),capacity('food'),parties);
 const treasury=Math.min(need(f.treasury,forecast.treasury),capacity('tax'),parties-food);
 const manpower=(treasury+food)*180;
 if(!Number.isFinite(manpower)||manpower<=0)return null;
 if(commit){
  (w.workDate??={})[id]=now;
  f.manpower-=manpower;f.food+=food;f.treasury+=treasury;
 }
 return {food,treasury,manpower};
}

// The monthly reserve can be restored by sending a portion of a stationary
// formation home. Leave a combat-ready cadre, never recall committed columns.
export function furlough(s,id,forecast,blocked=()=>false,commit=false){
 const w=s.front,f=s.factions[id];
 if(!w||!roman(id)||s.defeat||!civil(s,'caesar','senate')||!['standard','hard','expert'].includes(s.difficulty)||
    time(s)-(w.furloughDate?.[id]??-Infinity)<3)return null;
 const gap=Math.max(0,-forecast.food-Math.max(0,f.food-4)/2,
  -forecast.treasury-Math.max(0,f.treasury-4)/2);
 if(!(gap>0))return null;
 const army=s.armies.filter(a=>a.owner===id&&a.men>3000&&!a.move&&!a.siege&&!a.reorg&&
  !blocked(a.id)&&site(s,a.region)?.owner===id&&!s.armies.some(b=>b.siege?.region===a.region))
  .sort((a,b)=>b.men-a.men)[0];
 if(!army)return null;
 const count=Math.min(army.men-3000,Math.floor(army.men/3),Math.ceil(gap)*1100);
 if(commit){
  (w.furloughDate??={})[id]=time(s);
  if(army.mounted)army.mounted=Math.floor(army.mounted*(army.men-count)/army.men);
  army.men-=count;f.manpower+=count;
 }
 return {army,count};
}

// A field command cut off from its tax base may settle this month's
// unpaid wages in grain at the existing rate. Never convert old debt,
// pay non-military costs or spend the final march reserve.
export function fieldPayroll(s,id,cash,food,opening=s.factions[id].treasury){
 if(!s.front||!roman(id)||!civil(s,'caesar','senate')||!['standard','hard','expert'].includes(s.difficulty)||
    cash>=0||food<5||s.regions.filter(r=>r.owner===id).length>1)return 0;
 const troops=s.armies.reduce((n,a)=>n+(a.owner===id?a.men:0),0);
 const reserve=Math.max(2,Math.ceil(troops/1200));
 return Math.max(0,Math.min(Math.round(troops/1100),Math.floor((food-reserve)/3),
  Math.floor(Math.min(0,opening)-cash)));
}

// One emergency transport contract per month. This is less efficient
// than local civil work (360 instead of 180 reservists per unit).
// A landless column can earn rations by escorting a convoy, but only
// with a formed escort. Its workers leave the levy pool permanently.
export function hireOutEscort(s,id,commit=false){
 const f=s.factions[id],w=s.front;
 if(!w||!roman(id)||!roman(s.player)||s.scenario==='revolution'||s.localCampaign||
    s.difficulty!=='standard'||w.escortDate?.[id]===time(s)||!(f?.manpower>=2640))return null;
 const home=s.regions.some(r=>r.owner===id&&!s.armies.some(a=>a.siege?.region===r.id));
 const field=s.armies.some(a=>a.owner===id&&a.men>=600&&!a.siege);
 if(!home&&!field)return null;
 if(!(f.treasury<0||f.food<0||!home&&(f.food<4||f.treasury<4)))return null;
 const food=f.food<4?2:0,treasury=4-food;
 if(commit){
  (w.escortDate??={})[id]=time(s);
  f.manpower-=1440;f.food+=food;f.treasury+=treasury;
 }
 return {manpower:1440,food,treasury};
}

export function seekSettlement(s,id,other){
 if(!s.front||!civil(s,id,other)||time(s)-s.front.opened<180||s.front.chamber?.candidate)return false;
 const q=convention(s,id);
 return q.votes>=6&&q.opposition>=6&&s.factions[id].legitimacy<45;
}

// A stranded AI remnant below the operational threshold cannot receive
// regular field orders. Surrender to the opposing court only if it has
// no province, no relief column and no active attempt to recover a seat.
export function internRemnant(s,id,log){
 const w=s.front,rival=id==='caesar'?'senate':'caesar',f=s.factions[id];
 if(!w||!roman(id)||!civil(s,id,rival)||s.defeat||s.victory||
    s.regions.some(r=>r.owner===id)||!s.regions.some(r=>r.owner===rival)||
    f.food>=8&&f.treasury>=8)return false;
 const units=s.armies.filter(a=>a.owner===id&&a.men>0);
 if(!units.length||units.some(a=>a.move||a.siege||a.reorg)||
    units.reduce((n,a)=>n+a.men,0)>1200)return false;
 const now=time(s),previous=w.escortDate?.[id];
 if(!Number.isInteger(previous)||now-previous<0||now-previous>6)return false;
 const report={};
 for(const a of units){
  surrender(s,a,rival,report);
  const p=s.world?.characters?.[a.characterId];
  if(p?.alive){p.location=null;p.missing={origin:a.region,remaining:3,year:s.year,month:s.month}}
 }
 s.armies=s.armies.filter(a=>!units.includes(a));
 log(s,`A stranded command surrendered · ${report.interned} interned.`,`失去根据地的孤军投降，${report.interned} 人被俘。`);
 return true;
}
