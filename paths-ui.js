import {charter,fair} from './campaign-network.js';
import {challenge,sponsor} from './campaign-rivals.js';
import {rationQuote,debatePreview,reforms,action,initPaths,metrics,census,share,arts,units,programs,schools,milestones,basics,doctrines} from './paths.js';
import {racePanel,spectatorBoard} from './campaign-race-ui.js';
import {pledge} from './campaign-clock.js';
import {TRADITIONS} from './religious-demographics.js';
import {IDEAS,MATERIALS} from './inventions.js?v=world-main-merge-1';
import {FACTIONS} from './data.js?v=world-main-merge-1';
import {mapPoint} from './map.js?v=world-main-merge-1';

export const titles=['巨作|Legacy','宗教|Religion','统治|Dominion','科技|Science'];
export const modes=['文化影响|Readership','宗教分布|Faith','原始首都|Capitals','技术时代|Technology','抄本流向|Copies','教士行程|Clergy'];
const palette=['#c594ef','#faedbd','#ed8872','#85cbf5'];
const labels={
 relocated:'作品已转移至其他战区|Work relocated',creating:'创作中|Work in progress',waiting:'等待原料|Awaiting materials',lostAuthor:'作者已离任|Author unavailable',protected:'该教士享有通行保护|Clergy under safe conduct',reparations:'索赔 15 ¤|Demand 15 ¤',lostSite:'失去战区，项目中断|Project lost with territory',
 senate:'共和 · 季度稳定 +1|Republic · stability +1',crown:'王权 · 季度合法性 +1|Monarchy · legitimacy +1',staff:'职业军官 · 士气 +3，季度开支 3|Staff · morale +3 for 3 quarterly',exchange:'自由贸易 · 降低巨作售价|Trade · cheaper art',conscience:'宽容 · 异教区民心 +1|Tolerance · minority welfare',liberty:'解放奴隶 · 稳定 −5，学科研究加速|Emancipation · −5 stability, faster science',embassy:'使馆 · 免承诺费|Embassy · free pledges',schooling:'公学 · 季度人才能力 +1|Schools · quarterly skill +1',justice:'法治 · 恢复低忠诚|Law · restore low loyalty',
 author:'作家|Writer',philosopher:'哲学家|Philosopher',artist:'艺术家|Artist',musician:'音乐家|Musician',historian:'历史学家|Historian',architect:'建筑师|Architect',scientist:'科学家|Scientist',statesman:'政治家|Statesman',
 missionary:'传教士|Missionary',priest:'教士|Priest',apostle:'使徒|Apostle',theologian:'神学家|Theologian',inquisitor:'审判官|Inquisitor',prophet:'先知|Prophet',bishop:'主教|Bishop',pilgrim:'朝圣者|Pilgrim',
 mission:'传教次数 +2|Two extra charges',charity:'慈善 · 民心|Charity',tithe:'捐献 · 税收换民心|Tithe',ascetic:'禁欲 · 免维护|Asceticism',royal:'王权 · 合法性|Divine mandate',martial:'军心 · 士气|Morale',learning:'讲学 · 研究|Learning',commerce:'商旅传教|Trade missions',tolerance:'宽容 · 异教民心|Tolerance',crusade:'圣战 · 兵源|Mobilization',
 open:'开放|Open',unity:'统一|Unity',secular:'政教分离|Secular',tolerant:'宗教宽容|Tolerant',stop:'停止传教|Cease missions',mutual:'互不传教|Mutual restraint',withdraw:'撤回教士|Recall clergy',pass:'传教通行|Access',ransom:'赎回教士|Ransom',recognize:'承认信仰|Recognition',
 library:'图书馆|Library',greatLibrary:'大图书馆|Great library',theatre:'剧院|Theatre',studio:'雕塑工坊|Studio',lyceum:'哲学院|Lyceum',scriptorium:'抄写工坊|Scriptorium',translation:'翻译院|Translation',museum:'博物馆|Museum',college:'高等学府|College',altar:'祭坛|Altar',temple:'神庙|Temple',cathedral:'大圣殿|Sanctuary',seminary:'神学院|Seminary',pilgrimage:'朝圣中心|Pilgrimage',headquarters:'教务总部|Chapter',shrine:'圣地奇观|Great shrine',
 engineering:'工程学|Engineering',nature:'自然科学|Natural science',medicine:'医学|Medicine',metals:'冶金学|Metallurgy',power:'动力|Power',education:'信息与教育|Education',
 academy:'皇家科学院|Royal academy',repository:'世界知识总库|World repository',workshop:'精密机械工场|Precision works',engine:'动力工程|Power works',revolution:'第一次技术革命|Industrial dawn',
 published:'新作问世|Published',victory:'胜利|Victory',built:'工程完工|Built',fire:'原作损毁|Original lost',looted:'原作易主|Looted',signal:'竞争升级|Rival rising',martyr:'殉道|Martyr',broken:'违反禁教承诺|Pledge broken',debate:'辩论获胜|Debate won',damage:'工场事故|Breakdown',
 arrest:'逮捕|Arrest',expel:'驱逐|Expel',release:'释放|Release',execute:'处决|Execute',confiscate:'没收财产|Seize assets',
 ok:'已执行|Order accepted',owner:'原件不在手中|Original required',cost:'国库或信仰不足|Insufficient treasury or faith',busy:'已有项目或设施|Already built or busy',unit:'检查行动力、次数、位置和目标|Check actions, charges and location',followers:'圣地需有先知和至少 5% 本教人口|A prophet and 5% local believers required',requires:'尚缺前置、资金或设施|Check requirements, budget and facilities',region:'检查战区或对象|Check location or target',school:'需本地高等学府和两位科学家|Local college and two scientists needed',books:'需本地图书馆、翻译院与外国作品|Library, translation and a foreign work needed',expert:'需建筑师|Architect needed',materials:'本地原料不足|Local stock too low',army:'需当地驻军或满足远征条件|Local garrison or expedition conditions required',person:'不可招募或已有委托|Unavailable or occupied',refuse:'对方拒绝|Refused',pact:'已承诺或对象无效|Existing pact or invalid target',caught:'窃取失败，外交关系恶化|Theft failed, relations damaged',treasury:'国库不足|Insufficient funds',knowledge:'需先研究|Research first',known:'已研究|Known',stone:'缺石料|Need stone',timber:'缺木材|Need timber',site:'选址不符|Unsuitable site'
};
const goals=[
 ['史诗以上|Epic or better','类别|Genres','传世|Masterworks','覆盖外国|Foreign audiences','全球读者|Global readers'],
 ['创教并守住圣城|Founder & holy seat','各国主流|Majorities','全球信徒|World share'],
 ['无争夺首都|Secure seats','本国原都|Home seat'],
 ['六科研究|Disciplines','正常运转工程|Operational projects','核心区机械化|Core production','财政及设备|Solvency & repair']
];
const plates=[
 'M10 52 46 16M19 43C13 24 34 7 57 6L52 22 41 24 50 26Q39 43 19 43ZM12 57H54',
 'M8 52H56M14 45H50L55 34H9ZM31 30C11 21 35 14 32 5Q51 22 39 30M23 48V51M42 48V51',
 'M12 54H52V25L44 33 32 18 19 33 12 25ZM32 5V17M25 10H39M11 45H53M27 53V41H37V53',
 'M32 6V58M6 32H58M14 14 50 50M50 14 14 50M32 9A23 23 0 1 0 32 55A23 23 0 1 0 32 9M32 20A12 12 0 1 0 32 44A12 12 0 1 0 32 20'
];
const engraving=i=>`<svg viewBox="0 0 64 64" width="42" height="42" aria-hidden="true"><path d="${plates[i]}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></svg>`;

const visible=(s,u)=>u.owner===s.player||s.regions.find(r=>r.id===u.place)?.owner===s.player;
const pathLine=(ids,color)=>`<polyline points="${ids.map(id=>mapPoint(id).join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="4" stroke-dasharray="8 5" class="imm-route"/>`;
function tint(s,r,mode,w,n){
 const rite=Object.entries(r.population.traditions).sort((a,b)=>b[1]-a[1])[0]?.[0];
 const readers=Math.max(0,...w.works.filter(a=>a.origin===s.player&&!a.lost).map(a=>a.reach[r.id]||0));
 const level=w.nations[r.owner]?.levels.reduce((a,b)=>a+b,0)||0;
 if(mode===0)return `hsl(274 48% ${20+readers*.5}%)`;
 if(mode===1)return w.faiths[rite]?.color||TRADITIONS[rite]?.color||'#836740';
 if(mode===2)return Object.values(w.seats).includes(r.id)?FACTIONS[r.owner]?.color||'#a54733':'#58443c';
 if(mode===3)return `hsl(204 65% ${20+level*2.8}%)`;
 return mode===4&&readers?'#a382b5':'#385654';
}
export function atlasLayer(s,mode,zh,html){
 if(mode==null||!s.paths)return html;
 const w=s.paths,n=w.nations[s.player];
 let lines='',pins='';
 if(mode===4)lines=w.works.filter(a=>a.origin===s.player&&!a.lost).slice(-6).flatMap(a=>a.routes.map(pair=>pathLine(pair,'#ffd888'))).join('');
 if(mode===5)lines=w.units.filter(u=>u.owner===s.player).map(u=>pathLine([u.place,...u.route],'#fff2af')).join('');
 for(const r of s.regions){
  const [x,y]=mapPoint(r.id),color=tint(s,r,mode,w,n),capital=Object.values(w.seats).includes(r.id);
  const us=w.units.filter(u=>visible(s,u)&&u.place===r.id);
  if(mode===2&&!capital||mode===5&&!us.length)continue;
  const txt=mode===1?Math.round(share(r,n.faith))+'%':mode===2?'♜':mode===3?String(1+Math.floor((w.nations[r.owner]?.levels.reduce((a,b)=>a+b,0)||0)/4.5)):mode===5?'✦ '+us.length:Math.round(Math.max(0,...w.works.filter(a=>a.origin===s.player&&!a.lost).map(a=>a.reach[r.id]||0)))+'%';
  if(mode===5){
   pins+=us.slice(0,3).map((u,i)=>`<g transform="translate(${x+i*21-18} ${y-41})"><path d="M-10 23L-6 2H6L12 23Z" fill="${FACTIONS[u.owner]?.color||'#555'}" stroke="#fad796"/><circle cy="-3" r="6" fill="#e9bf89" stroke="#402817"/><path d="M-7 -4Q0 -18 7 -4M-10 9L-14 6M-14 -15V24" fill="none" stroke="#ffe3a3" stroke-width="3"/><path d="M-14 -15H2L-4 -10H-14Z" fill="${w.faiths[u.faith]?.color||'#ebc869'}"/></g>`).join('');
  }
  pins+=`<g transform="translate(${x} ${y-22})"><circle r="18" fill="${color}" stroke="#fae2a5" stroke-width="2"/><text y="5" text-anchor="middle" fill="white" stroke="#22170f" paint-order="stroke" stroke-width="3" font-size="13">${txt}</text></g>`;
 }
 return html.replace(/<path data-map-group="([^"]+)"[^>]*>/g,(m,ids)=>{
  const r=s.regions.find(r=>ids.split(',').includes(r.id));
  return r?m.replace(/fill="[^"]+"/,'fill="'+tint(s,r,mode,w,n)+'"'):m;
 }).replace(/<\/svg>\s*$/,()=>`<g pointer-events="none">${lines}${pins}</g></svg>`);
}
export function openPaths(s,zh,api,foreign=null,win=null){
 const w=initPaths(s),id=s.player,n=w.nations[id],f=s.factions[id],x=s.inventions[id];
 if(!n)return;
 const t=str=>String(str).split('|')[zh?0:1]||String(str).split('|')[0];
 const text=a=>a?.[zh?1:0]||'',esc=api.esc;
 const name=k=>text(FACTIONS[k]?.short)||esc(k);
 const portrait=k=>{
  const src=document.querySelector('[data-court="'+k+'"] img')?.getAttribute('src');
  return src?`<img class="imm-face" alt="" src="${esc(src)}">`:'';
 };
 const local=s.regions.filter(r=>r.owner===id);
 if(!local.length){
  const report=spectatorBoard(s,zh,name);
  if(!report)return;
  const panel=document.createElement('dialog');
  panel.className='imm';
  panel.innerHTML=`<header><strong>${t('战役积分榜|Campaign standings')}</strong><button data-do="close">×</button></header>
   ${report}<button data-do="close">${t('返回地图|Return to map')}</button>
   <button data-do="new">${t('新战役|New campaign')}</button>`;
  panel.onclick=e=>{
   const action=e.target.closest('[data-do]')?.dataset.do;
   if(action){panel.close();panel.remove();api.done(action)}
  };
  panel.oncancel=()=>panel.remove();
  document.body.append(panel);panel.showModal();return;
 }
 let place=local.find(r=>r.id===api.region)?.id||local[0]?.id,foreignId=foreign||Object.keys(w.nations).find(k=>k!==id&&s.regions.some(r=>r.owner===k)),destination=place;
 let tab=win?.path??(foreign?1:0),msg='',replay=null;
 const label=k=>id==='han'&&k==='temple'?t('宗庙|Ancestral temple'):id==='han'&&k==='seminary'?t('太学礼院|Ritual academy'):text([...MATERIALS,...IDEAS].find(i=>i.id===k)?.name)||esc(t(labels[k]||k));
 const faith=k=>esc(w.faiths[k]?.name||text(TRADITIONS[k]?.name)||t('新教团|New order')+' '+k.replace('rite',''));
 const region=k=>esc(text(s.regions.find(r=>r.id===k)?.name)||k);
 const d=document.createElement('dialog');d.className='imm';document.body.append(d);
 const close=()=>{d.close();d.remove()};d.oncancel=close;
 const btn=(kind,key,description,target='')=>`<button data-do="${kind}" data-key="${esc(key)}" data-to="${esc(target)}">${description}</button>`;
 const options=(a,v,fn)=>a.map(k=>`<option value="${esc(k)}" ${k===v?'selected':''}>${fn(k)}</option>`).join('');
 const sel=(k,body)=>`<select aria-label="${k}" data-sel="${k}">${body}</select>`;
 const group=(title,body)=>`<section><h3>${title}</h3>${body}</section>`;
 const prep=k=>known(k)?'✓ '+label(k):btn('study',k,t('研究 |Study ')+label(k));
 const known=k=>x.knownMaterial.includes(k)||x.knownIdeas.includes(k);
 function draw(){
 const r=s.regions.find(r=>r.id===place),data=metrics(s,id),info=data[tab];
 const building=k=>!known(k)?prep(k):r?.buildings.includes(k)?'✓ '+label(k):btn('build',k,t('建造 |Build ')+label(k));
 const facilities=(a,b)=>group(t('地方建设|Institutes'),Object.entries(programs).slice(a,b).map(([k,[pre,cost]])=>r?.institutes?.includes(k)?'✓ '+label(k):btn('institute',k,label(k)+' · '+cost+' ¤ <small>← '+label(pre)+'</small>')).join(' '));
 const owner=sel('foreign',options(Object.keys(w.nations).filter(k=>k!==id&&s.regions.some(r=>r.owner===k)),foreignId,name));
 const sites=sel('place',options(local.map(r=>r.id),place,region));
 let body='';
 if(tab===0){
  body=group(t('培养人才 · 8 ¤|Apprentices · 8 ¤'),arts.map(k=>btn('train',k,label(k))).join('')+`<p>${n.artist?label(n.artist.kind==='train'?n.artist.key:n.artist.awaitingMaterials?'waiting':'creating')+' · '+region(n.artist.place)+' · '+n.artist.left+t(' 月| mo'):t('委托一件作品需 5 ¤ 和本地纸草、木材或石材。|Commission for 5 ¤ plus local papyrus, timber or stone.')}</p>`+
  (n.artist?.awaitingMaterials?btn('moveWork','',t('移至所选战区 · 不重复收费|Move to selected region · already paid')):'')+
  n.people.map(p=>`<article>${btn('commission',p.id,esc(text(p.name))+' · '+label(p.role)+' #'+p.id+' · '+p.skill+' ✒')} <details><summary>${t('生平|Profile')} · ${Math.floor((w.time-p.born)/12)} · ♥ ${p.health}</summary>${region(p.birthplace)} · ${faith(p.faith)} · ${t('忠诚|Loyalty')} ${p.loyalty} · ${t('名望|Renown')} ${p.renown} · ${p.wealth} ¤ · ${t('导师|Mentor')} #${p.mentor||'—'} · ${t('对手|Rivals')} ${p.rivals.join(', ')} ${btn('dismiss',p.id,t('放逐|Exile'))}</details></article>`).join(''))+
  ((s.battles||[]).some(b=>b.attacker.owner===id||b.defender.owner===id)?group(t('将领亲笔战记 · 8 ¤|Command memoirs · 8 ¤'),s.battles.filter(b=>b.attacker.owner===id||b.defender.owner===id).slice(0,4).map(b=>{
    const a=b.attacker.owner===id?b.attacker:b.defender;
    return btn('memoir',b.id,esc(text(a.commander))+' · '+region(b.region)+(b.attackerWins===(a===b.attacker)?t(' 胜| Victory'):t(' 败 −2 合法性| Defeat −2 legitimacy')));
   }).join('')):'')+
  facilities(0,9)+group(t('作品馆|Gallery'),w.works.filter(a=>a.origin===id||a.holder===id||a.reach[place]).slice().reverse().map(a=>`<article class="imm-art" style="--ink:${['','#ccc','#87b87d','#73b0dc','#ca92e9','#ffd879'][a.quality]}"><b>${['','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ'][a.quality]}　${esc(text(a.title))||region(a.city)} · ${esc(text(a.by))||label(a.role)} #${a.id}</b><p>${name(a.origin)} → ${name(a.holder)} · ${a.condition}% · ${a.copies} ${t('抄本|copies')} · ${Object.keys(a.reach).length} ${t('战区|regions')}</p>${a.destroyed?t('原件遗失|Original lost'):a.holder===id?btn('tour',a.id,t('巡展|Tour')+' → '+name(foreignId),foreignId)+btn('copy',a.id,t('抄写 3|Copy 3'))+btn('restore',a.id,t('修复 5|Restore 5'))+btn('gift',a.id,t('赠送|Gift')+' → '+name(foreignId),foreignId)+w.works.filter(b=>b.holder===foreignId&&b.reach[place]&&!b.destroyed&&b.quality<=a.quality).slice(0,2).map(b=>btn('exchange',a.id,t('交换|Swap')+' #'+b.id,b.id)).join(''):btn('buy',a.id,t('购买|Buy')+' '+a.quality*7)+btn('steal',a.id,t('窃取 12|Steal 12'))}</article>`).join(''))+
  group(t('文化竞争|Rivalry'),btn('ban','',t('禁售 18 月|Ban for 18 mo'),foreignId)+(w.nations[foreignId]?.people||[]).filter(p=>p.renown).map(p=>btn('invite',p.id,t('招揽|Invite')+label(p.role)+' 30',foreignId)).join(''));
 }

 if(tab===1){

  const doctrine=sel('doctrine',options(doctrines,w.faiths[n.faith]?.doctrine||'mission',label));
  body=group(t('信仰与圣城|Faith & holy seat')+' · '+faith(n.faith)+' · ✦ '+x.faith,building('ritual_precinct')+
   `<p>${t('建成祭仪场所 → 培养先知 → 在当地创教。|Build a precinct, train a prophet and found here.')}</p>
   ${Object.entries(census(r)).filter(([k,v])=>v>0).map(([k,v])=>`<div>${btn('adopt',k,faith(k))} ${v.toLocaleString()} · ${share(r,k).toFixed(1)}%</div>`).join('')}
   <p>${label(n.policy)} · ${['open','unity','tolerant','secular'].map(k=>btn('policy',k,label(k)+' 5')).join('')}</p>
   ${w.faiths[n.faith]?.founder===id?region(w.faiths[n.faith].city)+doctrine+btn('reform','',t('改革 24 ✦|Reform 24 ✦')):`<input maxlength="32" id="imm-name" placeholder="${t('宗教名称|Faith name')}">${sel('badge',options(['✦','☀','☾','◆'],'✦',a=>a))}<input id="imm-color" type="color" value="#d4a542">${doctrine}${btn('found','',t('创教 16 ✦|Found 16 ✦'))}`}
   ${btn('extreme','',t('极限模式|Strict mode')+' '+(w.extreme?'90%':'>50%'))}`)+
   group(t('宗教单位 · 每季维护 1 ¤|Clergy · 1 ¤ quarterly'),Object.entries(units).map(([k,v])=>btn('recruit',k,label(k)+' '+v[0]+' ✦')).join('')+
    `<p>${t('目的地|Destination')} ${sel('destination',options(s.regions.map(r=>r.id),destination,region))}</p>`+
    w.units.filter(u=>visible(s,u)).map(u=>`<article><b>${name(u.owner)} · ${label(u.role)} · ${region(u.place)} ${u.route.length?' → '+region(u.route.at(-1)):''}</b>
    <p>${faith(u.faith)} · ♥ ${u.hp} · Lv.${u.level} · XP ${u.xp} · ✦ ${u.uses} · AP ${u.ap}</p>
    ${u.owner===id?u.prison?t('被俘|Captive'):btn('travel',u.id,t('前往|Travel'))+btn('spread',u.id,t('传教|Preach'))+btn('retire',u.id,t('退役|Retire'))+(u.xp>=3?btn('promote',u.id,t('演说|Voice'),'voice')+btn('promote',u.id,t('逻辑|Logic'),'logic'):'')+(['apostle','theologian','inquisitor'].includes(u.role)?w.units.filter(v=>v.place===u.place&&v.owner!==id&&v.faith!==u.faith&&!v.prison).map(v=>btn('debate',u.id,t('辩论|Debate')+' · '+label(v.role)+' '+debatePreview(s,u).power.toFixed(1)+' / '+debatePreview(s,v).power.toFixed(1),v.id)+'<small>'+debatePreview(s,u).range.map(region).join(' · ')+'</small>').join(''):''):(u.prison?['release','execute']:['expel','arrest','confiscate','execute']).map(k=>btn(k,u.id,label(k))).join('')}</article>`).join(''))+
   group(t('宗教外交|Faith diplomacy')+' · '+name(foreignId),t('停传 24 个月 · 关系低于 10 时需 8 ¤，互约免费，赎金 12 ¤。|24 months · 8 ¤ below 10 relations, mutual free, ransom 12 ¤.')+'<p>'+['stop','mutual','withdraw','pass','ransom','recognize',...(n.grievances[foreignId]>w.time?['reparations']:[])].map(k=>btn('treaty',k,label(k),foreignId)).join('')+'</p>'+w.treaties.filter(a=>a.actor===id||a.host===id).map(a=>`<p>${name(a.actor)} → ${name(a.host)} · ${a.broken?label('broken'):a.end-w.time+t(' 月| mo')}</p>`).join(''))+facilities(9);
 }
 if(tab===2)body=group(t('原始首都 · 守住六个月|Original seats · hold for six months'),Object.entries(w.seats).map(([k,v])=>`<article>${name(k)}　${btn('locate',v,'♜ '+region(v))} → ${name(s.regions.find(r=>r.id===v).owner)} ${s.armies.some(a=>a.siege?.region===v)?t('围城|Siege'):''}</article>`).join(''))+
 s.armies.filter(a=>a.owner===id&&rationQuote(s,id,a)).map(a=>{
  const q=rationQuote(s,id,a);
  return group(text(a.name)+' · '+region(a.region),t('断粮时按月消耗随军口粮，优先保留一份民粮。|An isolated army eats carried rations monthly. One grain lot stays with civilians.')+
    '<p>'+t('已有|Carried')+' '+(a.fieldRations||0)+' / '+a.men+' '+t('人月|soldier-months')+'</p>'+
    btn('fieldMill',a.id,t('加工一份谷物 · 6000 人月|Mill 1 grain · 6,000 soldier-months')+' · '+q.cost+' ¤',a.region));
 }).join('')+
 (!s.eurasia&&w.seats.han?group(t('西域远征 · 米底与鄯善之间|Central Asian expedition'),s.armies.filter(a=>a.owner===id&&['media','shanshanOasis'].includes(a.region)).map(a=>btn('passage',a.id,text(a.name)+' · 18 ¤ + 20 '+t('粮 · 8 月|food · 8 mo'))).join('')):'');
 if(tab===3){
  const era=Math.floor(n.levels.reduce((v,k)=>v+k,0)/4.5);
  body=group(t(['古典|Classical','帝国工程|Engineering','学术繁荣|Scholastic','机械革新|Mechanical','技术革命|Industrial'][era]),schools.map((k,i)=>`<article><b>${label(k)} ${n.levels[i]}/3</b>　${prep(basics[i])} ${n.levels[i]<3?btn('discipline',k,t('研究|Study')+' '+(7+n.levels[i]*3)+' ¤'):'✓'} ${n.inspired?.[i]?'⚡':''}</article>`).join(''))+
  group(t('国家工程|Grand projects'),milestones.map((k,i)=>`<article>${n.labs[k]?'✓ '+region(n.labs[k])+' · '+label(k):btn('milestone',k,label(k)+' '+(20+5*i)+' ¤')} <small>${t(['六科Ⅰ · 高等学府与两位科学家|I · College and two scientists','六科Ⅱ · 图书馆、翻译院、外来巨作、木材 2|II · Library, translation, foreign work, 2 timber','六科Ⅲ · 建筑师、铁铜木各 1|III · Architect, iron, copper and timber','木材 2|2 timber','铁 1|1 iron'][i])}</small></article>`).join('')+
  btn('machine','',t('机械化 12 ¤|Mechanize 12 ¤'))+(n.damage?btn('repair','',t('修复 10 ¤|Repair 10 ¤')):''));
 }
 const review=w.wins.some(a=>a.id===id)&&!s.world.dynasties?.finalized
  ?btn('archive','',t('查看结局与封存|Review & archive')):'';
 const leaders=Object.entries(w.nations).filter(([k])=>s.regions.some(r=>r.owner===k)).sort((a,b)=>b[1].progress[tab]-a[1].progress[tab]);

 d.style.setProperty('--accent',palette[tab]);
 d.innerHTML=`<header><span>SPQR　/　III</span><strong>${t('四条通往不朽之路|Four paths to immortality')}</strong><button data-do="close">×</button></header>
 ${win?`<div class="imm-laurel"><i class="imm-finale">${engraving(win.path)}</i>${name(win.id)} · ${t(titles[win.path])} · ${label('victory')} ${win.year}/${win.month} ${review}${btn('close','',t('继续游戏|Continue'))}${btn('new','',t('新战役|New campaign'))}</div>`:''}
 <nav>${data.map((a,i)=>`<button data-do="tab" data-key="${i}" aria-pressed="${i===tab}" style="--tone:${palette[i]};--pct:${n.progress[i]}%"><i>${engraving(i)}</i><span>${t(titles[i])}<b>${n.progress[i]}%</b></span></button>`).join('')}</nav>
 <div class="imm-bar">${win?'':review}${sites} ${owner}　${Math.floor(f.treasury)} ¤　✦ ${x.faith} ${btn('tree','',t('科技与思想|Tech & civics'))}${n.project?label(n.project.key)+' · '+n.project.left:''}${r?.instituteJob?label(r.instituteJob.key)+' · '+r.instituteJob.left:''}</div>
 <div class="imm-msg" role="status">${esc(msg||t(['培养四类人才并委托创作。跨境传播会消耗抄本，记得增抄。|Train four professions and commission works. Foreign circulation uses copies. Replenish them in the gallery.','从祭仪场所开始，先知需 20 信仰，创教需 16。|Build a precinct, recruit a prophet for 20 faith, then found for 16.','点击原始首都定位，消灭守军并解除围城。|Locate a seat, defeat its garrison and lift the siege.','先研究基础科技，再推进六科。培养两位科学家和一位建筑师。|Study prerequisites, advance six disciplines and train two scientists and an architect.'][tab]))} ${x.research?label(x.research.id)+' · '+x.research.remaining:''} ${r?.construction?label(r.construction.id)+' · '+r.construction.remaining:''}</div>
 <main class="imm-layout"><div>${racePanel(s,zh,name,region,btn,place)}${r&&r.loyalty<80?group(t('地方赈济|Grain relief'),region(place)+' · '+t('忠诚 |Loyalty ')+Math.floor(r.loyalty)+' · '+t('存粮 |Stock ')+Math.floor(f.food)+'<br>'+
 (s.armies.some(a=>a.siege?.region===place)?t('围城中无法送粮|Blocked by siege'):s.year*12+s.month-(r.lastAnnona??-Infinity)<3?t('本季已赈济|Supplied this quarter'):f.food<12?t('需要 12 粮|Requires 12 grain'):btn('annona','',t('发 12 粮 · 忠诚 +8 · 满意 +5|Send 12 grain · Loyalty +8 · Satisfaction +5')))):''}${body}
 <details><summary>${t('九项制度改革 · 15 ¤ · 3 月|Nine reforms · 15 ¤ · 3 mo')} ${n.law?label(n.law.key)+' · '+n.law.left:''}</summary>
 ${Object.entries(reforms).map(([k,v])=>`<article>${prep(v)} → ${n.laws?.includes(k)?'✓ '+label(k):btn('reformLaw',k,label(k))}</article>`).join('')}</details></div><div>${group(t('胜利条件|Conditions')+'　'+n.streak[tab]+'/'+info.duration+t(' 月| mo'),info.counts.map(([v,m],i)=>`<p>${t(goals[tab][i])}　<b>${tab===0&&i===4?(v/100).toFixed(1)+'% / >60%':v+'/'+m}</b><progress max="${m||1}" value="${v}"></progress></p>`).join(''))}
 ${group(t('地图图层|Map layers'),modes.map((a,i)=>btn('map',i,t(a))).join('')+btn('map','off',t('恢复|Reset')))}
 ${group(t('世界排名|Standings'),leaders.map(([k,a],i)=>`<p>${i+1}　${portrait(k)}${name(k)}　${a.progress[tab]}% ${a.progress[tab]>=85?'⚠':''}</p>`).join(''))}
 ${group(t('战役年鉴|Chronicle'),w.wins.map(a=>`<p>${name(a.id)} · ${t(titles[a.path])} ${a.year}/${a.month}</p>`).join('')+w.events.filter(e=>[e.actor,e.target].includes(id)||['signal','victory'].includes(e.kind)).slice(0,10).map(a=>`<p>${name(a.actor)} · ${label(a.kind)} ${a.target?name(a.target):''} ${a.kind==='signal'?a.value+'%':''}</p>`).join('')+(w.history.length?`<input type="range" min="0" max="${w.history.length-1}" value="${replay??w.history.length-1}" id="imm-year"><p id="imm-history"></p>`:''))}</div></main>`;
 const slider=d.querySelector('#imm-year');
 if(slider){slider.oninput=()=>{
  replay=+slider.value;const snap=w.history[replay];
  d.querySelector('#imm-history').innerHTML=`${snap.year}　${snap.people.toLocaleString()}　${snap.treasury} ¤<svg viewBox="0 0 2600 650">${Object.entries(snap.borders).map(([k,a])=>`<circle cx="${mapPoint(k)[0]}" cy="${mapPoint(k)[1]}" r="27" fill="${FACTIONS[a]?.color||'#aaa'}"><title>${region(k)} · ${name(a)}</title></circle>`).join('')}</svg>`;
 };slider.oninput()}
 }
 d.onchange=e=>{
  const k=e.target.dataset.sel;if(!['place','foreign','destination'].includes(k))return;
  if(k==='place')place=e.target.value;if(k==='foreign')foreignId=e.target.value;if(k==='destination')destination=e.target.value;
  refresh();
 };
 function refresh(){const y=d.scrollTop,box=d.querySelector('.imm-layout')?.scrollTop;draw();d.scrollTop=y;d.querySelector('.imm-layout').scrollTop=box||0}
 d.onclick=e=>{
  const b=e.target.closest('[data-do]');if(!b)return;
  const {do:k,key,to}=b.dataset;
  const val=q=>d.querySelector(q)?.value;
  if(['rival','back','charter','fair'].includes(k)){
   const ok=k==='fair'?fair(s,id,+key):k==='charter'?charter(s,id,key,to):k==='rival'?challenge(s,id,key):sponsor(s,id,key);
   msg=ok?t('命令已执行|Order executed'):t('请检查资源、围城与期限|Check resources, sieges and deadlines');
   refresh();return;
  }
  if(k==='pledge'){pledge(s,id,key);refresh();return}
  if(k==='tab'){tab=+key;msg='';draw();return}
  if(['tree','map','locate','close','new','archive'].includes(k)){close();api.done(k,key);return}
  if(k==='extreme'){if(!w.wins.length){w.extreme=!w.extreme;for(const a of Object.values(w.nations))a.streak[1]=0}refresh();return}
  if(k==='execute'&&!confirm(t('处决将损害外交关系，并可能引发殉道。确定？|Execution damages relations and may create a martyr. Proceed?')))return;
  const result=action(s,id,k,['found','reform'].includes(k)?val('[data-sel=doctrine]'):key,k==='fieldMill'?to:k==='travel'?destination:k==='passage'?(s.armies.find(a=>a.id===key)?.region==='media'?'shanshanOasis':'media'):place,to,{name:val('#imm-name'),badge:val('[data-sel=badge]'),color:val('#imm-color')});
  msg=k==='debate'&&result==='ok'?name(w.events[0].actor)+' · '+label('debate'):label(result);refresh();
  if(k==='debate'&&result==='ok'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)d.querySelector('.imm-msg').animate([{background:'#ac7f32',transform:'scale(1.05)'},{background:'#161b19',transform:'scale(1)'}],{duration:900});
 };
 draw();d.showModal();
}
