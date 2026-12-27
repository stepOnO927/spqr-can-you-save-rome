import {planControlled} from './battle-plans.js?v=world-main-merge-1';
import {jointReservedArmies} from './joint-operations.js?v=world-main-merge-1';
import {civilWork,furlough,discharge,civilRelief,fieldTerms,offerTerms,answerTerms,regroupTarget,civil,ledger,convention,quorum,balance,accounts,consign,settlement,campaignReview,rebuild,fieldAction,phase,zone} from './front.js';
import {dispatches,describe,decide} from './civic-events.js';
import {administrationQuote,startAdministration,forecastEconomy,setTax,levyForecast,recruit,issueMilitaryOrder,issueRouteOrder} from './engine.js?v=world-main-merge-1';

let showSupply=false;
export function mountFront(s,z,{point,adjacent,pause,render,esc,selected,reports,legacy,known}){
 const say=(zh,en)=>z?zh:en,id=s.player,w=s.front;
 let troops=s.armies.filter(a=>a.owner===id&&a.men>0);
 const places=s.regions.filter(r=>r.owner===id);
 const place=k=>s.regions.find(r=>r.id===k);
 const name=k=>esc(place(k)?.name?.[z?1:0]||'—');
 const stages=z?['内战爆发','意大利争夺','战争扩大','全面战争','权力危机','最终决战','战后重建']:['Mobilization','Italy','Overseas','Total war','Crisis','Last stand','Reconstruction'];
 const at=k=>point(k).join(',');
 const host=document.querySelector(legacy?'.inspector':'.map-tools');
 if(!host)return;
 const button=document.createElement('button');button.id='field-service';
 const chamber=w?.chamber;
 const race=convention(s,id);
 const until=chamber?.candidate?Math.max(0,6-(s.year*12+s.month-chamber.debate)):null;
 button.textContent=(race.active&&chamber?(until!=null?say('表决 ','Vote ')+until+' · ':race.votes+'∶'+race.opposition+' '):'')+(w?.politics?.[id]?.open?'◆ ':'')+(legacy?say('战线回放','Replay'):say('军务','Field'));
 host[legacy?'prepend':'append'](button);
 const svg=document.querySelector('#map-svg');
 if(showSupply&&svg&&!legacy){
  const path=(a,b,color)=>'<path d="M'+at(a)+' L'+at(b)+'" stroke="'+color+'" stroke-width="3" stroke-dasharray="6 4"><animate attributeName="stroke-dashoffset" from="20" to="0" dur="2s" repeatCount="indefinite"/></path>';
  let ink='';
  for(const r of places){
   const v=zone(s,r);
   if(v)ink+='<circle cx="'+point(r.id)[0]+'" cy="'+point(r.id)[1]+'" r="'+Math.min(39,9+v/350)+'" fill="#4ab997" fill-opacity=".19" stroke="#99efcb"/>';
   for(const e of adjacent(r.id))if(reports.some(q=>q.region===e.to&&12*(s.year-q.year)+s.month-q.month<=3))ink+=path(r.id,e.to,'#ff836b');
  }
  for(const a of troops){
   const route=w?.routes[a.id];
   if(route&&!route.length)ink+='<text transform="translate('+at(a.region)+')" fill="#ff836b" font-size="34">×</text>';
   route?.slice(1).forEach((k,i)=>{if(place(k)&&place(route[i]))ink+=path(route[i],k,'#86ffd0')});
  }
  svg.insertAdjacentHTML('beforeend','<g pointer-events="none" aria-hidden="true">'+ink+'</g>');
 }
 button.onclick=()=>{
  pause();
  const box=document.createElement('dialog');box.className='campaign-dialog front-service';
  box.style.cssText='width:min(590px,94vw);max-height:85dvh;overflow:auto;background:#162427;color:#f8ecd1;border:1px solid #ba9555;padding:20px;border-radius:12px;line-height:1.7';
  document.body.append(box);
  box.onclose=()=>{box.remove();render()};
  let unit=selected;
  const legends={
   cross:['渡过卢比孔河','Across the Rubicon','≋'],take:['占领罗马','Rome taken','⚑'],fall:['罗马失守','Rome lost','↓'],recover:['收复罗马','Rome recovered','↑'],
   battle:['首次万人会战','First 10,000-man battle','⚔'],rival:['敌方主力战败','Opposing field command beaten','✦'],rout:['军团溃散','Formation lost','×'],
   civil:['内部分裂','Internal conflict','◇'],empire:['帝制改革','Imperial reform','♛'],senatus:['权归元老院','Senatorial settlement','SPQR'],
   dictator:['任命独裁官','Dictatorship','✧'],end:['战局落定','Campaign outcome','◆']
  };
  function draw(note=''){
   const expanded=box.querySelector('[data-levies]')?.open;
   const w=s.front;
   troops=s.armies.filter(a=>a.owner===id&&a.men>0);
   const release=discharge(s,id);
   const town=civilRelief(s,id);
   const terms=fieldTerms(s,id),talk=w?.parley;
   const budget=accounts(s,id,places),vote=convention(s,id),column=regroupTarget(s,id);
   const a=troops.find(t=>t.id===unit)||troops[0],f=s.factions[id],k=a?.id;
   const route=w?.routes[k],time=12*s.year+s.month,open=w?.politics?.[id]?.open;
   const row=open&&dispatches[open.index],history=w?.history||[];
   const prisoners=w?.captives||[],own=prisoners.find(p=>p.owner===id);
   const total=list=>list.reduce((n,p)=>n+p.count,0);
   const cmd=(v,t)=>'<button style="margin:3px;padding:6px 9px;white-space:normal" data-cmd="'+v+'">'+t+'</button>';
   const review=campaignReview(s);
   const forecastState=structuredClone(s);
   if(civil(forecastState,'caesar','senate')&&s.world?.imperium?.enabled!==false)ledger(forecastState);
   const income=forecastEconomy(forecastState,id);
   const blocked=unit=>jointReservedArmies(s,id).has(unit)||planControlled(s,unit);
   const work=civilWork(s,id,income),leave=furlough(s,id,income,blocked);
   const signs=x=>x>0?'+'+x:String(x);
   const projects=places.filter(r=>r.administrativeStatus==='occupied').sort((a,b)=>Number(b.id==='roma')-Number(a.id==='roma'));
   box.innerHTML=`
    <button style="float:right" data-close>× ${say('关闭','Close')}</button>
    <b style="color:#edc581">SPQR · ${stages[phase(s)]}</b>
    <p data-cash="${f.treasury}" data-granary="${f.food}">${say('国库','Treasury')} ${f.treasury} · ${say('粮食','Food')} ${f.food} · ${say('兵源','Reserves')} ${f.manpower}</p>
    <div data-net="${income.treasury}" data-food-net="${income.food}">${say('月度预计 · 金 ','Monthly forecast · gold ')}${signs(income.treasury)}${say(' 粮 ',' food ')}${signs(income.food)} · ${f.tax==='high'?cmd('standardTax',say('恢复标准税率','Restore normal tax')):cmd('warTax',say('高税 · 每月忠诚−2','High tax · −2 loyalty/mo'))}</div>
    ${projects.map(r=>{
     const q=administrationQuote(s,r.id,id);
     if(q.ok)return cmd('govern-'+r.id,say('接管 ','Administer ')+name(r.id)+' · '+q.treasury+say('金 ',' gold ')+q.food+say('粮 ',' food ')+q.months+say('个月',' mo'));
     if(r.administrationProject)return '<small>'+name(r.id)+say(' · 接管剩余 ',' · administration ')+r.administrationProject.remaining+say(' 月',' mo')+'</small>';
     return '';
    }).join(' ')}
    ${projects.length?'<p>'+say('占领地暂不轮值。接管需留守一支千人部队、忠诚达35。','Occupation suspends local rotation. Keep 1,000 troops and 35 loyalty to administer.')+'</p>':''}
    ${places.filter(r=>w?.pressure?.[r.id]).map(r=>'<p style="color:#ffc17d">'+name(r.id)+' · '+say('倒戈风险，动摇月数 ','Defection risk, months under pressure ')+w.pressure[r.id]+say('。持续4个月且忠诚低于55时可能开城。援军在途可暂缓开城，驻军可解除。','. At 4 months and loyalty below 55 the gates can open. Relief en route postpones surrender. Garrison to clear.')+'</p>').join('')}
    ${work?cmd('civil-work',say('转民役 · 兵源 −','Civil work · recruits −')+work.manpower+say('，粮 +',' · food +')+work.food+say('，金 +',' · gold +')+work.treasury):''}
    ${leave?cmd('furlough',say('战时轮休 · ','Furlough · ')+esc(leave.army.name[z?1:0])+' −'+leave.count+say(' 人转预备役',' to reserves')):''}
    ${release?cmd('discharge',say('和平复员 · ','Demobilize · ')+esc(release.army.name[z?1:0])+' −'+release.count+say(' 人归预备役 · 保留至少1200人，每季一次',' to reserves · keep 1,200 minimum, once per quarter')):''}
    ${town?cmd('recoverTown',name(town)+say(' · 安置归户 −10金 −8粮 · 忠诚+6 稳定+5 合法性+3 · 半年一次',' · Resettle families −10 gold −8 grain · +6 loyalty +5 stability +3 legitimacy · twice yearly')):''}
    ${chamber?.ratified?'<strong>'+say('大会授予统帅权 · ','Assembly mandate · ')+(chamber.ratified==='caesar'?say('凯撒','Caesar'):say('元老院','Senate'))+'</strong>':''}
    ${vote.active?`<section style="border-left:3px solid #d9a745;padding:5px 12px;margin:8px 0;background:#111e20">
      <b>${say('统帅权大会','Supreme command')} · ${say('我方','Us')} ${vote.votes}/${quorum} · ${say('敌方','Rival')} ${vote.opposition}/${quorum}</b>
      <div><progress value="${vote.votes}" max="${quorum}" style="width:45%;accent-color:#ddb565"></progress> <progress value="${vote.opposition}" max="${quorum}" style="width:45%;accent-color:#c65d4f"></progress></div>
      <div>${vote.capital?'✓':'○'} ${say('掌控罗马','Hold Rome')} · ${vote.italian}/2 ${say('意大利地区','Italian districts')} · ${vote.army?'✓':'○'} ${say('主力驻防','Field command')}</div>
      <div style="padding:6px 0;color:#ffda94">${say('前线议降 · 近18个月双方各≥1500人的交战','Field terms · last 18 months, 1,500+ per side')}<br>
      ${say('净胜 ','Net wins ')}${terms.margin}/3 · ${say('胜仗敌损 ','Enemy losses in wins ')}${terms.loss}/5500 · ${say('意大利 ','Italy ')}${vote.italian}/3
      ${talk?say(' · 距议降 ',' · Talks end in ')+Math.max(0,talk.due-time)+say('月，失去罗马、驻军或战绩即中断。',' mo. Losing Rome, its field command or the required record interrupts talks.')+
       (talk.id!==id&&talk.answer===undefined?cmd('rejectTerms',say('继续抵抗','Fight on'))+cmd('acceptTerms',say('接受战败并停战','Accept defeat and cease fire')):''):
       terms.ready?cmd('fieldTerms',say('提出议降 · 6金6粮 · 对方可拒绝','Offer terms · 6 gold 6 food · may be refused')):
       say(' · 须驻守罗马及意大利，备12金12粮，间隔12个月，须新增敌损或扩大控制，终审表决期间不可提。',' · Hold Rome and an Italian command. Reserve 12 gold and food. Retry after 12 months with greater losses inflicted or more Italian districts, before the final vote.')}</div>
      ${column?cmd('regroup',say('重整 ','Rebuild ')+esc(column.name[z?1:0])+' · '+name(column.region)+' · '+column.men+' → '+(column.men+600)+say(' · 8金 4粮 600兵源 · 组织−10，稀释经验',' · 8 gold 4 food 600 reserves · −10 organization, diluted experience')):''}
      ${until!=null?'<b style="color:#ffcd77">'+say('距表决还剩 ','Vote in ')+until+say(' 个月，围攻罗马可中断。',' mo. Besiege Rome to interrupt.')+'</b>':''}
      ${vote.open?cmd('petition',say('争取一席 · ','Sponsor one seat · ')+({cash:say('3金','3 gold'),grain:say('4粮','4 food'),service:say('300兵源','300 reserves')})[vote.cost]):''}
      <small>${say('每季一席，须驻有至少1800人且士气达40的军团。集齐14席后维持条件6个月可赢得统帅权，双方停战保留属地。中断表决损失两席。','Each quarter station a legion of 1,800+ with 40 morale in Italy. Maintain 14 seats for six months to win command and conclude a truce. Interruption costs two seats.')}</small>
    </section>`:''}
    ${budget.external?'<p>'+say('对外战线信使与运输 · 每月金 −','External couriers and supply · monthly gold −')+(2*budget.external)+say(' 粮 −',' food −')+budget.external+'</p>':''}
    ${budget.watch?.men?'<p>'+say('驻乡轮值 ','Local rotation ')+budget.watch.men+say(' · 轮休屯田 ',' · rotation detail ')+budget.watch.detail+say(' 人 · 每月节省金 ',' · monthly gold saved ')+budget.watch.pay+say('、粮 ',' and food ')+budget.watch.food+say(' · 新增兵源减少 ',' · fewer replacements ')+budget.watch.labour+'</p>':''}
    ${budget.held||budget.issued||places.some(r=>r.fieldStock)?`<details><summary>${say('地方粮仓 · 留存','Stores · retaining')} ${budget.held||0} · ${say('调出','issuing')} ${budget.issued||0}</summary>
     ${say('海外未设仓库的产区每月留粮至多2，最多36。驻军每月可取4，前进仓库可外运2。围城中暂停调出。','Overseas districts retain up to 2 per month (limit 36). Station troops to draw 4 or build a depot to ship 2. Siege stops release.')}<br>
     ${places.filter(r=>r.fieldStock).map(r=>name(r.id)+' '+r.fieldStock).join(' · ')}</details>`:''}
    ${accounts(s,id,places).shipping?say('跨海行政及运输费 · 每月金 ','Overseas administration and freight · gold per month ')+accounts(s,id,places).shipping+'<br>':''}
    ${id==='caesar'?cmd('amnestyPolicy',(w?.noAmnesty?'○ ':'✓ ')+say('意大利宽赦 · 占领时粮−4 合法性−2 忠诚+'+balance.clemency,'Italian clemency · −4 food −2 legitimacy +'+balance.clemency+' loyalty on capture')):''}
    ${cmd('payPolicy',w?.inKind?.[id]?say('恢复现金军饷','Cash payroll'):say('允许折粮付饷 · 保留40粮','Allow pay in grain · reserve 40 food'))}
    ${accounts(s,id,places).inKind?'<p>'+say('军饷以粮折付，每节省1金消耗3粮。预计下月节省 ','Pay in grain at 3 food per gold. Forecast savings ')+accounts(s,id,places).inKind+'</p>':''}
    ${f.treasury<0?'<p>'+say('欠饷月数 ','Arrears in months ')+(w?.wages?.[id]?.months||0)+say(' · 累计逃兵 ',' · Total deserters ')+(w?.wages?.[id]?.left||0)+say('，第四个月起稳定低于40且士气低于50将出现逃兵。',' · Desertion from month 4 when stability <40 and morale <50.')+'</p>':''}
    ${w?.bonds?.[id]?say('战债尚欠 ','War debt ')+w.bonds[id].due+say(' · 每月偿还3，违约稳定−1',' · 3 per month, arrears −1 stability'):cmd('bonds',say('发行战债 +30 · 偿还36 合法性−3','Issue bonds +30 · repay 36, −3 legitimacy'))}
    <details data-levies ${expanded?'open data-ready':''}><summary>${say('征召与战区情报','Levies and reports')}</summary>
    <p>${say('征召三千人 · 金24 粮6 兵器1 忠诚−3','Raise 3000 · 24 gold 6 food 1 weapons −3 loyalty')}</p>
    <p>${say('忠诚达40且未被占领或围困的本乡可供3000人轮值。出征恢复全额开支。若预计缺粮，未受围的驻军每月可紧急购买一批本地现粮，保留至少8金。家乡失陷后在忠诚达55的未占领友城休整两月可改籍。','Before starvation, an unbesieged station buys one local grain lot if 8 gold will remain. Displaced levies register after two months at a friendly, unoccupied station with 55 loyalty. Up to 3,000 recruits can serve locally in their unoccupied home district at 40 loyalty. March or siege restores full upkeep.')}</p>
    <p>${say('下月预计余额 · 按原地驻防，不含战损与事件','Next month · if stationed here, before battles and events')}</p>
    ${expanded?places.map(r=>{
      const q=levyForecast(s,r.id),short={gold:say('缺金','Need gold'),food:say('缺粮','Need food'),manpower:say('缺兵源','Need reserves'),weapons:say('缺兵器','Need weapons')};
      const risk=q.gold<0||q.food<0;
      const detail=q.reason?short[q.reason]||'—':(risk?'⚠ ':'')+say('金 ','Gold ')+q.gold+say(' 粮 ',' Food ')+q.food;
      const shared=troops.some(t=>t.musterRegion===r.id&&t.region===r.id&&!t.move&&t.men>0);
      return '<button style="margin:3px;padding:6px 9px;white-space:normal" '+(shared?'data-shared ':'')+'data-cmd="levy-'+esc(r.id)+'" '+(q.reason?'disabled':'data-after-gold="'+q.gold+'" data-after-food="'+q.food+'"')+'>'+name(r.id)+(shared?say(' · 共用轮值',' · shared watch'):'')+'<br>'+detail+'</button>';
    }).join(''):''}
    <p>${say('敌方控制报告，可能已过时','Reported enemy control, possibly outdated')}</p>
    ${s.regions.filter(r=>known(r.id)===(id==='caesar'?'senate':'caesar')&&r.owner!==id).map(r=>'<span data-reported="'+esc(r.id)+'">'+name(r.id)+'</span>').join(' · ')}</details>
    <div role="status" style="color:#ffd58e">${note}</div>
    ${row?`<fieldset><legend>${row[z?0:1]} · ${name(open.region)} · ${open.expiry-time} ${say('月内','mo left')}</legend>
     ${cmd('yes',say('支付 ','Spend ')+describe(row[3],z)+' → '+describe(row[4],z))}
     ${cmd('no',say('放弃','Decline')+' → '+describe(row[5],z))} ${say('两个月后结算','Settles in two months')}</fieldset>`:''}
    ${a?`<select aria-label="${say('部队','Unit')}" style="max-width:100%">${troops.map(t=>`<option value="${esc(t.id)}" ${t===a?'selected':''}>${esc(t.name[z?1:0])} · ${name(t.region)} · ${t.men}</option>`).join('')}</select>
     <p>${say('组织','Organization')} <meter max="100" value="${a.organization??85}"></meter> ${a.organization??85} · ${say('疲劳','Fatigue')} ${a.fatigue||0} · ${say('经验','XP')} ${a.experience}</p>
     <div>${say('粮道','Supply')} · ${route?route.map(name).join(' → ')||say('已切断','Cut off'):say('待月报','Awaiting report')} · ${say('携粮','Carried')} ${a.provisions||0}</div>
     ${cmd('map',showSupply?say('关闭补给图','Hide routes'):say('补给图','Supply map'))} ${say('绿圈为控制区，红线为近期目击敌军，× 为断供','Green zones of control · red sightings · × cut off')}
     <div>${a.move?cmd('cancel',say('取消后续行军','Cancel remaining legs'))+cmd(a.move.paused?'resume':'halt',a.move.paused?say('继续','Resume'):say('暂停','Halt')):cmd('guard',say('驻防','Guard'))+cmd('defend',say('列阵防御','Defend in line'))}
     ${id==='caesar'&&!a.move?'<small>'+say('老兵列阵 · 须有补给、友军掩护，组织≥65、疲劳＜35。老兵防御系数最高 ','Veteran line · supply, supporting unit, organization ≥65, fatigue below 35. Veteran defense up to ×')+balance.entrench+'</small>':''}
     ${adjacent(a.move?.to||a.region).filter(e=>place(e.to)?.owner===id).map(e=>cmd('to-'+e.to,(a.move?say('改道','Reroute'):say('撤往','Withdraw'))+' '+name(e.to))).join('')}</div>
     <p>${say('在己方战区停驻后可补充与训练','Rest on home soil to replenish and train')}</p>
     ${cmd('sell',say('出售余粮 · 每批4粮，按市价八成结算','Sell up to 3 lots of 4 food at 80% market price'))}
     ${cmd('grain',say('当地采购 +4 粮 · 金','Buy 4 food · gold ')+(s.markets?.regions?.[a.region]?.goods?.grain?.price??'—'))}
     ${cmd('levyGrain',say('以粮募兵600 · 粮16 稳定−2 每季一次','Grain levy 600 · 16 food −2 stability quarterly'))}
     ${cmd('draft',say('补员 600 · 金8 粮4','600 recruits · 8 gold 4 food'))}
     ${cmd('train',say('军官训练 3 月 · 金12','School 3 mo · 12 gold'))}
     ${cmd('depot',say('前进仓库 · 金14 粮6','Depot · 14 gold 6 food'))}
     ${cmd('aid',say('救治提前一月 · 金4 粮2','Expedite care · 4 gold 2 food'))}
     <div>${(w?.care||[]).filter(p=>p.owner===id&&p.id===k).map(p=>p.count+' · '+Math.max(0,p.due-time)+say(' 月后可归队',' mo until eligible')).join(' / ')}</div>`:''}
    ${Object.entries(w?.tradition||{}).filter(([old,r])=>r.owner===id&&!r.rebuilt&&!s.armies.some(t=>t.id===old)).map(([old,r])=>cmd('rebuild-'+esc(old),say('重建 ','Restore ')+esc(r.name[+z])+say(' · 金24 粮6 兵源3000 兵器1',' · 24 gold 6 food 3000 reserves 1 arms'))).join('')}
    <hr>${say('已归队或转预备役','Recovered')} ${w?.restored?.[id]||0} · ${say('被俘','Held abroad')} ${total(prisoners.filter(p=>p.owner===id))} · ${say('扣押','Held here')} ${total(prisoners.filter(p=>p.captor===id))}
    <div>${cmd('exchange',say('等额换俘','Swap'))} ${own?cmd('ransom',say('赎回','Ransom')+' '+own.count+' · '+Math.ceil(own.count/120)+say(' 金',' gold')):''}
    ${cmd('enlist',say('招降半数 · 金6 粮3 合法性−2','Enlist half · 6 gold 3 food −2 legitimacy'))}</div>
    ${s.victory&&!w?.settlement&&places.some(r=>r.id==='roma')&&!s.world?.romanRegimes?.[id]?'<hr>'+cmd('senatus',say('还政元老院 · 金−18 合法性+8 各地忠诚+5','Senate · −18 gold +8 legitimacy +5 loyalty'))+cmd('dictator',say('独裁官 · 合法性−12 稳定+9 老兵士气+12','Dictator · −12 legitimacy +9 stability +12 veteran morale')):''}
    ${history.length?`<hr><b>${say('领土回放','Territorial history')}</b>
     <input aria-label="Timeline" type="range" min="0" max="${history.length-1}" value="${history.length-1}" style="width:100%"><div data-frame></div>
     <div>${say('己方战损','Battle losses')} ${review.loss} · ${say('罗马得失','Rome changed hands')} ${review.capitalChanges}</div>
     <details ${legacy?'open':''}><summary>${say('大事记与将领战绩','Milestones and commanders')}</summary>
     ${review.events.map(d=>`<div style="border-left:3px solid #b68b49;padding-left:10px;margin-top:6px"><b style="color:#e6b96a">${legends[d.type][2]} ${legends[d.type][z?0:1]}</b> · ${d.year}/${d.month} ${d.place?name(d.place):''}</div>`).join('')}
     ${review.leaders.map(c=>'<div>'+esc(c.name?.[z?1:0]||'—')+' · '+c.wins+say(' 胜 ',' W ')+c.losses+say(' 败',' L')+'</div>').join('')}
     ${(s.experience?.decisions||[]).map(d=>'<div>'+d.year+'/'+d.month+' · '+esc(d.action)+' '+esc(d.detail)+'</div>').join('')}</details>`:''}`;
   const levies=box.querySelector('[data-levies]');
   if(levies&&!expanded)levies.ontoggle=()=>{
    if(!levies.open||!box.contains(levies))return;
    const y=box.scrollTop;draw(note);box.scrollTop=y;
   };
   box.querySelector('[data-close]').onclick=()=>box.close();
   const pick=box.querySelector('select');
   if(pick)pick.onchange=()=>{unit=pick.value;draw()};
   const slider=box.querySelector('input');
   if(slider){
    slider.oninput=()=>{
     const h=history[+slider.value];
     box.querySelector('[data-frame]').innerHTML=`${h.year}/${h.month} · ${stages[h.stage]} · ${say('国库','Gold')} ${h.gold} · ${say('粮食','Food')} ${h.food} · ${say('同盟','Allies')} ${h.allies.length}
      <svg viewBox="0 160 1280 570" style="width:100%;background:#0c181b">${s.regions.filter(r=>r.x<1280).map(r=>`<circle transform="translate(${at(r.id)})" r="${h.land.includes(r.id)?13:6}" fill="${h.land.includes(r.id)?'#ffc86a':'#617b7d'}"/>`).join('')}</svg>${h.land.map(name).join(' · ')}`;
    };slider.oninput();
   }
   box.querySelectorAll('[data-cmd]').forEach(b=>b.onclick=()=>{
    const c=b.dataset.cmd;
    if(c==='civil-work'||c==='furlough'){
     const next=forecastEconomy(s,id);
     const ok=c==='civil-work'?civilWork(s,id,next,true):furlough(s,id,next,blocked,true);
     return draw(ok?say('已执行','Done'):say('条件已变','Conditions changed'));
    }
    if(['fieldTerms','rejectTerms','acceptTerms'].includes(c)){
     if(c==='acceptTerms'&&!window.confirm(say('确定接受战败？','Confirm accepting defeat?')))return;
     const ok=c==='fieldTerms'?offerTerms(s,id):answerTerms(s,id,c==='acceptTerms');
     return draw(ok?say('已送交前线','Dispatched'):say('条件已变','Conditions changed'));
    }
    if(c==='regroup'){
     const current=regroupTarget(s,id);
     if(!current||current!==column||!fieldAction(s,current.id,'draft',id))return draw(say('驻地或经费已变','Station or funds changed'));
     unit=current.id;
     return draw(say('已补员，待组织度恢复后再出击','Reinforced. Recover organization before attacking.'));
    }
    if(c==='map'){showSupply=!showSupply;box.close();return}
    if(c.startsWith('govern-')||c==='warTax'||c==='standardTax'){
     const ok=!s.defeat&&(c.startsWith('govern-')?startAdministration(s,c.slice(7),id).ok:setTax(s,id,c==='warTax'?'high':'normal'));
     draw(ok?say('已执行','Done'):say('无法执行','Unavailable'));return;
    }
    const ok=c==='sell'?consign(s,id,a.region):c.startsWith('levy-')?!s.defeat&&recruit(s,c.slice(5)):['senatus','dictator'].includes(c)?settlement(s,c):c.startsWith('rebuild-')?places.slice().sort((x,y)=>Number(y.id===a?.region)-Number(x.id===a?.region)).some(r=>rebuild(s,c.slice(8),r.id,recruit)):c==='yes'||c==='no'?decide(s,id,c==='yes'):c.startsWith('to-')?
     (a.move?issueRouteOrder(s,k,[c.slice(3)]):issueMilitaryOrder(s,k,'retreat',c.slice(3))).ok:
     ['cancel','guard','defend','resume','halt'].includes(c)?issueMilitaryOrder(s,k,c).ok:fieldAction(s,k,c);
    draw(ok?say('已执行','Done'):say('条件不足，请核对驻地、资源和可用人员','Check station, resources and eligible personnel'));
   });
  }
  draw();box.showModal();
 };
}
