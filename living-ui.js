import {recordExperience} from './experience.js?v=first-play-polish-4';
import {municipalQuote,proposeMunicipalAccord} from './municipal-accord.js';
import {offerRelief,reliefQuote,localTruce} from './town-relief.js';
import {guardAt,answerCourt} from './rival-courts.js';
import {replay} from './field-replay.js';
import {districtPolicy,purse,roadLoss,convoyQuote,contracts,incidents,destinations,cargo,toll,mandate,bargaining,sharedGoods,caravanQuote,eligible,affairs,home,principal,turn,join,order,projects,laws,groups,votes,yieldQuote,salePrice} from './living.js';
import {names,plots,workshops} from './provinces.js';
import {panorama,vista} from './living-art.js';
import {FACTIONS} from './data.js?v=world-main-merge-1';
import {mapPoint,LAND,RIVERS} from './map.js?v=world-main-merge-1';
import {hanWorld,romanView} from './han/world.js?v=world-main-merge-1';
import {CHARACTER_CATALOG} from './characters.js?v=world-main-merge-1';

const labels={
 envoys:['Dispatch desk','急报'],
 voyage:['Convoys','护送'],
 field:['Resources','产地'],mill:['Workshops','工坊'],works:['Projects','工程'],council:['Council','议政'],bulletin:['Dispatches','要闻'],war:['Battle','战况'],road:['Silk Road','丝路']
};
const units={food:['food','粮食'],manpower:['levies','兵源'],treasury:['gold','国库'],stability:['stability','稳定'],legitimacy:['legitimacy','合法性'],weapons:['arms','兵器'],provisions:['rations','口粮'],wine:['wine','酒']};
const signed=v=>v>0?'+'+v:v;
const folded=new WeakSet();
const offsets={cisalpine:[-46,-35],italiaN:[27,-38],roma:[-35,26],picenum:[66,0],italiaS:[19,34],sicilia:[-25,48],narbo:[-24,20],hispaniaN:[-45,-40],illyricum:[12,-25],epirus:[30,-22],hanGuanzhong:[-20,0],hanHenan:[18,0]};
export function mountLiving(s,lang,api){
 if(!eligible(s))return;
 const zh=lang==='zh',T=(en,cn)=>zh?cn:en,txt=v=>v?.[+zh]||'',esc=api.esc;
 const f=s.factions[s.player],han=s.player==='han',red=s.player==='caesar',rival=red?'senate':'caesar';
 const own=s.regions.filter(r=>r.owner===s.player&&plots(r.id).length);
 if(!own.length)return;
 const primary=principal(s),army=s.armies.find(a=>a.id===primary&&a.owner===s.player);
 const to=han?'hanHexi':'italiaN',route=army&&api.preview?.(primary,to),march=route?.ok;
 const initial=affairs(s),battle=(s.battles||[]).find(b=>[b.attacker.owner,b.defender.owner].includes(s.player));
 const debut=!api.atlas&&!initial.jobs.length&&!initial.works.length&&!initial.opening&&s.year===-49&&s.month===1&&!s.estates?.pending?.length;
 const region=id=>esc(txt(s.regions.find(r=>r.id===id)?.name)||id);
 const country=id=>esc(txt(FACTIONS[id]?.short)||id);
 const head=han?T('Guard the Hexi corridor','守住河西走廊'):red?T('Cross the Rubicon?','渡过卢比孔河？'):T('Hold the road to Rome','扼守罗马门户');
 const lead=han?T('Send the capital guard west or build up supplies?','京师卫军西援，还是先屯粮？'):red?T('Legion XIII awaits your order at the river.','第十三军团在河畔等候你的命令。'):T('Caesar is close. Send Pompey north?','凯撒逼近，要让庞培北上吗？');
 const btn=(cmd,title,extra='',off=false,kind='')=>`<button type="button" class="${kind}" data-lv="${esc(cmd)}" ${off?'disabled':''}>${title}${extra?`<small>${extra}</small>`:''}</button>`;
 const marchButton=()=>btn('march',han?T('Reinforce Hexi','增援河西'):red?T('Cross the Rubicon','渡河进军'):T('Reinforce Ariminum','北上增援'),march?route.months+T(' mo',' 月')+' · '+T('rations ','口粮 ')+route.provisionCost:T('Not available','当前不可行'),!march,'lv-primary');
 const affairsAI=s.courtsAI;
 const alerts=()=>[...(affairsAI?.pending||[])].sort((a,b)=>a.until-b.until);
 const urgentItem=alerts()[0];
 const titles={aid:T('A grain loan','借粮解围'),officer:T('An officer wants a post','请命出仕'),raid:T('Supply raid','敌军截粮'),ally:T('Alliance at risk','盟约告急')};
 const namesake=item=>item.kind==='officer'?esc(txt(CHARACTER_CATALOG[item.actor]?.name)):country(item.actor);
 const portrait=item=>{
  const key=item.kind==='officer'?item.actor:s.knowledge?.[s.player]?.[item.actor]?.reportedLeaders?.[0];
  const face=['caesar','pompey','cleopatra','ptolemy','orodes','artavasdes','juba','bocchus','bogud','deiotarus','pharnaces','antony','cicero','cato','lepidus','scipio','labienus'].includes(key);
  return face?`<img class="envoy-face" alt="" src="./assets/portraits/${key}-128.jpg">`:`<span class="envoy-face">${({aid:'⚖',officer:'♜',raid:'⚔',ally:'⚑'})[item.kind]}</span>`;
 };
 function envoys(){
  const w=s.courtsAI;
  const notices=alerts().map(item=>{
   const id=item.id,who=namesake(item),ttl=item.until-turn(s);
   const button=(choice,title,cost,off=false)=>btn('respond:'+id+':'+choice,title,cost,off,'lv-primary');
   let line='',choices='';
   if(item.kind==='aid'){
    line=(han?T('The Hexi corridor needs supplies. ','河西路远，鄯善愿意接济。'):T('An Egyptian shipment is ready. ','埃及粮船已备妥。'))+T('Take 18 grain now. In three months 8 gold will be collected automatically. Repay for +6 relations, default for −12.','现在收下 18 粮，三个月后自动还 8 金。按期偿付关系 +6，国库不足则违约，关系 −12。');
    choices=button('accept',T('Take grain','接受粮援'),'+18')+btn('respond:'+id+':pass',T('Decline','婉拒'));
   }else if(item.kind==='raid'){
    line=region(item.place)+' · '+T('Raiders threaten up to 9 grain and 18% of cargo on this road. Station 2,000 ready troops here by next month or hire patrols.','敌军将夺走最多 9 粮，途经此地的运输队还会损失 18% 货物。下次月结时在此驻守 2,000 名待命士兵，或雇用巡逻队。');
    choices=btn('site:'+item.place,T('Locate','前往战区'),guardAt(s,item.place)?T('Guard present','已有驻军'):T('Guard needed','缺少驻军'))+button('patrol',T('Hire patrol','雇用巡逻队'),'−5 ¤',f.treasury<5);
   }else if(item.kind==='ally'){
    line=T('Our ally is considering a break. Restore relations above 10 before the deadline. If talks fail they may join our enemy.','盟友正考虑毁约。期限前将关系修复至 10 以上，否则对方可能投向敌营。');
    choices=button('repair',T('Send tribute','赠送礼金'),T('−12 gold · relations +25','−12 金 · 关系 +25'),f.treasury<12);
   }else{
    const person=s.world.characters[item.actor];
    line=T('Loyalty ','忠诚 ')+Math.round(person?.loyalty||0)+T(' · still without a post at expiry costs 20 loyalty. At 20 or below, this officer may defect.',' · 到期仍被闲置将失去 20 忠诚，降至 20 或以下可能叛逃。');
    choices=button('appoint',T('Appoint quartermaster','任命粮官'),T('−7 gold · loyalty +15 · +3 grain × 3 months','−7 金 · 忠诚 +15 · 三个月每月 +3 粮'),f.treasury<7||!!w.steward)+btn('works',T('Consider for public works','考虑任命监工'));
   }
   return `<article class="envoy-case"><div>${portrait(item)}<b>${who} · ${titles[item.kind]}</b><small>${ttl===1?T('Last chance','本月截止'):ttl+T(' months',' 个月')}</small></div><p>${line}</p><div class="lv-grid">${choices}</div></article>`;
  }).join('');
  const results={
   expired:T('Offer expired','提议过期'),ended:T('Circumstances changed','局势已变'),held:T('Crisis averted','危机解除'),raided:T('Grain lost','损失粮食'),
   awaitNotice:T('Await a formal treaty notice','等待正式盟约通知'),defected:T('Changed sides','转投敌营'),snub:T('Passed over · loyalty','未获任用 · 忠诚'),
   repaid:T('Loan settled · relations +6','已还款 · 关系 +6'),default:T('Default · relations −12','违约 · 关系 −12'),
   declined:T('Offer declined','婉拒援助'),accepted:T('Grain received +18','收到粮援 +18'),patrolled:T('Patrol secured the road','巡逻队保住粮道'),
   renewed:T('Gift sent · relations +25','礼金送达 · 关系 +25'),appointed:T('Quartermaster appointed','粮官就任')
  };
  return `${notices||`<p>${T('No urgent decisions. Watch the frontier and keep allies close.','暂无急报。留意边防和盟友关系。')}</p>`}
   ${w?.loan?`<p>${country(w.loan.actor)} · ${T('8 gold due in ','8 金还款倒计时 ')}${w.loan.due-turn(s)} ${T('mo','月')}</p>`:''}
   ${w?.steward?`<p>${esc(txt(CHARACTER_CATALOG[w.steward.actor]?.name))} · ${T('Quartermaster','粮官')} +3 ${T('grain','粮')} × ${w.steward.left}</p>`:''}
   ${(w?.history||[]).slice(0,6).map(row=>`<div class="lv-line"><b>${namesake(row)}</b><span>${esc(results[row.outcome])} ${['snub','raided'].includes(row.outcome)?row.value:''}</span></div>`).join('')}`;
 }
 const card=document.createElement('section');card.className='lv-card';
 const recent=initial.news.find(a=>a.at===turn(s)),armyOnRoad=s.armies.find(a=>a.owner===s.player&&a.move);
 const latestBattle=battle?.month===s.month&&battle?.year===s.year;
 const message=latestBattle?T('Battle at ','战斗 · ')+region(battle.region):initial.issue?initial.issue.pirates?T('Pirates offshore','海盗来袭'):T('Smuggling exposed','发现走私'):initial.deal?country(initial.deal.actor)+T(' sent an offer','派来使团'):armyOnRoad?region(armyOnRoad.move.to)+' · '+armyOnRoad.move.remaining+T(' mo',' 个月'):recent?esc(zh?recent.zh:recent.en):T('Manage your realm','经营领土');
 const term=mandate(s),elapsed=turn(s)-initial.start;
 const training=s.experience?.presentation==='beginner'&&s.experience?.guide?.hints&&!s.experience.guide.skipped&&!s.experience.guide.paused;
 const tradeStep=w=>w.lesson?.stage==='stock'&&!w.stock[w.lesson.g]?'used':w.lesson?.stage;
 const tradeOpen=training&&tradeStep(initial)==='stock'&&!latestBattle;
 const relay=initial.convoy,delivery=initial.arrival?.at===turn(s)&&!relay;
 const event=relay?.stage===1;
 const story=delivery?initial.arrival.status==='delivered'?T('Convoy arrived','运输队抵达'):T('Crew returned','人员已撤回'):relay?.delay?T('Route blocked','道路中断'):event?txt(incidents[relay.event]):relay?region(relay.to)+' · '+relay.health+'%':T('Take an escort contract','接下护送委托');
 const headline=tradeOpen?T('Cargo ready · sell','货物已入库 · 去出售'):debut?head:message;
 const target=han?'hanHexi':red?'italiaN':'roma';
 const goal=!s.living?T('Start goals','开启挑战'):term?term.m?term.m.done?T('Mandate fulfilled','新政达成'):term.m.progress+'/'+term.goal[term.m.i]+T(' · months left ',' · 剩余月数 ')+term.left:T('Choose a mandate','定下半年目标'):T('Year I','首年')+' · '+(initial.achieved?.length||0)+'/3';
 const urgent=initial.issue||initial.deal;
 const [cmd,hint]=latestBattle?['war',T('Review battle','战斗回放')]:urgent?['bulletin',T('Reply now','处理要闻')]:f.food<18?['mill',T('Provision troops','加工补给')]:term&&!term.m?['bulletin',T('Pledge','立誓')]:elapsed<3?['site:'+target,T('Front','前线')+' · '+region(target)]:initial.factions.some(n=>n<30)?['council',T('Dissent','派系抵制')]:Object.values(initial.stock).some(n=>n>0)?['mill',T('Sell goods','出售库存')]:['field',T('Send workers','派遣工队')];
 const changes=initial.change?`<div class="lv-change">${initial.change.map((n,i)=>`<span class="${n<0?'down':''}">${txt(units[['treasury','food','manpower'][i]])} ${signed(n)}</span>`).join('')}</div>`:'';
 const stakes=han?T('Hexi must hold until month 3. The guard needs eight months.','第三个月核算河西。援军八个月才到，先靠守军。'):T('Hold ','第三个月守住')+region(target)+T(' in month 3.','。');
 const full=debut&&!relay&&!delivery&&!folded.has(s);
 card.innerHTML=`<div class="lv-large ${full?'lv-first':''}">${full?panorama(s):vista(s,relay||initial.arrival,'trailMini')}
 <div class="lv-line"><button data-lv="open">${headline}</button>${full?btn('fold','−'):''}</div>
 ${full?`<p>${stakes}</p><div class="lv-actions">${marchButton()}${btn('open',T('More paths','其他路线'),T('Talk · build','谈判 · 建设'))}</div>`:''}
 ${!debut?`${changes}<div class="lv-actions">${btn('bulletin',goal)}${btn(cmd,hint+' ›','','','lv-primary')}</div>`:''}
 ${urgentItem?`<button class="envoy-prompt" data-lv="envoys">${portrait(urgentItem)}<b>${titles[urgentItem.kind]} · ${alerts().length}</b><span>›</span></button>`:''}
 <button class="trail-enter" data-lv="voyage"><span>${event?'!':'◆'}　${story}</span> <b>${relay?relay.stage+1+'/3':(initial.trips||0)+' ★'} ›</b></button>
 <div class="lv-links">${btn('field',T('Gather','采集'))}${btn('works',T('Build','建设'))}${btn('council',T('Council','议政'))}${btn('bulletin',T('News','要闻'))}</div></div>
 ${urgentItem?btn('envoys',titles[urgentItem.kind]+' ›','',false,'envoy-mini'):''}
 <button class="lv-compact" data-lv="${relay||delivery?'voyage':'open'}">${relay||delivery?story:headline} ›</button>`;
 if(!api.atlas)document.querySelector('.map-wrap').append(card);
 let district=own.find(r=>r.id===api.selectedRegion)?.id||own.find(r=>r.id===home(s))?.id||own[0].id;
 let good=plots(district)[0].good,wage=2,page='open',dialog=null,feedback='';
 let path=Math.max(0,destinations(s).findIndex(line=>line.open));
 const tab=id=>btn(id,txt(labels[id]),'',false,page===id?'current':'');
 function opening(w){
  return `${panorama(s)}<h2>${head}</h2><p>${lead} ${stakes} ${T("Reward","奖励")} +8 ¤</p><div class="lv-grid">
  ${marchButton()}
  ${btn('supply',T('Buy provisions','整备粮仓'),T('−9 gold · +14 food','国库 −9 · 粮食 +14'),f.treasury<9)}
  ${btn('rally',han?T('Summon the court','召集朝议'):T('Address the people','广场演说'),T('−6 gold · legitimacy +5 · nobles −6','国库 −6 · 合法性 +5 · 贵族 −6'),f.treasury<6)}
  ${han?btn('works',T('Build beacons','兴建烽燧'),T('Plan your frontier','规划边塞工程')):btn('peace',T('Seek terms','秘密议和'),T('Send a real envoy · ','寄出议和信 · ')+api.cost+' ¤',f.treasury<api.cost)}
  ${btn('estate',T('Take a contract','接商人订单'),T('Earn a second crew','解锁第二支工队'))}
  ${btn('field',T('Explore resources','勘察产地'),T('Hire workers · craft goods','雇工 · 加工'))}
  </div>`;
 }
 const selectRegion=()=>`<label>${T('District','战区')} <select data-district>${own.map(r=>`<option value="${r.id}" ${r.id===district?'selected':''}>${region(r.id)}</option>`).join('')}</select></label>`;
 function atlas(){
  const view=han?'1960 220 554 348':'-16 40 1310 548';
  return `<svg class="lv-atlas" viewBox="${view}" aria-label="${T('Production map','产地地图')}"><path d="${LAND}" fill="#b4a478" fill-rule="evenodd" stroke="#ebd19a" stroke-width="2"/><path d="${RIVERS}" fill="none" stroke="#5e8082" stroke-width="2"/>
  ${s.regions.filter(r=>plots(r.id).length&&han===/^(han|shanshan)/.test(r.id)).map(r=>{
   const [x,y]=mapPoint(r.id),[dx,dy]=offsets[r.id]||[0,0],mine=r.owner===s.player,first=plots(r.id)[0].good;
   return `<g transform="translate(${x+dx} ${y+dy})" role="button" tabindex="0" data-lv="loc:${r.id}" aria-label="${region(r.id)}"><title>${region(r.id)} · ${txt(names[first])}</title><path d="M0 0l${-dx} ${-dy}" stroke="#33231c" stroke-width="3"/><circle r="28" fill="${r.id===district?'#832621':mine?'#184336':'#403731'}" stroke="${mine?'#ffdb75':'#827353'}" stroke-width="4"/><text text-anchor="middle" y="7" font-size="20" fill="#ffedbd">${txt(names[first]).slice(0,zh?2:3)}</text></g>`;
  }).join('')}</svg>`;
 }
 function policyText(){
  const p=districtPolicy(s,district);
  if(!p)return '';
  const limit=p.limit*200;
  return '<p class="lv-capacity">'+T('Up to '+limit+' workers · Keep '+p.reserve+' months of local consumption.',
   '工人上限 '+limit+' 人 · 地方保留 '+p.reserve+' 个月用量。')+
   (!p.build?T(' Administer the district before starting or resuming public works.','完成行政整顿后方可开工或复工。'):'')+
   (p.blocked?T(' Siege suspends local work and depot access.','围城期间停工，地方仓库关闭。'):'')+'</p>';
 }
 function accordPanel(r,t){
  const q=municipalQuote(s,r,t),c=t.municipalAccord;
  const settled=c?.phase==='concluded'&&c.actor===s.player&&t.controller===s.player&&t.legalSovereign===s.player&&r.titleTreaty?.to===s.player;
  if(!settled&&q.reason==='unavailable')return '';
  const heading='<article data-town-accord="'+esc(t.id)+'"><h3>'+esc(txt(t.name))+'</h3>';
  if(settled)return heading+'<p>'+T('Municipal accord ratified. The title and administration are united. The militia remains local.',
   '城镇协议已获批准，法理与行政归属一致，保留当地民兵。')+'</p></article>';
  const lord=esc(txt(FACTIONS[t.legalSovereign].short));
  const terms=T('The district treaty left this town’s title with ','地区和约后，本城法理仍属于')+lord+
   T('. The council votes in two months. The sovereign must also consent. Allow at least six months for ratification. The town retains its militia.',
   '。两个月后由议事会表决，还须原政权批准，最快六个月生效。保留本城民兵。');
  const costs=T('Pay 2 gold for couriers. Reserve 8 gold for the former sovereign and 4 gold plus 4 food for the town. Unratified terms return the reserves.',
   '支付 2 金信使费，另预留 8 金补偿原政权、4 金和 4 粮给本城。未获批准时退回预留款粮。');
  const pending=q.reason==='pending',waiting=pending&&(c.phase==='council'?
   T('Council vote in ','议事会表决还需 ')+(c.sent+2-turn(s))+T(' months',' 个月'):
   T('Council agreed. Awaiting the sovereign’s reply.','议事会已同意，等待原政权回函。'));
  const reason=pending?waiting:q.reason==='resources'?T('Insufficient reserves','储备不足'):
   q.reason==='district_busy'?T('Another town in this district is negotiating','本区另一城镇正在商谈'):
   q.reason==='cooldown'?T('Next hearing in ','下次受理还需 ')+q.months+T(' months',' 个月'):'';
  return heading+'<p>'+terms+'</p><p>'+costs+'</p>'+
   btn('accord:'+t.id,T('Seek municipal union · 14 gold and 4 food','协商城镇加入 · 14 金及 4 粮'),reason,!q.ok)+'</article>';
 }
 function councils(){
  const r=own.find(a=>a.id===district);
  if(!r)return '';
  return (r.localEntities||[]).map(t=>{
   if(t.type!=='roman_town')return '';
   const accord=accordPanel(r,t);
   if(accord||t.controller===s.player)return accord;
   const c=t.relief,q=reliefQuote(s,r,t);
   if(!q.ok&&q.reason==='unavailable')return '';
   const active=localTruce(s,r,t),pending=c?.status==='pending';
   const title=active?T('Truce · months left ','地方停战 · 剩余月数 ')+(c.until-turn(s)):
    pending?T('Negotiating · months left ','商谈中 · 剩余月数 ')+(c.sent+2-turn(s)):
    q.reason==='cooldown'?T('Council will hear offers in ','议事会再次受理还需 ')+(c.sent+6-turn(s))+T(' months',' 个月'):
    T('Send relief · 2 gold and 4 food','提出赈粮停战 · 2 金及 4 粮');
   return '<article data-town-council="'+esc(t.id)+'"><h3>'+esc(txt(t.name))+'</h3><p>'+
    T('Two months for a reply. A refusal returns the grain. The town keeps its militia and allegiance. Acceptance suspends sieges and submission demands for twelve months, ends local tax penalties, restores one loyalty per month below 60 and allows one extra crew in unadministered occupied land.',
    '两个月后答复，遭拒退粮。城镇保留守军与归属。接受后十二个月内不得围城或要求归降，免除此城税收损失，忠诚低于 60 时每月恢复 1 点，未整顿占领区最多可多派一队。')+
    '</p>'+btn('relief:'+t.id,title,q.reason==='resources'?T('Insufficient reserves','储备不足'):'',!q.ok)+'</article>';
  }).join('');
 }
 function tradeTutor(w){
  if(!training||!['field','mill'].includes(page))return '';
  const l=w.lesson,stage=tradeStep(w),g=l?.g;
  const step=stage==='sold'?3:stage==='stock'?2:stage==='crew'?1:0;
  const steps=[T('Hire','派工'),T('Settle','结算'),T('Sell','出售')];
  const line=stage==='crew'?region(l.id)+' · '+txt(names[g])+' × '+l.qty+T(' due next month. Wages paid ',' 下月入库，已付工资 ')+l.cost+' ¤':
   stage==='stock'?txt(names[g])+' × '+w.stock[g]+T(' in stock · sell up to three or keep for crafting.',' 已入库，可卖出最多三批，也能留给工坊。'):
   stage==='sold'?txt(names[g])+' × '+l.sold+T(' sold for ',' 售得 ')+l.cash+' ¤ · '+T('First crew cost ','首支工队工资 ')+l.cost+' ¤':
   stage==='lost'?T('Interrupted by war. Workers returned. Pick another district.','战事中断，工队已返回。换个战区再试。'):
   stage==='used'?T('Cargo used elsewhere. Dispatch another crew to practice selling.','货物另有用途，重新派工即可练习出售。'):
   T('Compare pay, workers and output. Workers return next month.','对比工资、人手和产量。派出的工人下月归队。');
  return `<aside class="apprentice"><b>${step===3?T('First sale complete','首单成交'):T('First sale','第一笔买卖')}</b>
  ${steps.map((v,i)=>`<span class="${i===step?'now':''}">${i<step?'✓ ':''}${v}</span>`).join('')}
  <p>${line}</p>${step===2&&page==='field'?btn('mill',T('Go to warehouse','去仓库')):''}</aside>`;
 }
 function field(w){
  const q=yieldQuote(s,district,good,wage),mine=own.some(r=>r.id===district);
  return `${training?'':atlas()}<div class="lv-line"><h3>${region(district)}</h3>${selectRegion()}</div>
   <div class="lv-plots">${plots(district).map(p=>btn('plot:'+p.good,txt(names[p.good]),'◆'.repeat(p.grade),false,p.good===good?'current':'')).join('')}</div>
   ${policyText()}
   ${!mine?`<p>${T('Take this district to access these resources.','控制此地后才可采集。')}</p>`:!q?T('Under siege','围攻期间停工'):`<div class="lv-line">${[1,2,3].map(v=>{
     const option=yieldQuote(s,district,good,v);
     return btn('wage:'+v,T('Wage ','月薪 ')+v+' ¤',training?T('Cost ','花费 ')+option.cost+' ¤ → '+option.qty+T(' lots',' 批'):'',false,wage===v?'current':'');
    }).join('')}</div>
   <p>${T('Willing','意愿')} ${q.morale}% · ${q.teams*200} ${T('workers','人')} · ${q.peak?T('Peak season','旺季'):T('Normal season','平季')} · ${T('Next month','下月')} +${q.qty} ${txt(names[good])}</p>
   ${btn('work',q.busy?T('Crews out · advance a month','已派工，推进月份结算'):T('Dispatch','派工')+' · −'+q.cost+' ¤','',q.busy||!q.qty||f.treasury<q.cost,'lv-primary')}`}
   ${btn('mill',T('Warehouse & recipes','仓库与加工'))}${btn('focus',T('View on map','地图定位'))}${councils()}${training?atlas():''}`;
 }
 function mill(w){
  const policy=districtPolicy(s,district);
  const stock=Object.entries(w.stock).filter(([g,n])=>n>0);
  return `<h3>${T('Warehouse · tap to sell up to 3','仓库 · 点击出售，单次最多 3 批')}</h3><div class="lv-grid">
  ${stock.map(([g,n])=>btn('sell:'+g,txt(names[g])+' × '+n,T('Unit price ','单价 ')+salePrice(s,+g)+' ¤')).join('')||btn('field',T('Gather materials','前往采集'))}
  ${w.vintages.length?btn('uncork',T('Sell oldest vintage','出售最老一批酒'),(turn(s)-w.vintages[0].at)+T(' mo · up to 12',' 个月 · 12 个月封顶')):''}</div>
  <h3>${T('Deliver to','成品送至')} · ${selectRegion()}</h3>
  ${policyText()}<details><summary>${T('Transfer to / from local depot','地方仓库调拨')} · ${region(district)}</summary><p>${T('Move up to three batches at a time.','每次调拨至多三批。')}</p>
  ${Object.entries(sharedGoods).map(([g,k])=>{
   const item=s.markets?.regions?.[district]?.goods?.[k];if(!item)return '';
   return `<div class="lv-line">${txt(names[g])} · ${item.stock} ⇄ ${w.stock[g]||0}<div>${btn('collect:'+g,T('Collect','取出'),'',policy.blocked||item.stock<=item.consumption*policy.reserve)}${btn('deposit:'+g,T('Deposit','存入'),'',policy.blocked||!w.stock[g])}</div></div>`;
  }).join('')}</details>
  <div class="lv-grid">${workshops.map((b,i)=>btn('craft:'+i,txt(b)+' → '+b[4]+' '+txt(units[b[3]]),b[2].map(([g,n])=>txt(names[g])+' '+(w.stock[g]||0)+'/'+n).join(' · '),policy.blocked||b[2].some(([g,n])=>(w.stock[g]||0)<n))).join('')}</div>`;
 }
 function works(w){
  const policy=districtPolicy(s,district);
  return `${selectRegion()}${policyText()}<p>${T('Materials on hand replace imports at 6 gold per batch. One project per district.','每批自备原料可省 6 金进口费。每区限一项工程。')}</p>
   <div class="lv-grid">${projects.map((p,i)=>{
    if(han&&i===3||!han&&i>=4)return '';
    const a=w.works.find(x=>x.i===i),price=p[2]+((w.stock[p[4]]||0)>=p[5]?0:p[5]*6);
    const reward=' +'+p[7]+' '+txt(units[p[6]])+T('/mo','/月');
    return a?btn('site:'+a.id,txt(p)+' · '+region(a.id),a.halted?T('Suspended','停摆'):a.left?('◆'.repeat(p[3]-a.left)+'◇'.repeat(a.left)+' '+a.left+T(' mo',' 月')):reward):btn('build:'+i,txt(p)+' · '+price+' ¤',p[3]+T(' mo · ',' 月 · ')+txt(names[p[4]])+' × '+p[5]+' →'+reward,policy.blocked||!policy.build||w.works.some(x=>x.id===district)||f.treasury<price)
   }).join('')}</div>
   <h3>${T('Appoint a supervisor · 8 gold','任命工程监工 · 8 金')}</h3><p>${T('Extra progress every other month · nobles +7, repeat appointments cost support','每隔一个月加快 1 期 · 贵族 +7，同族连任损失更多民心')}</p>
   ${Object.entries(s.world.characters).filter(([id,c])=>c.alive&&c.faction===s.player&&!c.missing&&CHARACTER_CATALOG[id]).slice(0,6).map(([id,c])=>btn('patron:'+id,esc(txt(CHARACTER_CATALOG[id].name)),esc(txt(CHARACTER_CATALOG[id].role))+' · '+(w.patron===id?T('Serving','在任'):T('Citizens −','自由民 −')+Math.min(9,3+3*(w.houses[c.familyId||id]||0))),w.patron===id||f.treasury<8||w.appointed===turn(s))).join('')}`;
 }
 function council(w){
  return `<h3>${han?T('Imperial court','汉廷'):T('Republican blocs','共和派系')} · ${T('51% support needed','支持率需达 51%')}</h3><div class="lv-opinion">${groups.map((g,i)=>`<div>${txt(g)} ${w.factions[i]}<meter min="0" max="100" low="30" high="60" optimum="85" value="${w.factions[i]}"></meter></div>`).join('')}</div>
  <p>${T('Only one policy applies. Below 30 support, the group disrupts the state.','新法取代现行法。派系支持低于 30 会引发抵制。')}</p>
  ${laws.map((b,i)=>`<div class="lv-bill"><div><b>${txt(b)} · ${votes(s,i)}%</b> · +${b[5]} ${txt(units[b[4]])}/${T('mo','月')}<small>${b[3].map((v,k)=>v?txt(groups[k])+signed(v):'').filter(Boolean).join(' · ')}</small></div>
  ${btn('lobby:'+i,T('Lobby','游说')+' 4 ¤','',w.lobby!=null||f.treasury<4||w.law===i||w.session===turn(s))}
  ${btn('law:'+i,w.law===i?T('Active','现行'):T('Pass ','表决 ')+b[2]+' ¤','',w.law===i||votes(s,i)<51||f.treasury<b[2]||w.session===turn(s))}</div>`).join('')}
  ${btn('government',T('Government & succession','政府与继承'))}`;
 }
 function bulletin(w){
  const d=w.deal,b=w.issue;
  if(!s.living)return `<article><h3>${T('First year','第一年')}</h3><p>${T('Begin now to unlock envoys, civic risks and rewards for securing the front, trade and construction.','从本月开始计算守土、贸易和建设奖励，同时开启使团来访和治安事件。')}</p>${btn('begin',T('Begin year one','开始首年挑战'))}</article>${btn('chronicle',T('Full chronicle','完整战报'))}`;
  const envoy=d?s.knowledge?.[s.player]?.[d.actor]?.reportedLeaders?.[0]:null,offer=bargaining(s);
  const m=mandate(s)?.m;
  const plans=term?[
   [han?T('Silk merchants','丝路通商'):T('Port guilds','港口商会'),T('New sales ','新增贸易 ')+term.goal[0]+' ¤ → +24 ¤',T('Merchants +7 · farmers −3','商人 +7 · 农民 −3'),'mill'],
   [han?T('Frontier watch','镇守河西'):T('Veteran watch','老兵守土'),region(target)+T(' · 3 consecutive months free of siege → +1600 levies',' · 连守 3 月无围城 → 兵源 +1600'),T('Nobles +3 · military +7 · merchants −4','贵族 +3 · 军人 +7 · 商人 −4'),'site:'+target],
   [T('Bread dole','平粜济民'),T('4 months · grain ≥30, disorder ≤45 → stability +8','累计 4 月粮 ≥30、风险 ≤45 → 稳定 +8'),T('Nobles −5 · citizens & farmers +6 · military −2','贵族 −5 · 自由民与农民 +6 · 军人 −2'),'council']
  ]:[];
  return `${term?`<article><h3>${T('Mandate','半年新政')} · ${term.left} ${T('mo left','个月剩余')} · ★ ${w.honors||0}</h3>
  <p>${T('Pick one · 6 gold. Legitimacy +3 on success, −2 if missed.','任选一项拨款 6 金。达成合法性 +3，失约 −2。')}</p>
  <div class="lv-grid">${plans.map(([title,desc,cost,link],i)=>m?m.i===i?btn(link,title+' · '+(m.done?'✓':m.progress+'/'+term.goal[i]),desc):'':btn('pledge:'+i,title,desc+' · '+cost,f.treasury<6||term.left<[1,3,4][i])).join('')}</div></article>`:`<article><h3>${T('First year · milestones','首年挑战')} · ${w.achieved?.length||0}/3</h3><div class="lv-line">${[['front',T('Hold ','守住')+region(target)],['trade',T('Earn 36 gold','贸易收入 36 金')],['works',T('Finish construction','完成一项工程')]].map(([key,title])=>btn(key==='front'?'site:'+target:key==='trade'?'mill':'works',(w.achieved?.includes(key)?'✓ ':key==='front'&&elapsed>=3?'× ':'◇ ')+title,key==='trade'?Math.min(w.trade,36)+'/36':key==='front'?T('Month 3','第三个月核算'):T('By month 12','十二个月内'))).join('')}</div>
  <small>${T('Each milestone grants 8 gold and 2 legitimacy.','每项奖励 8 金和 2 合法性。')} · ${Math.min(12,turn(s)-w.start)}/12</small></article>`}
   ${d?`<article><h3>${country(d.actor)} ${esc(txt(CHARACTER_CATALOG[envoy]?.name))} · ${T('Trade envoy','使团来访')} · ${T('Trust','信任')} ${w.trust[d.actor]||0}</h3>
   <p>${T('Give','交出')} ${d.cost} ${txt(units[d.give])} → ${T('Receive','换取')} ${d.returned} ${txt(units[d.get])} · ${d.until===turn(s)?T('Final month','本月截止'):T('Until next month','下月截止')}</p>
   ${btn('deal',T('Accept +5','接受 +5'),'',f[d.give]<d.cost)}${btn('reject',T('Decline −3','拒绝 −3'))}
   ${!d.counter?btn('counter',T('Ask for +','加价 +')+offer.bonus+' '+txt(units[d.get]),offer.accept?T('Ready to concede','愿意让步'):T('Would leave · relations −2','将离席 · 关系 −2')):''}</article>`:''}
   ${b?`<article><h3>${b.pirates?T('Raiders offshore','海盗截船'):T('Smugglers at the gates','关隘走私')} · ${b.until-turn(s)} ${T('mo','月')}</h3>
   ${btn('police',T('Patrol −7 ¤','派兵 −7 ¤'),T('Disorder −21','治安风险 −21'),f.treasury<7)}
   ${btn('tolerate',T('Tolerate +6 ¤','默许 +6 ¤'),T('Disorder +13','治安风险 +13'))}</article>`:''}
   <h3>${T('Dispatches','各地要闻')} · ${T('Disorder','治安风险')} ${w.disorder}/100</h3>
   ${w.jobs.map(j=>`<p>${region(j.id)} → ${txt(names[j.g])} +${j.qty} · ${T('next month','下月')}</p>`).join('')}
   ${w.news.slice(0,10).map(a=>`<div class="lv-line"><small>${turn(s)-a.at?turn(s)-a.at+T(' mo ago',' 月前'):T('Now','本月')}</small><b>${esc(zh?a.zh:a.en)}</b>${a.region?btn('site:'+a.region,region(a.region)+' ›'):''}</div>`).join('')}
   ${!w.news.length?`<p>${T('Advance to meet the first envoy.','推进一个月，等候首批使团。')}</p>`:''}
   ${btn('chronicle',T('Full chronicle','完整战报'))}`;
 }
 function war(){
  return `${battle?`<h3>${region(battle.region)} · ${battle.attackerWins===(battle.attacker.owner===s.player)?T('Victory','胜利'):T('Defeat','失利')}</h3>
   <div class="lv-replay"></div>`:T('No battles yet.','本局尚未交战。')}
   <div class="lv-grid">${s.armies.filter(a=>a.owner===s.player&&a.men>0).map(a=>btn('army:'+a.id,esc(txt(a.name))+' · '+a.men,a.move?'→ '+region(a.move.to)+' · '+a.move.remaining+T(' mo',' 个月'):region(a.region)+' · '+T('Morale ','士气 ')+Math.round(a.morale))).join('')}</div>`;
 }
 function road(w){
  const east=hanWorld(s)&&romanView(s),q=caravanQuote(s);
  return `<h3>${T('The Silk Road','丝绸之路')}</h3>
  <article><b>${han?'河西 · Hexi':'Mare Internum'} → ${T('Parthia','安息')} · ${txt(names[q.commodity])} ${w.stock[q.commodity]||0}/3</b>
   <p>${T('6 months · 24 gold on delivery + ','6 个月 · 送达收 24 金和一批 ')}${txt(names[han?40:21])}${T('. War or occupation delays the convoy. Three delays return the goods.','。交战、失地或货款不足会延误，三次受阻退货。')}</p>
   ${w.caravan?T('Months left ','剩余月数 ')+w.caravan.left:btn('caravan',T('Send caravan −8 gold','派遣商队 −8 金'),'',!q.ready,'lv-primary')}
   ${btn('field',T('Gather','去采集'))}</article>
  ${east?`<p>${T('Merchant reports travel with a delay. Import cargoes through the eastern panel.','商报需要时间送达。可在东方界面购买实际到港的货物。')}</p>
  <div class="lv-line">${T('Available','到港')} ${east.availableImports.length} · ${T('En route','在途')} ${east.pendingImports.length} · ${T('Imported','已交付')} ${east.imports.length}</div>
  ${api.atlas?'':btn('east',T('East & embassies','东方与使节 →'),'','', 'lv-primary')}`:T('Independent Silk Road campaign uses its own save.','独立丝路战役使用单独存档。')}
  <a href="${api.atlas?'../':'./'}han/" target="_blank" rel="noopener">${T('Open the independent campaign ↗','打开独立丝路战役 ↗')}</a>`;
 }
 function voyage(w){
  const c=w.convoy,a=w.arrival;
  const rewards=(c)=>{
   const value=cargo(c);
   return [T('Grain +','粮食 +')+value*2+T(' · local morale +',' · 当地驻军士气 +')+value,
     T('Treasury +','国库 +')+value,T('Stability +','稳定 +')+value+T(' · levies +',' · 兵源 +')+value*100][c.type];
  };
  const scenery=vista(s,c||a,'trailScene');
  const risk=`<div class="trail-purse"><b>${T('Full loads','满载连胜')} ${w.streak||0}/3</b>
  ${[3,9,18].map((v,i)=>`<span class="${i<(w.streak||0)?'earned':''}">${v} ¤</span>`).join('')}
  ${!c&&purse(w)?btn('collectBonus',T('Take ','收下 ')+purse(w)+' ¤'):''}</div>
  <small>${T('Take the bonus between runs or risk it for 18 gold. Damage, recall or route loss resets the streak.','可提前收取并清零，三连满载自动领 18 金。货损、召回或断路撤回会失去累计奖金。')}</small>`;
  const seals=`${risk}<div class="trail-seals">${contracts.map((job,i)=>`<span class="${(w.seals||0)&(1<<i)?'earned':''}">${(w.seals||0)&(1<<i)?'★':'☆'} ${txt(job)}</span>`).join('')}</div>
  <small>${w.seals===7?T('Veteran drivers · cargo damage −12','老练车夫 · 货损减免 12 点'):T('Complete all three to reduce future cargo damage by 12.','集齐三枚勋章，今后每次货损减免 12 点。')}</small>`;
  if(!c){
   const lines=destinations(s);
   return `${scenery}
   ${a?`<article><b>${region(a.to)} · ${a.status==='delivered'?rewards(a)+(a.health===100?T(' · legitimacy +1',' · 合法性 +1'):''):a.status==='blocked'?T('Route lost','道路中断'):T('Recalled','已召回')}</b>
   <small>${T('Last run · workers returned ','上次护送 · 人员归队 ')}${a.crew}${a.jackpot?T(' · bonus +18 gold',' · 奖金 +18 金'):a.lost?T(' · bonus lost ',' · 损失奖金 ')+a.lost:''}</small></article>`:''}
   <h3>${T('Select a route','选一条路')} · ${T('2 months with a prompt reply','及时答复，两个月抵达')}</h3>
   <div class="trail-lines">${lines.map((line,i)=>btn('path:'+i,region(line.from)+' → '+region(line.to),line.open?'':T('Lost or besieged','失守或被围'),!line.open,i===path?'current':'')).join('')}</div>
   <div class="trail-lines">${contracts.map((job,i)=>{
    const q=convoyQuote(s,i,path);
    return btn('escort:'+i,txt(job),`−${q.gold} ¤ · −${q.food} ${T('grain','粮')} · ${q.crew} ${T('crew','人')}<br>↳ ${rewards({type:i,path,health:100})}`,!q.ok,'trail-hire');
   }).join('')}</div>
   <small>${T('Full delivery grants +1 legitimacy. Crew returns after the trip.','满载抵达额外获得 1 合法性，结束后归还人手。')}</small>${seals}`;
  }
  const blocked=!destinations(s)[c.path].open,choice=c.stage===1&&!blocked;
  const encounter=choice?incidents[c.event]:null,t=choice?toll(c):null;
  const loss=choice?roadLoss(s,c):0;
  return `${scenery}<h3>${txt(contracts[c.type])} · ${region(c.from)} → ${region(c.to)}</h3>
   <div class="trail-dots">${[T('Depart','出发'),T('Encounter','途中'),T('Final leg','最后一程')].map((v,i)=>`<span class="${i<=c.stage?'lit':''}">${v}</span>`).join('')}</div>
   <p>${T('Cargo','载荷')} ${c.health}% · ${T('Expected','预计')} ${rewards(c)}</p>
   ${blocked?`<article>${T('Restore control and lift sieges at both ends. Two blocked settlements end this run.','恢复两端控制并解除围困，连续两次月结受阻会撤回。')} ${c.delay}/2</article>`:
    choice?`<article><h3>${txt(encounter)}</h3><div class="lv-grid">
    ${btn('detour',encounter[zh?3:2],txt(units[t.key])+' −'+t.cost+(c.event===2?T(' · legitimacy +2 · farmers +6',' · 合法性 +2 · 农民 +6'):T(' · cargo intact',' · 保全货物')),f[t.key]<t.cost,'lv-primary')}
    ${btn('pushOn',encounter[zh?5:4],c.event===2?T('Farmers −5','农民 −5'):T('Damage ','货损 ')+loss+'% → '+rewards({...c,health:c.health-loss}))}</div>
    <small>${t.damage?T('2,000 idle troops at the destination cut damage by 8. ','终点驻守 2,000 名待命士兵可减免 8 点货损。'):''}${c.waited?T('No answer this month means taking the free option.','本月不答复将自动采用免费方案。'):T('No answer delays departure by one month.','不答复会耽搁一个月。')}</small></article>`:
    `<p>${c.stage===0?T('Advance a month to meet the convoy en route.','推进一月，听取途中来报。'):T('Due next month if the route stays open.','若道路畅通，下月抵达。')}</p>`}
   ${btn('recall',T('Recall crew','召回人手'),T('Costs are lost','启程费用不退'))}${seals}`;
 }
 function paint(){
  const w=affairs(s),body={envoys,voyage,open:opening,field,mill,works,council,bulletin,war,road};
  dialog.innerHTML=`<header><div><small>SPQR · ${T('LIVING WORLD','生息万国')}</small><b>${Math.round(f.treasury)} ¤　${T('Grain','粮')} ${Math.round(f.food)}　${T('Pool','兵源')} ${f.manpower}</b></div>${btn('close','✕')}</header>
  <nav>${debut&&!w.opening?btn('open',T('Opening','开局')):''}${Object.keys(labels).map(tab).join('')}</nav>
  <section>${tradeTutor(w)}${page==="bulletin"?changes:""}${body[page](w)}</section>
  <footer><span role="status">${feedback||T('Orders are saved with your campaign.','指令随战役存档。')}</span>${btn('next',T('Next month','推进一月')+' →','','','lv-primary')}</footer>`;
  if(training){
   const focus=tradeStep(w)==='stock'?'sell:'+w.lesson.g:tradeStep(w)==='crew'?'next':page==='field'?'work':null;
   if(focus&&['field','mill'].includes(page))dialog.querySelector('[data-lv="'+focus+'"]')?.classList.add('apprentice-focus');
  }
  if(page==='war'&&battle){
   if(s.experience?.guide?.running&&!s.experience.guide.completed?.chronicle)recordExperience(s,'chronicle');
   replay(dialog.querySelector('.lv-replay'),battle,s.player,zh);
  }
 }
 function open(p){
  api.pause();page=p;
  if(!dialog){
   dialog=document.createElement('dialog');dialog.className='lv-dialog';dialog.setAttribute('aria-label',T('Living World','生息万国'));
   document.body.append(dialog);
   dialog.oncancel=e=>{e.preventDefault();exit()};
   dialog.onclick=handle;
   dialog.onkeydown=e=>{e.stopPropagation();if(e.target.matches('g[data-lv]')&&['Enter',' '].includes(e.key)){e.preventDefault();handle(e)}};
   dialog.onchange=e=>{if(e.target.matches('[data-district]')){district=e.target.value;good=plots(district)[0].good;paint()}};
   paint();dialog.showModal();
  }else {paint();dialog.scrollTop=0}
 }
 function exit(fn=api.render){if(dialog){dialog.close();dialog.remove();dialog=null}fn()}
 function handle(e){
  const el=e.target.closest('[data-lv]');if(!el||el.disabled)return;
  const [action,...rest]=el.dataset.lv.split(':'),v=rest.join(':'),i=Number(v);
  feedback='';
  if(action==='respond'){
   const ok=answerCourt(s,Number(rest[0]),rest[1]);
   feedback=ok?T('Decision recorded','已处理'):T('No longer available. Check funds and current circumstances.','当前无法执行，请检查国库和局势。');
   paint();return;
  }
  if(action==='path'){path=i;return paint()}
  if(action==='begin'){join(s);return paint()}
  if(action==='fold'){folded.add(s);return api.render()}
  if(action==='close')return exit();
  if(action==='open')return open(tradeOpen?'mill':debut&&!affairs(s).opening?'open':latestBattle?'war':'bulletin');
  if(Object.hasOwn(labels,action)){
   // A foreign map preview cannot expose the other side's warehouse.
   if(['mill','works'].includes(action)&&!own.some(r=>r.id===district)){
    district=own[0].id;good=plots(district)[0].good;
   }
   return open(action);
  }
  if(action==='accord'){
   const r=own.find(a=>a.id===district),t=r?.localEntities?.find(a=>a.id===v);
   const result=proposeMunicipalAccord(s,r,t);
   feedback=result.ok?T('Sent to the council. 12 gold and 4 food reserved.','已提交议事会，预留 12 金和 4 粮。'):T('Terms unavailable','当前无法商谈');
   return paint();
  }
  if(action==='relief'){
   const r=own.find(a=>a.id===district),t=r?.localEntities?.find(a=>a.id===v);
   const result=offerRelief(s,r,t);
   feedback=result.ok?T('Grain reserved. Expect the council reply in two months.','已预留粮食，预计两个月后收到议事会答复。'):T('Terms unavailable','当前无法商谈');
   return paint();
  }
  if(action==='next'){join(s);return exit(api.next)}
  if(action==='march'){if(!march)return;return exit(()=>api.march(primary,to))}
  if(action==='estate')return exit(()=>document.querySelector('#estate-open')?.click());
  if(action==='peace'){
   const result=api.peace(rival);
   if(result.ok)join(s).opening='peace';
   return exit(()=>api.flash(result.ok?T('Envoy sent. War continues pending a reply.','议和信已发出，答复前战事继续。'):T('Check treasury and pending requests.','请检查国库和在途信件。')));
  }
  if(action==='army')return exit(()=>api.army(v));
  if(action==='site'||action==='focus')return exit(()=>api.go(v||district));
  if(['government','east','chronicle'].includes(action))return exit(()=>api.go(action));
  if(action==='loc'){district=v;good=plots(v)[0].good}
  else if(action==='wage')wage=i;
  else if(action==='plot')good=i;
  else{
   const ok=order(s,action,{id:district,i,g:action==='escort'?path:['sell','collect','deposit'].includes(action)?i:good,wage,actor:v});
   const top=s.living?.news?.[0];
   feedback=!ok?T('Blocked. Check control, costs and available workers.','无法执行，请检查控制权、库存和人手。'):action==='lobby'?T('Lobbying cost 4 gold.','已游说，花费 4 金。'):top?esc(zh?top.zh:top.en):'✓';
   if(ok&&['supply','rally'].includes(action))return exit(()=>api.flash(feedback));
  }
  paint();
 }
 if(api.atlas){
  const button=document.createElement('button');
  button.type='button';button.id='atlas-production';
  button.textContent=T('District economy · ','地方经营 · ')+plots(district).slice(0,3).map(p=>txt(names[p.good])).join(' · ');
  button.onclick=()=>open('field');
  api.atlas.append(button);
  return;
 }
 const picker=document.querySelector('.theater-picker');
 const selected=plots(api.selectedRegion);
 if(picker&&selected.length){
  const shortcut=document.createElement('button');
  shortcut.className='lv-produce';
  shortcut.textContent=selected.slice(0,3).map(p=>txt(names[p.good])).join(' · ')+T('   View all 8 ›','   查看 8 处产地 ›');
  shortcut.onclick=()=>{district=api.selectedRegion;good=selected[0].good;open('field')};
  picker.insertAdjacentElement('afterend',shortcut);
 }
 card.onclick=handle;
}
