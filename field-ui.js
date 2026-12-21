import {canRestructure,restructure,staffLimit} from './field-forces.js';
import {enemyBattleLossEstimate} from './battle-estimate.js';

function showDialog(title,markup){
 const dialog=document.createElement('dialog');
 dialog.className='campaign-dialog';
 dialog.setAttribute('aria-labelledby','field-title');
 dialog.innerHTML=`<header><h2 id="field-title">${title}</h2><button type="button" data-dismiss aria-label="Close / 关闭">×</button></header>${markup}`;
 document.body.append(dialog);
 dialog.querySelector('[data-dismiss]').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 dialog.showModal();
 return dialog;
}

export function fieldControls(state,a,lang){
 if(!canRestructure(state,a))return '';
 return `<button id="field-manage" class="action">${lang==='zh'?'分兵 / 调拨 / 合编':'Split / transfer / merge'}</button>`;
}

export function organize(state,unit,lang,{n,esc,fmt,onChange}){
 if(!canRestructure(state,unit))return;
 const z=lang==='zh',say=(cn,en)=>z?cn:en;
 const staff=staffLimit(state);
 const neighbors=state.armies.filter(a=>a!==unit&&a.region===unit.region&&canRestructure(state,a));
 const d=showDialog(say('军团整编','Organize troops'),`
  <p class="field-origin">${esc(n(unit.name))} · ${fmt(unit.men)}</p>
  <small>${say('独立分队','Detachments')} ${staff.used}/${staff.cap} · ${say('本月新建','Raised this month')} ${staff.raised}/2 · ${say('士气 −3，疲劳 +8','Morale −3, fatigue +8')}</small>
  <label>${say('调往','Send to')}
   <select id="field-target"><option value="">${say('新建分队','New detachment')}</option>
    ${neighbors.map(a=>`<option value="${esc(a.id)}">${esc(n(a.name))} · ${fmt(a.men)}</option>`).join('')}
   </select>
  </label>
  <div class="field-counts" aria-live="polite"><span>${say('原军团','Original')} <b id="field-remain"></b></span><span>${say('接收方','Receiving')} <b id="field-total"></b></span></div>
  <div class="field-scale"><i></i></div>
  <input type="range" id="field-slider" aria-label="${say('调动人数','Soldiers to transfer')}" min="0" step="1" max="${unit.men}">
  <div class="field-choices">
   <button data-number="half">${say('对半分','Half')}</button>
   <button data-number="500">${say('派 500','Send 500')}</button>
   <button data-number="keep">${say('留 1,000','Keep 1,000')}</button>
   <button data-number="all">${say('全部合编','Merge all')}</button>
  </div>
  <label>${say('调动人数','Soldiers to transfer')} <input id="field-count" type="number" min="1" max="${unit.men}" step="1"></label>
  <p class="field-feedback" role="status"></p>
  <button class="field-commit" id="field-apply"></button>`);
 const pick=id=>d.querySelector(id);
 const slider=pick('#field-slider'),amount=pick('#field-count'),target=pick('#field-target'),ok=pick('#field-apply'),message=pick('.field-feedback');
 function update(value){
  if(value!==undefined)amount.value=value;
  const count=amount.valueAsNumber,to=neighbors.find(a=>a.id===target.value);
  const left=unit.men-count,total=(to?.men||0)+count,full=left===0;
  const valid=Number.isSafeInteger(count)&&count>0&&left>=0;
  slider.value=valid?count:0;
  pick('#field-remain').textContent=valid?fmt(left):'—';
  pick('#field-total').textContent=valid?fmt(total):'—';
  pick('.field-scale i').style.width=(valid?100*left/(unit.men+(to?.men||0)):0)+'%';
  pick('[data-number=all]').disabled=!to;
  pick('[data-number=keep]').disabled=unit.men<1100;
  pick('[data-number="500"]').disabled=unit.men<600;
  const cargo=unit.seaSupplyCargo;
  const reason=!to&&(staff.used>=staff.cap||staff.raised>=2)?say('分队名额或本月新建次数已用完，可向现有军团调拨。','Detachment limit reached. Transfer to an existing unit instead.'):!valid?say('请输入有效人数。','Choose a valid number of soldiers.'):
   (!to&&count<100||left<100&&(!to||!full))?say('新分队和原军团各至少保留 100 人。','Keep at least 100 in each separate force.'):
   to&&total>15000?say('合编后最多 15,000 人。','A combined army can hold up to 15,000.'):
   full&&(cargo?.stockFood||cargo?.shipments?.length)?say('还有海运补给，暂时不能撤编。','Finish sea deliveries before disbanding this unit.'):'';
  ok.disabled=!!reason;
  message.textContent=reason||(full?say('原番号撤销，接收方将领保留指挥权。','The original unit disbands. The receiving officer keeps command.'):
    say('骑兵、路粮和随军口粮按人数调拨。','Cavalry and rations move in proportion to troop numbers.'));
  ok.textContent=full?say('确认合编','Confirm merge'):to?say('确认调拨','Transfer troops'):say('建立分队','Form detachment');
 }
 slider.oninput=()=>update(slider.valueAsNumber);
 amount.oninput=target.onchange=()=>update();
 d.querySelectorAll('[data-number]').forEach(el=>el.onclick=()=>update(({half:Math.floor(unit.men/2),keep:unit.men-1000,all:unit.men,500:500})[el.dataset.number]));
 ok.onclick=()=>{
  const result=restructure(state,unit.id,amount.valueAsNumber,target.value||null);
  if(!result.ok){message.textContent=say('无法执行，请重新选择部队。','Order unavailable. Reselect your force.');return}
  d.close();onChange(result);
 };
 update(Math.floor(unit.men/2));
}

function ownBattle(s){
 return s.battles?.find(b=>(b.attacker?.owner===s.player||b.defender?.owner===s.player)&&b.attacker&&b.defender&&s.regions.some(r=>r.id===b.region));
}
export function lastBattleButton(s,lang,{esc,n}){
 const b=ownBattle(s);
 if(!b)return '';
 const won=b.attacker.owner===s.player?b.attackerWins:!b.attackerWins;
 const title=esc(n(s.regions.find(r=>r.id===b.region).name));
 return `<button id="review-battle" class="${won?'won':'lost'}">${lang==='zh'?'战报':'Battle'} · ${title} ${lang==='zh'?(won?'胜':'败'):(won?'✓':'×')}</button>`;
}
export function battleReview(s,lang,{n,esc,fmt,terrainName,date}){
 const b=ownBattle(s);
 if(!b)return;
 const attacking=b.attacker.owner===s.player,own=attacking?b.attacker:b.defender;
 const won=attacking?b.attackerWins:!b.attackerWins,loss=attacking?b.lossA:b.lossD;
 const estimate=enemyBattleLossEstimate(b,s.player);
 const scattered=attacking?0:b.dispersed||0;
 const left=attacking?b.attackerRemaining:b.defenderRemaining;
 const say=(cn,en)=>lang==='zh'?cn:en;
 const place=esc(n(s.regions.find(r=>r.id===b.region).name));
 const ranks=side=>{
  const forward=side===(attacking?-1:1),rush=forward&&b.tactic==='charge',wall=forward&&b.tactic==='cover';
  const files=wall?9:7,spacing=wall?11:14;
  return Array.from({length:3},(_,r)=>Array.from({length:files},(_,i)=>{
   const offset=i-(files-1)/2;
   const x=side*(48+r*(wall?10:13)+(rush?Math.abs(offset)*9:0)),y=offset*spacing;
   return `<rect x="${x-4}" y="${y-5}" width="8" height="10" rx="2"/>`+
    (r===0&&wall?`<path stroke="#ffe29a" stroke-width="3" d="M${x-side*6} ${y-5}v10"/>`:'');
  }).join('')).join('');
 };
 const units=own.units||[{id:own.id,men:own.men,loss}];
 const dialog=showDialog(place+' · '+(won?say('胜利','Victory'):say('失利','Defeat')),`
  <div class="report-meta">${date(b.month,b.year,lang)} · ${attacking?say('进攻','Attacking'):say('防守','Defending')} · ${esc(terrainName(b.terrain)||b.terrain)} · ${say('工事','Fort')} ${b.fort}</div>
  <p class="report-meta">${b.siegeMonths?say('城墙未破。围城预计 '+b.siegeMonths+' 个月。','Walls held. Siege begins, '+b.siegeMonths+' months.'):b.reservesHeld?say('守军预备队保住了战区。','Reserves held the ground.'):''}
  ${b.countered?say('敌军预判了连续使用的阵型，进攻战力额外 −10%','Enemy anticipated the repeated formation · additional −10% power'):''}
  ${b.flank?say('多路包抄 · 进攻 +12%','Converging attack · +12%'):''}
  ${b.tactic==='charge'?say('强攻 · 战力 +12%，伤亡 +25%','Charge · power +12%, losses +25%'):b.tactic==='cover'?say('盾阵 · 战力 −8%，伤亡 −20%','Shields · power −8%, losses −20%'):''}</p>
  <div class="battle-sketch ${won?'won':'lost'}">
   <div><b>${say('我军','Your force')}</b><small>${say('交战示意','Schematic')}</small><b>${say('敌军','Enemy')}</b></div>
   <svg viewBox="-190 -60 380 120" aria-hidden="true">
    <path d="M-186 -24 Q-88 -68 -16 -12T183 12 M-180 28Q-83 -10 -10 33T176 34" fill="none" stroke="#d4bf81" stroke-opacity=".2" stroke-width="2"/>
    <path d="M0 -60V60" stroke="#ddcda5" stroke-dasharray="3 6" opacity=".5"/>
    <g class="friendly" fill="#95d0b1">${ranks(-1)}</g><g class="opponent" fill="#d57453">${ranks(1)}</g>
   </svg>
   <button id="skip-battle">${say('跳过动画','Skip animation')}</button>
  </div>
  <div class="field-counts"><span>${say('己方伤亡','Own casualties')} <b>${fmt(loss)}</b></span><span>${say('敌军伤亡估计','Estimated enemy losses')} <b>${estimate?fmt(estimate.low)+'–'+fmt(estimate.high):'?'}</b></span></div>
  <div class="report-meta">${say('参战','Committed')} ${fmt(own.men)} · ${say('战后留队','Remaining')} ${fmt(left??(own.men-loss))}</div>
  ${scattered?`<div class="field-feedback">${say('退路被切断，溃散','Cut off and dispersed')} ${fmt(scattered)}</div>`:''}
  ${units.map(row=>{
   const name=s.armies.find(a=>a.id===row.id&&a.owner===s.player)?.name;
   return `<div class="field-breakdown"><span>${esc(name?n(name):row.id===own.id?n(own.name):row.id)}</span><meter min="0" max="${row.men}" value="${scattered?0:row.men-row.loss}"></meter><b>${scattered?say('溃散','Routed'):'−'+fmt(row.loss)}</b></div>`;
  }).join('')}
  <p class="field-feedback">${say('主力士气','Lead morale')} ${Math.round(own.morale)} · ${say('主力补给系数','Lead supply')} ${Math.round(own.supply*100)}% · ${say('指挥系数','Command')} ×${Number(own.command).toFixed(2)}</p>`);
 const skip=dialog.querySelector('#skip-battle');
 const finish=()=>{dialog.querySelector('.battle-sketch').classList.add('settled');skip.hidden=true};
 skip.onclick=finish;
 dialog.querySelector('.friendly').addEventListener('animationend',finish,{once:true});
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)finish();
}
