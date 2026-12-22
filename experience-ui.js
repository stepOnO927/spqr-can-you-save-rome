import {campaignDate} from './campaign-date.js?v=world-main-merge-1';
import {DIRECTIONS,refreshExperience,tutorialStep,tutorialLessons,recommendations,objectives,setDirection,setGuide,replayLesson,recordExperience} from './experience.js?v=first-play-polish-4';
import {AMBITIONS,availableAmbitions,ambitionStatus,chooseAmbition,initializeWheels,AMBITION_CHANGE_COST} from './history-wheels.js?v=world-main-merge-1';

let open='';
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const local=(v,zh)=>safe(Array.isArray(v)?v[zh?1:0]:v);
const dateOf=(v,zh)=>campaignDate(v.month,v.year,zh?'zh':'en');
const decisionName=(v,zh)=>({direction:['Strategic direction','战略方向'],order:['March order','行军命令'],peace:['Peace inquiry','议和书信'],tax:['Tax policy','税收政策'],focus:['National focus','国家方针'],reply:['Letter response','书信答复'],recruit:['Recruitment','征募'],appointment:['Appointment','任命'],agreement:['Diplomatic decision','外交决定']}[v.action]||['Campaign choice','战役选择'])[zh?1:0];
const decisionDetail=(s,v,zh)=>{const d=v.detail,place=s.regions.find(r=>r.id===d);return place?local(place.name,zh):DIRECTIONS[d]?local(DIRECTIONS[d].name,zh):({low:['Low','低税'],normal:['Normal','正常税'],high:['High','高税']}[d]||null)?.[zh?1:0]||''};
export function closeExperience(){open=''}

export function renderExperienceUi(s,{lang,date,factionName,leaderName,selectedArmy,selectedRegion,drafting,ready,routes,draft,preview,navigate,render,flash,pause=()=>{}}){
 const zh=lang==='zh',D=(en,cn)=>zh?cn:en,x=refreshExperience(s),o=objectives(s),step=tutorialStep(s),guide=x.guide;
 const main=document.querySelector('main');if(!main)return;
 const inspected=s.armies.find(a=>a.id===selectedArmy&&a.owner===s.player),place=s.regions.find(r=>r.id===inspected?.region);
 if(inspected&&document.querySelector('.selected-army'))document.querySelector('.selected-army').insertAdjacentHTML('beforeend',`<button id="inspect-supply" class="action">${D('INSPECT SUPPLY & LOCAL LIMIT','查看补给与当地上限')}</button>`);
 main.insertAdjacentHTML('afterbegin',`<section class="experience-strip ${x.presentation}" aria-label="${D('Campaign objectives','战役目标')}"><div class="experience-summary"><strong>${safe(factionName)}</strong><span>${safe(date)}</span><span>${safe(leaderName||'—')}</span><span>${D('Current objective','当前目标')}: ${local(o.immediate.title,zh)}</span></div><div class="experience-actions"><button id="what-now">${D('WHAT NOW?','下一步做什么？')}</button><button id="campaign-progress">${D('PROGRESS','战役进度')}</button>${guide.running?`<button id="guide-pause">${guide.paused?D('RESUME GUIDE','继续教学'):D('PAUSE GUIDE','暂停教学')}</button>`:step?`<button id="guide-resume">${D('RESUME GUIDE','继续教学')}</button>`:`<button id="guide-replay" title="${D('All lessons completed. Replay the guide.','全部课程已完成。可以重新体验教学。')}">${D('REPLAY GUIDE','重播教学')}</button>`}</div>${guide.running&&!guide.paused&&guide.hints&&x.presentation==='beginner'&&step?`<p class="experience-lesson">${D('HANDS-ON GUIDE','互动教学')} ${step.index+1}/${step.total} · ${local(step.title,zh)} <button data-experience-go="${safe(step.target)}">${D('OPEN','打开')}</button></p>`:''}</section>`);
 const lesson=document.querySelector('.experience-lesson');
 const troops=s.armies.filter(a=>a.owner===s.player&&a.men>0);
 const active=troops.find(a=>a.id===guide.pendingMarch?.id)||inspected||troops[0];
 const origin=s.regions.find(r=>r.id===selectedRegion&&r.owner===s.player)||s.regions.find(r=>r.id===active?.region&&r.owner===s.player)||s.regions.find(r=>r.owner===s.player);
 const choose=troops.find(a=>a.region===origin?.id&&ready(a))||troops.find(ready)||active;
 if(lesson&&step){
  const {key,index}=step,zone=id=>local(s.regions.find(r=>r.id===id)?.name,zh);
  const name=a=>local(a?.name,zh),unit=key==='army'?choose:active;
  const from=unit&&s.regions.find(r=>r.id===unit.region);
  const limit=Math.round((from?.supply||0)*1000),men=troops.filter(a=>a.region===unit?.region&&!a.move).reduce((n,a)=>n+a.men,0);
  const last=x.decisions.find(d=>d.action==='order');
  const moving=last&&troops.find(a=>a.move&&a.move.to===last.detail);
  const report=s.battles?.find(b=>b.month===s.month&&b.year===s.year&&[b.attacker.owner,b.defender.owner].includes(s.player));
  const account=s.factions[s.player],tax=account.tax;
  const chapter=index<3?D('Muster','点兵'):key==='chronicle'?D('After action','复盘战报'):index<6?D('First orders','行军'):D('Statecraft','治国');
  const plan=key==='order'&&!drafting?[unit,...troops.filter(a=>a!==unit)].filter(ready).map(a=>({a,q:routes(a)[0]})).find(p=>p.q):null;
  const strategic=s.player==='han'?'hanHexi':'italiaN';
  const alternative=plan&&plan.q.to!==strategic&&strategic!==plan.a.region&&['caesar','senate','han'].includes(s.player)&&s.scenario!=='revolution'&&s.regions.some(r=>r.id===strategic)&&preview(plan.a.id,strategic)?.ok;
  const seal=document.querySelector('#confirm-column');
  const realDraft=drafting&&seal&&!seal.disabled;
  const supply=unit?.move?zone(unit.move.to)+' · '+unit.move.remaining+D(' mo left',' 月后抵达'):D('Stationed ','驻军 ')+men+' / '+limit;
  const result=report?zone(report.region)+' · '+(report.attackerWins===(report.attacker.owner===s.player)?D('Victory','胜利'):D('Defeat','失利')):moving?zone(moving.move.to)+' · '+moving.move.remaining+D(' mo left',' 月后抵达'):D('See what changed','检查本月变化');
  const actions={
   territory:[D('Find your theater','认清自己的战区'),D('Start where your troops are. The gold border marks your selection.','先找到驻军。选中战区后，金色边线会标出范围。'),D('Select ','选中')+zone(origin?.id)],
   army:[D('Who can move?','谁能出征？'),D('A banner is a field army. Its number is troop strength.','军旗代表一支野战军，旗上的数字是兵力。'),D('Select ','点选')+name(choose)],
   supply:[D('Can they eat?','粮够不够？'),D('Compare local troops with the supply limit before concentrating forces.','先看驻军有没有超过当地补给上限，再决定要不要集结。'),D('Inspect ','核查')+name(unit)],
   order:[drafting?D('Review orders','核对军令'):D('Practice a march','试一次行军'),drafting?D('Check rations and troops left behind. A hostile destination may trigger combat.','看路粮和留守兵力。进入敌区可能开战，确认才会出发。'):plan?D('Friendly route · ','己方路线 · ')+plan.q.months+D(' mo · rations ',' 月 · 路粮 ')+plan.q.provisionCost:D('No friendly route available. Inspect routes or wait for a unit to return.','当前没有可用的友军路线。查看其他路线或等部队归来。'),drafting?realDraft?D('Find March','定位确认键'):D('Pick destination','选择目的地'):plan?D('Preview → ','预览 → ')+zone(plan.q.to):D('View armies','查看部队')],
   advance:[D('Resolve orders','让军令生效'),D('One month moves every army and settles the economy. Long marches take several turns.','推进会结算双方行动和收支。长途行军需要多个回合。'),D('Advance 1 month','推进 1 个月')],
   chronicle:[result,D('Check the recorded outcome before committing reinforcements.','看完实际结果，再决定要不要增援。'),D('Read report','打开战报')],
   tax:[D('Fund the next move','军费从哪来？'),D('Low tax favors public support. High tax raises revenue at a political cost. Pick a different rate.','低税有利民心，高税增加收入也会引起不满。试着改一次税率。'),D('Review taxes','查看税率')],
   direction:[D('Your next objective','下一步由你选'),D('Military, politics or development? You can change course later.','军事、政治、发展，选一个长期方向，以后还能改。'),D('Choose path','选择路线')]
  };
  const [title,why,cta]=actions[key];
  const stat=key==='supply'?supply:key==='army'&&unit?zone(unit.region)+' · '+unit.men:key==='order'&&plan?name(plan.a)+' · '+plan.q.months+D(' mo',' 月'):key==='advance'?zone(last?.detail):key==='tax'?D('Treasury ','国库 ')+Math.round(account.treasury):'';
  const mobile=key==='territory'&&innerWidth<=1100;
  lesson.innerHTML=`<span class="cadet-track" aria-hidden="true">${Array.from({length:step.total},(_,i)=>`<i class="${i<index?'done':i===index?'active':''}"></i>`).join('')}</span>
  <span class="cadet-title" aria-live="polite"><b>${index+1}/${step.total} · ${chapter}</b> ${title} <small>${stat}</small></span>
  <span class="cadet-row"><button type="button" data-practice ${mobile?'id="tutorial-own-region"':''}>${cta}</button>
  <button data-experience-go="${safe(step.target)}">${D('Show me','指路')}</button><button data-why aria-expanded="false">${D('Why?','为什么')}</button></span>
  ${alternative?`<button class="cadet-front" data-front>${s.player==='caesar'?D('Risk combat','可能交战'):D('Front line','前线')} · ${zone(strategic)} ›</button>`:''}
  <span hidden class="cadet-why">${why}</span>`;
  const selector={territory:mobile?'#tutorial-own-region':'#region-choice',army:choose?'#map-svg [data-army="'+CSS.escape(choose.id)+'"]':'[data-tab="military"]',supply:'#inspect-supply',order:drafting?realDraft?'#confirm-column':'#march-destination':'#order',advance:'#step',chronicle:'[data-tab="chronicle"]',tax:document.querySelector('[data-tax]')?'[data-tax]:not([data-tax="'+CSS.escape(tax||'')+'"])':'[data-tab="government"]',direction:'#campaign-progress'}[key];
  document.querySelector(selector)?.classList.add('experience-highlight');
  const point=()=>{
   const el=document.querySelector(selector);
   el?.scrollIntoView({block:'nearest',inline:'nearest'});el?.focus({preventScroll:true});
   if(el&&!matchMedia('(prefers-reduced-motion: reduce)').matches)el.animate([{outlineOffset:'12px'},{outlineOffset:'2px'}],{duration:550,iterations:2});
  };
  const front=lesson.querySelector('[data-front]');
  if(front)front.onclick=()=>draft(plan.a.id,strategic);
  lesson.querySelector('[data-why]').onclick=e=>{
   const note=lesson.querySelector('.cadet-why');note.hidden=!note.hidden;
   e.currentTarget.setAttribute('aria-expanded',String(!note.hidden));
   if(!note.hidden)note.scrollIntoView({block:'nearest'});
  };
  lesson.querySelector('[data-experience-go]').onclick=()=>{
   if(drafting||mobile||key==='chronicle'||key==='advance')return point();
   navigate(step.target,unit?.id);requestAnimationFrame(point);
  };
  lesson.querySelector('[data-practice]').onclick=()=>{
   if(key==='territory'&&origin){recordExperience(s,'territory',origin.id);navigate('region',origin.id);if(mobile)document.querySelector('#close-panel')?.click();return}
   if(key==='army'&&choose){recordExperience(s,'army',choose.id);return navigate('army',choose.id)}
   if(key==='supply'&&unit){
    recordExperience(s,'supply',unit.id);
    return flash(unit.move?supply:supply+' · '+(men>limit?D('Above local limit','超过当地上限'):D('Within local limit','未超过当地上限')));
   }
   if(key==='order'&&drafting)return point();
   if(key==='order'&&plan)return draft(plan.a.id,plan.q.to);
   if(key==='advance')return document.querySelector('#step')?.click();
   if(key==='chronicle')return document.querySelector('[data-tab="chronicle"]')?.click();
   if(key==='tax'&&document.querySelector('[data-tax]'))return point();
   if(key==='direction'){
    navigate('direction');
    document.querySelector('[data-direction]')?.scrollIntoView({block:'center'});return;
   }
   navigate(key==='order'?'military':step.target);
  };
 }
 if(open&&document.querySelector('.setup-backdrop'))open='';
 if(open){const cards=recommendations(s);document.getElementById('app').insertAdjacentHTML('beforeend',`<div class="experience-backdrop"><section class="experience-dialog" role="dialog" aria-modal="true" aria-label="${open==='next'?D('What now','下一步做什么'):D('Campaign progress','战役进度')}"><header><div><span class="eyebrow">THE FIRST HUNDRED DAYS</span><h2>${open==='next'?D('WHAT NOW?','下一步做什么？'):D('CAMPAIGN PROGRESS','战役进度')}</h2></div><button id="experience-close" aria-label="${D('Close','关闭')}">×</button></header>${open==='next'?`<p>${D('Suggestions use known state. Opening one never executes an order.','建议只依据已知局势；打开界面不会自动下令。')}</p><div class="experience-cards">${cards.map((r,i)=>`<article><h3>${local(r.action,zh)}</h3><p>${local(r.why,zh)}</p><dl><dt>${D('Where','地点')}</dt><dd>${local(r.where,zh)}</dd><dt>${D('Time / cost','时间／费用')}</dt><dd>${local(r.cost,zh)}</dd><dt>${D('Benefit','可能收益')}</dt><dd>${local(r.benefit,zh)}</dd><dt>${D('Risk','风险')}</dt><dd>${local(r.risk,zh)}</dd></dl><button data-recommend="${i}">${D('OPEN','打开')}</button></article>`).join('')}</div>`:`<div class="experience-progress"><h3>${D('Strategic direction','战略方向')}</h3><div class="experience-directions">${Object.entries(DIRECTIONS).map(([id,v])=>`<button data-direction="${id}" class="${x.direction===id?'active':''}"><strong>${local(v.name,zh)}</strong><small>${local(v.note,zh)}</small></button>`).join('')}</div><h3>${D('Objectives','当前目标')}</h3><p><b>${D('Immediate','立即')}</b> · ${local(o.immediate.title,zh)}</p><p><b>${D('Short term','短期')}</b> · ${local(o.short.title,zh)} <small>${local(o.short.progress,zh)} · ${o.short.done?D("Complete","已完成"):D("In progress","进行中")}</small></p><p><b>${D('Long term','长期')}</b> · ${local(o.long,zh)} <small>${local(o.longProgress,zh)} · ${o.longDone?D("Complete","已完成"):D("In progress","进行中")}</small></p><p class="hint">${D('These milestones do not replace final victory conditions.','这些里程碑不取代最终胜利条件。')}</p><h3>${D('Completed milestones','已完成里程碑')}</h3><ul>${x.milestones.slice(-8).map(m=>`<li>${local(m.title,zh)} · ${dateOf(m,zh)}</li>`).join('')||'<li>—</li>'}</ul><h3>${D('Recent decisions','近期决策')}</h3><ul>${x.decisions.slice(0,6).map(v=>`<li>${safe(v.action)} · ${safe(v.detail)}</li>`).join('')||'<li>—</li>'}</ul><h3>${D('Tutorial controls','教学控制')}</h3><p role="status">${step?D(`Lesson ${step.index+1} of ${step.total}`,`第 ${step.index+1}/${step.total} 节`):D('All lessons completed. You can keep playing or replay any lesson.','全部教学完成。可以继续游玩或重新体验任意课程。')}</p><div class="experience-controls">${step?`<button data-guide="${guide.running&&!guide.paused?'pause':'resume'}">${guide.running&&!guide.paused?D('Pause','暂停'):D('Resume','继续')}</button>${guide.running?`<button data-guide="skip">${D('Skip','跳过')}</button>`:''}`:''}<button data-guide="restart">${D('Restart','重头开始')}</button><button data-guide="hints">${guide.hints?D('Hints off','关闭提示'):D('Hints on','开启提示')}</button><button data-presentation="${x.presentation==='beginner'?'veteran':'beginner'}">${x.presentation==='beginner'?D('Compact view','简洁界面'):D('Guided view','新手界面')}</button></div><details><summary>${D('Replay one lesson','重播单项课程')}</summary>${tutorialLessons(s).map((row,i)=>`<button data-lesson="${i}">${i+1}. ${local(row[zh?2:1],zh)}</button>`).join('')}</details></div>`}</section></div>`);
  if(open==='progress'){
   const w=initializeWheels(s),status=ambitionStatus(s),active=w.chains.filter(c=>c.status==='active');
   document.querySelector('.experience-progress')?.insertAdjacentHTML('afterbegin',`<section class="wheels-ambition"><h3>${D('National ambitions','国家野心')}</h3><p>${D('Choose a long-term priority; you can change it later. Progress uses the current campaign state.','选择长期重点，之后仍可调整。进度依据当前战役状态。')}</p>${w.ambition?`<p class="hint">${D(`Changing ambition costs ${AMBITION_CHANGE_COST.stability} stability and ${AMBITION_CHANGE_COST.legitimacy} legitimacy.`,`改选国家野心将降低${AMBITION_CHANGE_COST.stability}稳定度和${AMBITION_CHANGE_COST.legitimacy}合法性。`)}</p>`:''}<div class="experience-directions">${availableAmbitions(s).map(id=>`<button data-ambition="${id}" class="${w.ambition===id?'active':''}"><strong>${local(AMBITIONS[id].name,zh)}</strong><small>${local(AMBITIONS[id].note,zh)}</small></button>`).join('')}</div>${status?`<p><b>${local(status.title,zh)}</b><br>${local(status.progress,zh)} · ${status.done?D('Milestone reached','里程碑已达成'):D('In progress','进行中')}</p>`:''}${active.map(chain=>`<p><b>${D(chain.type==='commander_petition'?'Commander petition':'Financial review',chain.type==='commander_petition'?'将领请愿':'财政检讨')}</b> · ${local([chain.events.at(-1)?.en,chain.events.at(-1)?.zh],zh)}</p>`).join('')}</section>`);
   document.querySelector('[data-ambition="custom"]')?.insertAdjacentHTML('beforebegin',`<label>${D('Custom target','自定义目标')} <select id="wheels-custom-target"><option value="treasury:100">${D('100 treasury','国库达到100')}</option><option value="stability:70">${D('70 stability','稳定度达到70')}</option><option value="regions:2">${D('Gain 2 territories','新增2个战区')}</option></select></label>`);
   document.querySelectorAll('[data-ambition]').forEach(b=>b.onclick=()=>{const [metric,target]=b.dataset.ambition==='custom'?(document.querySelector('#wheels-custom-target')?.value||'treasury:100').split(':'):[];chooseAmbition(s,b.dataset.ambition,{metric,target});render()});
  }
  const close=()=>{const trigger=open==='next'?'#what-now':'#campaign-progress';open='';render();document.querySelector(trigger)?.focus({preventScroll:true})};document.querySelector('#experience-close').onclick=close;
  document.querySelector('.experience-backdrop').onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();close();return}if(e.key!=='Tab')return;const items=[...e.currentTarget.querySelectorAll('button:not(:disabled),select:not(:disabled),summary')].filter(el=>el.getClientRects().length>0);if(!items.length){e.preventDefault();return}const i=items.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();items.at(-1).focus()}else if(!e.shiftKey&&(i<0||i===items.length-1)){e.preventDefault();items[0].focus()}};
  document.querySelectorAll('[data-recommend]').forEach(b=>b.onclick=()=>{const target=cards[Number(b.dataset.recommend)]?.target;if(!target)return;open='';navigate(target.kind,target.id)});
  document.querySelectorAll('[data-direction]').forEach(b=>b.onclick=()=>{const finishing=guide.running&&step?.key==='direction'&&!guide.paused;
   setDirection(s,b.dataset.direction);render();
   if(finishing){
    const chosen=document.querySelector('[data-direction].active');
    chosen?.insertAdjacentHTML('afterend',`<p class="cadet-pass" role="status">✓ 8/8 · ${D('Training complete','教学完成')} · ${local(DIRECTIONS[x.direction].name,zh)}</p>`);
    chosen?.scrollIntoView({block:'nearest'});
   }});
  document.querySelectorAll('[data-guide]').forEach(b=>b.onclick=()=>{setGuide(s,b.dataset.guide);render()});
  document.querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>{replayLesson(s,Number(b.dataset.lesson));open='';render()});
  const presentation=document.querySelector('[data-presentation]');if(presentation)presentation.onclick=e=>{x.presentation=e.currentTarget.dataset.presentation;render()};
  document.querySelector('#experience-close').focus();
 }
 document.querySelector('#what-now').onclick=()=>{pause();open='next';render()};
 document.querySelector('#campaign-progress').onclick=()=>{pause();open='progress';render()};
 document.querySelector('#guide-pause')?.addEventListener('click',()=>{setGuide(s,guide.paused?'resume':'pause');render()});
 document.querySelector('#guide-resume')?.addEventListener('click',()=>{setGuide(s,'resume');render()});
 document.querySelector('#guide-replay')?.addEventListener('click',()=>{setGuide(s,'restart');render()});
 document.querySelector('#inspect-supply')?.addEventListener('click',()=>{recordExperience(s,'supply',inspected.id);flash(inspected.supply===undefined?D(`Local supply limit ${place?.supply??'?'} thousand is informational.`,`当地补给上限 ${place?.supply??'?'} 千人，目前仅供参考。`):D(`Army supply ${inspected.supply}; local limit ${place?.supply??'?'}.`,`军队补给 ${inspected.supply}；当地上限 ${place?.supply??'?'}。`))});
}
