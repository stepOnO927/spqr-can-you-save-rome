import {balance} from './front.js';
// Roman field council. Only player actions spend resources. No enemy orders are read.
const now=s=>12*s.year+s.month;
export const roman=s=>['caesar','senate'].includes(s.player)&&!s.localCampaign&&s.scenario!=='revolution';
const atWar=s=>s.wars.some(pair=>pair.includes('caesar')&&pair.includes('senate'));
const own=s=>s.regions.filter(r=>r.owner===s.player);
const troops=s=>s.armies.filter(a=>a.owner===s.player&&a.men>0);
const held=(s,id)=>own(s).some(r=>r.id===id);
const station=(s,id)=>troops(s).filter(a=>!a.move&&a.region===id);
const strength=units=>units.reduce((n,a)=>n+a.men,0);
const cap=n=>Math.min(100,Math.max(0,n));
const over=s=>s.defeat||s.victory||s.peacefulVictory;
const label=(s,id,z)=>s.regions.find(r=>r.id===id)?.name?.[z?1:0]||'—';
// Each brief names an observable, reproducible predicate. No true enemy strengths.
const wins=s=>(s.battles||[]).filter(b=>(b.attacker.owner===s.player&&b.attackerWins)||(b.defender.owner===s.player&&!b.attackerWins));
const goals={
 reserve:['Raise field strength by 2,000','扩军两千',s=>strength(troops(s)),2000],
 shield:['Win using shields','盾阵取胜',s=>wins(s).filter(b=>b.attacker.owner===s.player&&b.tactic==='cover').length,1],
 pincer:['Win a flanking attack','夹击获胜',s=>wins(s).filter(b=>b.flank&&b.attacker.owner===s.player).length,1],
 ward:['Win on defense','守势歼敌',s=>wins(s).filter(b=>b.defender.owner===s.player).length,1],
 treasury:['Build a 20 ¤ surplus','增加二十国库',s=>s.factions[s.player].treasury,20],
 order:['Restore four stability','稳定度增加四点',s=>s.factions[s.player].stability,4,100],
 right:['Gain five legitimacy','合法性增加五点',s=>s.factions[s.player].legitimacy,5,100],
 stores:['Establish a depot','建设前进仓库',s=>own(s).filter(r=>r.depot===s.player).length,1],
 medics:['Return 200 veterans','收治二百伤兵',s=>s.front?.restored?.[s.player]||0,200],
 amnesty:['Exchange prisoners','交换战俘',s=>s.front?.exchanges||0,1],
 school:['Graduate an officer','完成军官训练',s=>s.front?.graduates?.[s.player]||0,1],
 arms:['Field another legion','增编一个军团',s=>troops(s).length,1],
 cohesion:['Restore average morale by eight','平均士气恢复八点',s=>Math.floor(troops(s).reduce((n,a)=>n+a.morale,0)/Math.max(1,troops(s).length)),8,100],
 peace:['End a war','结束一场战争',s=>-s.wars.filter(x=>x.includes(s.player)).length,1,0],
 advance:['Expand by two theaters','净增两个战区',s=>own(s).length,2],
 bridge:['Guard both sides of the Alps','驻守山南与纳博讷高卢',s=>['cisalpine','narbo'].filter(id=>held(s,id)&&strength(station(s,id))>=800).length,0,2],
 coast:['Secure southern Italy and Sicily','确保意南与西西里控制权',s=>['italiaS','sicilia'].filter(id=>held(s,id)).length,0,2],
 iberia:['Unify Hispania','统一西班牙两地',s=>['hispaniaN','hispaniaS'].filter(id=>held(s,id)).length,0,2],
 gaul:['Control all three Gallic theaters','统一高卢三战区',s=>['gaul','narbo','cisalpine'].filter(id=>held(s,id)).length,0,3],
 south:['Garrison the African granary','非洲粮仓驻军两千',s=>held(s,'africa')?strength(station(s,'africa')):0,0,2000],
 consuls:['Secure Picenum and Rome','稳控皮凯努姆与罗马',s=>['picenum','roma'].filter(id=>held(s,id)).length,0,2],
 east:['Secure the Greek crossing','控制伊庇鲁斯与亚该亚',s=>['epirus','achaia'].filter(id=>held(s,id)).length,0,2]
};
function expand(s,options,base,fresh){
 const w=s.fieldCouncil,f=s.factions[s.player],extra=[];
 for(const [kind,[,,score,delta,limit]] of Object.entries(goals)){
  if(!fresh(kind))continue;
  const n=score(s),target=delta?n+delta:limit;
  if(target<=n||target>limit||(!delta&&!n&&kind!=='south'))continue;
  if(kind==='amnesty'&&(!s.front?.captives.some(p=>p.owner===s.player)||!s.front.captives.some(p=>p.captor===s.player)))continue;
  if(kind==='medics'&&!(s.front?.care.filter(p=>p.owner===s.player).reduce((v,p)=>v+p.count,0)>=200))continue;
  if(['stores','school','arms','reserve'].includes(kind)&&(f.treasury<24||f.food<8))continue;
  if(kind==='pincer'&&troops(s).length<2)continue;
  if(kind==='school'&&!troops(s).some(a=>a.skill<5))continue;
  extra.push({kind,id:base.id,target,months:delta?8:12,gold:0,food:0,available:true});
 }
 const starting=(w.tries*7+Math.abs(w.offer))%Math.max(1,extra.length);
 const selected=extra.slice(starting).concat(extra.slice(0,starting));
 const decrees=options.filter(o=>!o.months),standard=options.filter(o=>o.months&&o.available);
 const head=standard.filter(o=>['link','relief','rally','drill','hold'].includes(o.kind));
 const preferred=[...new Set([...head,...standard])];
 const supply=standard.find(o=>o.kind==='granary');
 const next=[...new Set([...preferred.slice(0,2),...(supply&&w.tries%3===2?[supply]:[]),...selected,...preferred])];
 return decrees.concat(next.slice(0,4-decrees.length));
}
const titles={
 ...Object.fromEntries(Object.entries(goals).map(([k,v])=>[k,v.slice(0,2)])),
 bread:['Open the granaries','开仓安民'],levy:['Veterans’ oath','老兵宣誓'],
 link:['Reopen the Via Flaminia','打通弗拉米尼亚大道'],relief:['Relief column','机动救援'],rally:['Recall the stragglers','收拢溃兵'],
 hold:['Hold the line','保卫前线'],drill:['Rebuild the legion','休整补员'],
 drive:['Break the cordon','突破封锁'],strike:['Seize the initiative','夺取主动'],
 granary:['Winter provisions','冬粮储备'],rescue:['Relieve the garrison','驰援守军']
};
function note(s,kind,id,result){
 const w=s.fieldCouncil;
 w.log.unshift({kind,id,result,year:s.year,month:s.month});
 if(['capture','fall','bread','levy'].includes(kind)){
  w.capitals||={};
  w.capitals[kind]=w.log[0];
 }
 w.log.length=Math.min(24,w.log.length);
 w.serial++;w.notice=true;
}
export function createCouncil(s){
 return {owner:s.player,start:now(s),due:now(s)+6,serial:0,log:[],wins:0,tries:0};
}
function finish(s,ok){
 const w=s.fieldCouncil,m=w.mission,f=s.factions[s.player];
 if(ok){
  w.wins++;
  if(m.kind==='drill'){
   const a=station(s,m.id).find(a=>a.id===m.unit);
   if(s.front)a.experience=Math.round(100*a.experience*a.men/(a.men+m.reserve))/100;
   a.men+=m.reserve;a.morale=cap(a.morale+18);
  }else if(m.kind==='link'){f.food+=14;f.treasury+=12}
  else if(m.kind==='relief'||m.kind==='rally'){
   for(const a of station(s,m.id))a.morale=cap(a.morale+15);
   f.stability=cap(f.stability+5);
  }else if(m.kind==='granary'){f.treasury+=16;f.stability=cap(f.stability+3)}
  else if(m.kind==='hold'||m.kind==='rescue'){f.food+=10;f.legitimacy=cap(f.legitimacy+3)}
  else {f.treasury+=18;f.legitimacy=cap(f.legitimacy+5)}
 }else{
  if(m.reserve)f.manpower+=m.reserve;
  f.legitimacy=cap(f.legitimacy-2);
 }
 note(s,m.kind,m.id,ok?'won':'lost');
 w.recent=[m.kind,...(w.recent||[])].slice(0,2);
 w.last=m.kind;w.mission=null;w.due=now(s)+2;
}
export function advanceCouncil(s,hadRome){
 const w=s.fieldCouncil;
 if(!roman(s)||!w||w.owner!==s.player)return;
 const t=now(s),m=w.mission;
 if(m){
  const present=station(s,m.id),left=m.end-t;
  if(Object.hasOwn(goals,m.kind)&&!s.defeat&&goals[m.kind][2](s)>=m.target)finish(s,true);
  else if(over(s)||!atWar(s)){
   if(m.reserve)s.factions[s.player].manpower+=m.reserve;
   note(s,m.kind,m.id,'closed');w.mission=null;w.due=t+3;
  }else if(Object.hasOwn(goals,m.kind)){
   if(left<=0)finish(s,false);
  }else if(m.kind==='link'){
   const joined=['roma','italiaN'].every(id=>held(s,id)&&strength(station(s,id))>=800);
   if(joined||left<=0)finish(s,joined);
  }else if(m.kind==='relief'||m.kind==='rally'){
   const joined=held(s,m.id)&&present.some(a=>a.id===m.unit);
   if(joined||!held(s,m.id)||left<=0)finish(s,joined);
  }else if(m.kind==='drive'||m.kind==='strike'){
   const won=m.kind==='drive'?held(s,m.id):s.battles?.some(b=>now(b)>m.begin&&b.attacker.owner===s.player&&b.attackerWins);
   if(won||left<=0)finish(s,!!won);
  }else if(m.kind==='granary'){
   if(left<=0)finish(s,s.factions[s.player].food>=m.target);
  }else if(m.kind==='rescue'){
   if(!held(s,m.id)||left<=0||strength(present)>=m.target)finish(s,held(s,m.id)&&strength(present)>=m.target);
  }else{
   const intact=held(s,m.id)&&(m.kind==='hold'?strength(present)>=m.target:present.some(a=>a.id===m.unit));
   if(!intact||left<=0)finish(s,intact);
  }
 }
 if(hadRome!==held(s,'roma')){
  const taken=!hadRome;
  note(s,taken?'capture':'fall','roma','history');
  w.rome=taken&&!w.decree&&!over(s)?t+3:null;
 }
 if(Number.isFinite(w.rome)&&t>=w.rome){w.rome=null;note(s,'delay','roma','history')}
 if(!over(s)&&atWar(s)&&!w.mission&&t>=w.due){
  w.due=t+5;w.offer=t+4;w.serial++;w.notice=true;
 }
}
export function choices(s,adjacent){
 const w=s.fieldCouncil,t=now(s),f=s.factions[s.player],options=[];
 if(!w||over(s)||!roman(s)||w.owner!==s.player)return [];
 const add=(kind,id,months,gold,food,extra={})=>options.push({kind,id,months,gold,food,...extra,
  available:(!gold||f.treasury>=gold)&&(!food||f.food>=food)&&(!extra.reserve||f.manpower>=extra.reserve)});
 if(Number.isFinite(w.rome)&&w.rome>t&&held(s,'roma')){
  add('bread','roma',0,0,8);add('levy','roma',0,0,0);
 }
 if(!atWar(s)||w.mission||!Number.isFinite(w.offer)||w.offer<=t)return options;
 const bases=own(s).sort((a,b)=>strength(station(s,b.id))-strength(station(s,a.id)));
 const base=bases[0];if(!base)return options;
 const unit=station(s,base.id).sort((a,b)=>a.morale-b.morale)[0];
 const borders=bases.filter(r=>adjacent(r.id).some(e=>!held(s,e.to)));
 const weak=borders.find(r=>strength(station(s,r.id))<1500);
 const fresh=kind=>!(w.recent||[w.last]).includes(kind);
 const road=['roma','italiaN'];
 if(road.some(id=>held(s,id))&&road.some(id=>!held(s,id))&&fresh('link'))
  add('link',road.find(id=>!held(s,id)),8,0,3);
 const hurt=troops(s).filter(a=>!a.move&&a.morale<50&&a.region!==base.id&&adjacent(a.region).some(e=>e.to===base.id))[0];
 if(hurt&&fresh('rally'))add('rally',base.id,5,0,0,{unit:hurt.id});
 else if(unit&&weak&&weak!==base&&adjacent(base.id).some(e=>e.to===weak.id)&&fresh('relief'))
  add('relief',weak.id,5,0,0,{unit:unit.id});
 if(weak&&fresh('rescue'))add('rescue',weak.id,4,0,0,{target:1500});
 if(unit&&fresh('drill'))add('drill',base.id,3,9,4,{reserve:900,unit:unit.id});
 if(unit&&fresh('hold'))add('hold',base.id,4,4,0,{target:Math.max(1,Math.min(2500,Math.floor(strength(station(s,base.id))*.75)))});
 if(!held(s,'roma')&&fresh('drive'))add('drive','roma',7,0,0);
 else add('strike',base.id,6,0,0);
 if(fresh('granary'))add('granary',base.id,4,0,0,{target:Math.max(10,Math.ceil(f.food)+6)});
 return expand(s,options,base,fresh);
}
export function accept(s,kind,adjacent){
 const m=choices(s,adjacent).find(o=>o.kind===kind&&o.available);
 if(!m)return false;
 const f=s.factions[s.player],w=s.fieldCouncil;
 f.food-=m.food;f.treasury-=m.gold;w.notice=false;
 if(!m.months){
  w.decree=kind;w.rome=null;
  if(kind==='bread'){f.legitimacy=cap(f.legitimacy+6);f.stability=cap(f.stability+4)}
  else {f.manpower+=1800;f.stability=cap(f.stability-5);for(const a of station(s,'roma'))a.morale=cap(a.morale+12)}
  note(s,kind,m.id,'decree');
 }else{
  f.manpower-=m.reserve||0;w.offer=null;w.tries++;
  w.mission={...m,begin:now(s),end:now(s)+m.months};
 }
 return true;
}

function brief(m,z){
 const d=(a,b)=>z?b:a,N=m.target;
 if(Object.hasOwn(goals,m.kind))return d('Target ','目标值 ')+N+d(' → +18 ¤ and 5 legitimacy',' → 国库 +18、合法性 +5');
 return ({
  link:d('Garrison both Rome and Northern Italy with 800 each → +14 grain, +12 ¤','罗马与意北各留驻至少 800 人 → 粮食 +14、国库 +12'),
  rally:d('Return this legion to base → garrison morale +15, stability +5','将疲军撤回此地 → 驻军士气 +15、稳定 +5'),
  relief:d('Move this legion to the frontier → garrison morale +15, stability +5','将指定军团调往此地 → 驻军士气 +15、稳定 +5'),
  bread:d('−8 grain · +6 legitimacy · +4 stability','粮食 −8 · 合法性 +6 · 稳定 +4'),
  levy:d('−5 stability · +1,800 manpower · Rome garrison morale +12','稳定 −5 · 兵源 +1,800 · 罗马驻军士气 +12'),
  hold:d('Keep '+N+' stationed every month → +10 grain, +3 legitimacy','每月留守至少 '+N+' 人 → 粮食 +10、合法性 +3'),
  rescue:d('Bring the garrison to 1,500 → +10 grain, +3 legitimacy','守住并增兵至 1,500 人 → 粮食 +10、合法性 +3'),
  drill:d('Keep the selected unit here → 900 reserves join, morale +18','指定军团留在原地 → 预留的 900 人入伍、士气 +18'),
  drive:d('Take Rome → +18 ¤, +5 legitimacy','夺取罗马 → 国库 +18、合法性 +5'),
  strike:d('Win an attacking battle → +18 ¤, +5 legitimacy','主动进攻并赢得一场野战 → 国库 +18、合法性 +5'),
  granary:d('Finish with '+N+' grain → +16 ¤, +3 stability','期末存粮达到 '+N+' → 国库 +16、稳定 +3')
 })[m.kind];
}
const events={...titles,capture:['Rome taken','占领罗马'],fall:['Rome lost','罗马失守'],delay:['Decree expired','敕令逾期']};
const results={won:['Fulfilled','达成'],lost:['Failed · −2 legitimacy','失败 · 合法性 −2'],closed:['Ended','终止'],decree:['Enacted','颁行']};
const when=(a,z)=>z?(a.year<0?'前':'公元')+(a.year<0?-a.year:a.year+1)+'年'+a.month+'月':a.month+'/'+(a.year<0?-a.year:a.year+1)+(a.year<0?' BCE':' CE');
const entry=(e,z)=>[when(e,z),events[e.kind]?.[+z],results[e.result]?.[+z]].filter(Boolean).join(' · ');
export function mountCouncil(s,z,adjacent,pause,render,esc,focus){
 const w=s.fieldCouncil,card=document.querySelector('.lv-card');
 if(!w||!card||over(s)||w.owner!==s.player)return;
 const d=(a,b)=>z?b:a,t=now(s),m=w.mission,opts=choices(s,adjacent);
 if(!opts.length&&!m&&!w.log.length)return;
 const recent=w.log[0];
 const btn=document.createElement('button');
 btn.id='field-council';
 const left=n=>Math.max(0,n-t)+d(' mo',' 月');
 btn.textContent=(w.notice?'◆ ':'')+(Number.isFinite(w.rome)&&w.rome>t?d('Rome • Decree','罗马 · 颁令')+' '+left(w.rome):m?titles[m.kind]?.[+z]+' · '+left(m.end):opts.length?d('War council','军议择策')+' · '+left(w.offer):(recent?.result==='lost'?d('Failed · −2 legitimacy','失约 · 合法性 −2'):recent?.result==='won'?d('Objective fulfilled','军议达成'):d('Council record','军议回执')))+' ›';
 card.prepend(btn);
 btn.onclick=()=>{
  pause();w.notice=false;
  const dialog=document.createElement('dialog');
  dialog.className='campaign-dialog consilium';
  const place=id=>esc(label(s,id,z));
  const describe=o=>'<strong>'+esc(titles[o.kind]?.[+z])+' · '+place(o.id)+'</strong>'+
   (o.unit?' · '+esc(troops(s).find(a=>a.id===o.unit)?.name?.[+z]||'—'):'')+
   '<small>'+esc(brief(o,z))+'</small>';
  const f=s.factions[s.player];
  const ceremony=Number.isFinite(w.rome)&&w.rome>t;
  const forum=ceremony?`<svg class="rostra" viewBox="0 0 420 98" aria-hidden="true">
  <circle cx="210" cy="64" r="61" fill="#d99251"/>
  <path fill="#472725" d="M0 84V47L53 30 104 53V84H307V45L369 25 420 49V90Z"/>
  <path fill="#231918" d="M0 89H90V78H115V36L210 6 305 36V78H330V89H420V99H0Z"/>
  <path stroke="#eace94" stroke-width="3" fill="none" d="M109 36L210 4 311 36H109M112 41H308M108 79H312M98 84H322M91 89H329"/>
  <path stroke="#ceac74" stroke-width="8" d="M125 43V76M146 43V76M167 43V76M188 43V76M232 43V76M253 43V76M274 43V76M295 43V76"/>
  <path fill="#9e3024" stroke="#eac68a" d="M197 40H223V65L210 73 197 65Z"/></svg>`:'';
  dialog.innerHTML='<button class="leave">×</button><b>SENATVS · '+esc(f.treasury)+' ¤　'+d('Grain ','粮 ')+esc(f.food)+'</b>'+forum+
   '<h2>'+ (Number.isFinite(w.rome)&&w.rome>t?d('The Forum awaits your decree','罗马广场，万众静候')+' · '+left(w.rome):d('Council of war','军团会议'))+'</h2>'+
   (ceremony?'<p>'+d('The grain queue reaches the Forum. Open the stores or summon the veterans before the city turns on you.','领粮的队伍已排到广场。开仓能稳住人心，召回老兵能稳住城防。三个月内决定，逾期两项都放弃。')+'</p>':'')+
   (m?'<section>'+describe(m)+'<progress max="'+Number(m.months)+'" value="'+(t-m.begin)+'"></progress>'+left(m.end)+' · '+(Object.hasOwn(goals,m.kind)?goals[m.kind][2](s)+'/'+Number(m.target):m.kind==='link'?['roma','italiaN'].map(id=>place(id)+' '+strength(station(s,id))+'/800').join(' · '):m.kind==='granary'?d('Grain ','粮食 ')+Number(f.food)+'/'+Number(m.target):d('Garrison ','驻军 ')+strength(station(s,m.id)))+'<button data-focus>'+d('Locate on map','前往战区')+' ›</button></section>':'')+
   opts.map(o=>'<button data-pact="'+o.kind+'" '+(o.available?'':'disabled')+'>'+describe(o)+
    (o.months?'<em>'+o.months+d(' months',' 个月')+(o.gold?' · −'+o.gold+' ¤':'')+(o.food?d(' · Grain −',' · 粮 −')+o.food:'')+'</em>':'')+
    (o.available?'':d(' · Insufficient reserves',' · 资源不足'))+'</button>').join('')+
   (opts.some(o=>o.months)||m?'<p>'+d('Choose one operation. Issue orders on the map. Failure costs 2 legitimacy. Unused drill reserves return.','作战目标限选一项，需自行在地图下令。失败扣 2 合法性，未入伍的预备兵退回。')+'</p>':'')+
   w.log.slice(0,5).map(e=>'<p>'+esc(entry(e,z))+' · '+place(e.id)+'</p>').join('');
  document.body.append(dialog);
  dialog.onclose=()=>dialog.remove();
  dialog.querySelector('.leave').onclick=()=>dialog.close();
  dialog.querySelector('[data-focus]')?.addEventListener('click',()=>{dialog.close();focus(m.id)});
  for(const b of dialog.querySelectorAll('[data-pact]'))b.onclick=()=>{
   if(accept(s,b.dataset.pact,adjacent)){dialog.close();render()}
  };
  dialog.showModal();
 };
}
export function history(s){
 const rows=(s.battles||[]).filter(b=>[b.attacker.owner,b.defender.owner].includes(s.player)).map(b=>{
  const attack=b.attacker.owner===s.player;
  return {region:b.region,year:b.year,month:b.month,win:b.attackerWins===attack,loss:attack?b.lossA:b.lossD};
 });
 const peak=rows.slice().sort((a,b)=>b.loss-a.loss)[0];
 const w=s.fieldCouncil;
 const log=[...(w?.log||[]).slice(0,8),...Object.values(w?.capitals||{})]
  .filter((e,i,all)=>all.findIndex(a=>a.kind===e.kind&&now(a)===now(e))===i);
 return {count:rows.length,wins:rows.filter(b=>b.win).length,loss:rows.reduce((n,b)=>n+b.loss,0),
  moments:[...new Set([rows.at(-1),rows.find(b=>b.region==='roma'),rows.find(b=>b.win),peak,rows[0]])].filter(Boolean),
  operations:[w?.wins||0,w?.tries||0],log,remaining:strength(troops(s)),lands:own(s).length};
}
export function epitaph(s,h,z,esc){
 if(!h||!Array.isArray(h.moments)||!Array.isArray(h.log))return '';
 const d=(a,b)=>z?b:a;
 return '<section class="fasti"><b>'+esc(h.wins)+d(' wins / ',' 胜 / ')+esc(h.count-h.wins)+d(' losses',' 败')+' · '+d('Casualties ','伤亡 ')+esc(h.loss)+'</b>'+
 '<p>'+d('Theaters ','战区 ')+esc(h.lands)+d(' · Troops ',' · 余兵 ')+esc(h.remaining)+d(' · Operations ',' · 军议 ')+esc(h.operations?.[0])+'/'+esc(h.operations?.[1])+'</p>'+
 [...h.moments,...h.log].filter(Boolean).sort((a,b)=>now(a)-now(b)).map(b=>'<p>'+esc(b.kind?entry(b,z)+' · '+label(s,b.id,z):when(b,z)+' · '+label(s,b.region,z)+' · '+(b.win?d('Won','胜'):d('Lost','败'))+' −'+b.loss)+'</p>').join('')+'</section>';
}

export function risk(s,units,q,dest,tactic,read,flank,fort,sightings,z){
 const d=(a,b)=>z?b:a;
 const morale=Math.round(units.reduce((n,a)=>n+a.morale*a.men,0)/q.men);
 const factor=({charge:1.12,cover:.92,reserve:.94})[tactic]||1;
 const food=Math.min(1,Math.max(.65,(s.factions[s.player].food-q.food)/20));
 const terrain=({urban:1.25,hills:1.2,forest:1.12,desert:1.06})[dest.terrain]||1;
 const wall=fort&&!fort.stale?fort.band[1]:0;
 const counter=!flank&&read===tactic;
 const readiness=s.front?units.reduce((v,a)=>v+a.men*((a.organization??85)/500+.83)*(a.owner==='caesar'&&a.experience>=2?balance.veteran:1)*(1-Math.min(.16,(a.fatigue||0)/600)),0)/q.men:1;
 const power=readiness*q.men*factor*(flank?1.12:counter?.9:1)*food*(.65+morale/200);
 const resistance=terrain*(1+.12*wall);
 const parity=Math.max(1,Math.round(power/resistance));
 const seen=sightings.filter(a=>a.region===dest.id&&now(s)-now(a)<=3).length;
 const loss=n=>Math.min(q.men,Math.round(n*.31*(tactic==='charge'?1.25:tactic==='cover'?.8:tactic==='reserve'?.65:1)*(n/parity)**.25));
 const heavy=parity<q.men*.8||morale<50||q.first!==q.months||counter;
 return '<div class="field-risk">'+(heavy?d('⚠ High risk','⚠ 高风险'):d('Field estimate','战前推演'))+
 d(' · Morale ',' · 士气 ')+morale+d(' · Recent sightings ',' · 近三月目击 ')+seen+
 d(' · Enemy strength unknown',' · 敌军人数未知')+
 '<br>'+d('Break-even vs standard troops ≈ ','按普通守军估算，约能抗衡 ')+parity+
 d(' · Loss if beaten by equal / double numbers ≈ ',' 人 · 同兵力 / 两倍敌军下战败约伤亡 ')+loss(q.men)+' / '+loss(q.men*2)+
 '<small>'+d('Terrain +','地形守方 +')+Math.round((terrain-1)*100)+'% · '+
 (fort&&!fort.stale?d('Fort ≤ ','工事 ≤ ')+wall:d('Unknown forts excluded','未知工事未计'))+
 (food<1?d(' · Low grain',' · 缺粮减战力'):'')+
 (q.first!==q.months?d(' · Split arrival, total optimistic',' · 分批抵达，合计偏高'):'')+
 d(' · Excludes officers & equipment',' · 未计将领、装备')+'</small></div>';
}
