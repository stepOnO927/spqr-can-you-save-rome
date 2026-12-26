import {replay} from './field-replay.js';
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
 return `<button id="review-battle" data-battle-id="${esc(b.id||b.year+'-'+b.month+'-'+b.region)}" class="${won?'won':'lost'}">${lang==='zh'?'战报':'Battle'} · ${title} ${lang==='zh'?(won?'胜':'败'):(won?'✓':'×')}</button>`;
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
 const units=own.units||[{id:own.id,men:own.men,loss}];
 const dialog=showDialog(place+' · '+(won?say('胜利','Victory'):say('失利','Defeat')),`
  <div class="report-meta">${date(b.month,b.year,lang)} · ${attacking?say('进攻','Attacking'):say('防守','Defending')} · ${esc(terrainName(b.terrain)||b.terrain)} · ${say('工事','Fort')} ${b.fort}</div>
  <p class="report-meta">${b.siegeMonths?say('城墙未破。围城预计 '+b.siegeMonths+' 个月。','Walls held. Siege begins, '+b.siegeMonths+' months.'):b.reservesHeld?say('守军预备队保住了战区。','Reserves held the ground.'):''}
  ${b.countered?say('敌军预判了连续使用的阵型，进攻战力额外 −10%','Enemy anticipated the repeated formation · additional −10% power'):''}
  ${b.flank?say('多路包抄 · 进攻 +12%','Converging attack · +12%'):''}
  ${b.tactic==='charge'?say('强攻 · 战力 +12%，伤亡 +25%','Charge · power +12%, losses +25%'):b.tactic==='cover'?say('盾阵 · 战力 −8%，伤亡 −20%','Shields · power −8%, losses −20%'):''}</p>
  <div class="battle-sketch film-host">
   <button id="skip-battle">${say('跳过动画','Skip animation')}</button>
  </div>
  <div class="field-counts"><span>${say('己方伤亡','Own casualties')} <b>${fmt(loss)}</b></span><span>${say('敌军伤亡估计','Estimated enemy losses')} <b>${estimate?fmt(estimate.low)+'–'+fmt(estimate.high):'?'}</b></span></div>
  ${own.casualties?'<div class="report-meta">'+Object.entries({dead:say('阵亡','Killed'),wounded:say('负伤','Wounded'),lost:say('失踪','Missing'),captured:say('被俘','Prisoners'),deserted:say('逃兵','Desertions'),detached:say('掉队','Detached')}).map(([k,label])=>label+' '+fmt(own.casualties[k])).join(' · ')+'<br>'+say('回到己方战区休整，打开军务加速救治或赎俘。','Rest on home ground. Use Field service for aid or ransom.')+'</div>':''}
  <div class="field-risk">${say('损失率','Loss rate')} ${Math.round(loss*100/Math.max(1,own.men))}% · ${own.supply<.99?say('补给不足，下次先补粮','Supply penalty · provision before marching'):attacking&&b.countered?say('阵形被识破，换阵或夹击','Formation read · switch or flank'):attacking&&b.tactic==='charge'?say('强攻将己方伤亡放大了25%','Charge increased casualties by 25%'):own.morale<50?say('士气低迷，先休整','Low morale · regroup'):say('留意后方驻防','Check the rear garrison')}</div>
  <div class="report-meta">${say('参战','Committed')} ${fmt(own.men)} · ${say('战后留队','Remaining')} ${fmt(left??(own.men-loss))}</div>
  ${scattered?`<div class="field-feedback">${b.interned?say('退路被切断，另有以下人员投降，可换俘或赎回','Cut off and surrendered separately. Exchange or ransom available'):say('退路被切断，溃散','Cut off and dispersed')} ${fmt(scattered)}</div>`:''}
  ${units.map(row=>{
   const name=s.armies.find(a=>a.id===row.id&&a.owner===s.player)?.name;
   return `<div class="field-breakdown"><span>${esc(name?n(name):row.id===own.id?n(own.name):row.id)}</span><meter min="0" max="${row.men}" value="${scattered?0:row.men-row.loss}"></meter><b>${scattered?say('溃散','Routed'):'−'+fmt(row.loss)}</b></div>`;
  }).join('')}
  <p class="field-feedback">${say('主力士气','Lead morale')} ${Math.round(own.morale)} · ${say('主力补给系数','Lead supply')} ${Math.round(own.supply*100)}% · ${say('指挥系数','Command')} ×${Number(own.command).toFixed(2)}</p>`);
 const skip=dialog.querySelector('#skip-battle');
 const settle=replay(dialog.querySelector('.film-host'),b,s.player,lang==='zh');
 const finish=()=>{settle();dialog.querySelector('.battle-sketch').classList.add('settled');skip.hidden=true};
 skip.onclick=finish;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)finish();
}
