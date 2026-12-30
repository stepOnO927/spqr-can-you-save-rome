import {canChooseMarchSupply,setMarchSupply,buyCampRations,campRationQuote,provisionRomanArmy,convoyPackQuote,packConvoyFood} from './engine.js?v=world-main-merge-1';
import {RATION_SOLDIER_MONTHS} from './market-goods.js?v=world-main-merge-1';

import {MARCH_CONFIG,monthlyMarchRations,projectMarchRations} from './march-geography.js';

// The pack travels with the unit. A market offer, an expected refill and
// an undelivered convoy cannot be counted before the goods change hands.
export function marchPackOutlook(s,a){
 const m=a?.move;
 if(!a||a.owner!==s.player||!m||m.caravan||m.paused||!Number.isSafeInteger(a.men)||a.men<=0)return null;
 const months=m.remaining,total=m.totalMonths??months;
 if(!Number.isSafeInteger(months)||months<1||months>240||!Number.isSafeInteger(total)||total<months)return null;
 const pack=a.provisions??Math.ceil(a.men/1000*MARCH_CONFIG.provisionCapacityPerThousand);
 const carried=a.fieldRations??0,cost=m.provisionCost||a.men/1000*MARCH_CONFIG.provisionPerThousand;
 if(!Number.isSafeInteger(pack)||pack<0||!Number.isSafeInteger(carried)||carried<0||!Number.isFinite(cost)||cost<=0)return null;
 const monthly=monthlyMarchRations(cost,total);
 const {shortfall}=projectMarchRations(a.men,pack,carried,monthly*months,months);
 return {months,pack,monthly,shortfall};
}
function marchReport(s,a,zh){
 const supply=a.expeditionSupply,quote=marchPackOutlook(s,a);
 const fed=supply?.marchFed===true&&supply.year===s.year&&supply.month===s.month;
 const lines=[];
 if(fed){
  lines.push(zh?'本月行军粮已发足。':'This month’s march ration was covered.');
  if(supply.status==='cut_off')lines.push(zh?'后方补给线仍中断。':'The supply line is still cut off.');
  if(supply.status==='partial')lines.push(zh?'后方补给仍不足。':'Resupply is still limited.');
 }
 if(quote){
  const {months,pack,monthly,shortfall}=quote;
  const independent=a.move.selfSupply===true;
  lines.push(independent?
   (zh?'自给行军。本段不从国库自动装粮。粮足时免额外补给，断粮时仍会减员。':
    'Independent march. No automatic loading from home. A full issue replaces field upkeep. Shortages still risk losses.'):
   (zh?'常规行军。行军消耗与沿途驻军补给分开结算。':
    'Regular march. Travel costs and field support are assessed separately.'));
  lines.push(zh?`本段还需 ${months} 个月，每月 ${monthly} 份。背包剩 ${pack} 份。`:
   `This leg has ${months} mo left at ${monthly} provisions per month. Pack stock ${pack}.`);
  lines.push(shortfall?(zh?`按现有兵力与随军口粮估算，还缺 ${shortfall} 份，未计后续补给。`:
   `At current strength, pack and field rations leave a shortfall of ${shortfall} before resupply.`):
   (zh?'按现有兵力，背包和随军口粮足够走完本段。':'At current strength, pack and field rations cover the rest of this leg.'));
 }
 if(quote&&canChooseMarchSupply(s,a)){
  const independent=a.move.selfSupply===true;
  const action=independent?(zh?'恢复常规补给':'Restore regular supply'):(zh?'自给行军（放弃自动装粮）':'March independently (skip automatic loading)');
  lines.push(`<button type="button" class="action" data-march-supply="${independent?'regular':'independent'}">${action}</button>`);
 }
 return lines.length?`<p class="march-ration-report">${lines.join(zh?'':' ')}</p>`:'';
}

// Both campaign views use the same public offer. Do not quote a foreign
// stock level, availability, reserve or price derived from actual stock.
export function rationPanel(s,a,lang,atlas=false){
 if(!a||a.owner!==s.player)return '';
 const zh=lang==='zh',t=(en,cn)=>zh?cn:en;
 const carried=Math.floor(Number(a.fieldRations)||0);
 const home=s.regions.find(r=>r.id===a.region)?.owner===s.player;
 let enabled,label,detail;
 if(home){
  const stock=Number(s.markets?.regions?.[a.region]?.goods?.provisions?.stock)||0;
  enabled=stock>0&&!a.move&&!s.defeat&&carried<=a.men*6;
  label=t('LOAD ONE RATION BATCH','装载一批行军口粮');
  detail=t('Local stock: '+stock+' batches.','当地库存：'+stock+'批。');
 }else{
  const q=campRationQuote(s,s.player,a.id);
  enabled=q.ok;
  label=q.ok?t('OFFER '+q.treasury+' GOLD FOR ONE BATCH','出价 '+q.treasury+' 金购一批军粮'):t('CAMP PURCHASE','驻地购粮');
  const reasons={
   monthly_limit:t('Already purchased this month.','本月已购粮。'),
   treasury:t('Insufficient treasury.','国库不足。'),
   capacity:t('No room for another batch.','随军口粮已达上限。'),
   access:t('Requires military and commercial access here.','须同时获准驻军和通商。')
  };
  detail=q.ok?t('One batch per month, subject to local surplus. No charge if declined.','每军每月限购一批，须有当地余粮。未成交不扣款。'):
   reasons[q.reason]||t('Only a stationary army at a known, peaceful camp can buy.','须在已知且未交战的驻地停驻。');
 }
 const cargo=['land','sea'].map(mode=>{
  const q=convoyPackQuote(s,s.player,a.id,mode);
  if(!q.stock)return '';
  const source=mode==='land'?t('Land convoy','陆运'):t('Sea convoy','海运');
  const label=q.ok?t('Pack '+q.max+' food','装入行军背包 '+q.max+' 粮食'):t('Pack full','背包已满');
  return `<p>${source} · ${t(q.stock+' delivered. Loading reduces the camp reserve.','已送达 '+q.stock+' 粮食。装粮会减少驻地储备。')}</p>
  <button type="button" class="action" data-pack-convoy="${mode}" ${q.ok?'':'disabled'}>${label}</button>`;
 }).join('');
 const head=atlas?'strong':'h3',unit=RATION_SOLDIER_MONTHS.toLocaleString('en-US');
 return `<div class="${atlas?'mission-box':'rule-block'} army-rations"><${head}>${t('FIELD RATIONS','随军口粮')}</${head}>
 <p>${t('Carried: ','已携带：')}${carried.toLocaleString('en-US')}${t(' soldier-months','人月')} · ${detail}</p>
 <p>${t('Each batch feeds '+unit+' soldiers for one month.','每批可供'+unit+'名士兵一月。')}</p>
 ${marchReport(s,a,zh)}${cargo}<button type="button" class="action" id="${home?'load-roman-rations':'buy-camp-rations'}" ${enabled?'':'disabled'}>${label}</button><p role="status" class="ration-status" hidden></p></div>`;
}

export function bindRations(root,s,id,lang,refresh){
 const order=root.querySelector('[data-march-supply]');
 if(order)order.onclick=()=>{
  if(setMarchSupply(s,s.player,id,order.dataset.marchSupply==='independent'))refresh();
 };
 for(const pack of root.querySelectorAll('[data-pack-convoy]')){
  const mode=pack.dataset.packConvoy,amount=convoyPackQuote(s,s.player,id,mode).max;
  pack.onclick=()=>{
   const result=packConvoyFood(s,s.player,id,mode,amount);
   if(result.ok)refresh();
   const note=root.querySelector('.army-rations .ration-status');
   if(!note)return;
   note.hidden=false;
   note.textContent=lang==='zh'?(result.ok?'已装粮 '+amount+'。现有行军粮 '+result.provisions+'。':'库存或背包容量已变化，请重新查看。'):
    (result.ok?'Packed '+amount+' food. March provisions now '+result.provisions+'.':'Recheck stock and pack capacity.');
  };
 }
 const button=root.querySelector('#load-roman-rations, #buy-camp-rations');
 if(!button)return;
 const foreign=button.id==='buy-camp-rations';
 button.onclick=()=>{
  const result=(foreign?buyCampRations:provisionRomanArmy)(s,s.player,id);
  if(result.ok)refresh();
  const note=root.querySelector('.army-rations .ration-status');
  if(!note)return;
  note.hidden=false;
  note.textContent=lang==='zh'?(result.ok?(foreign?'已支付'+result.treasury+'金，购入一批军粮。':'一批行军口粮已装载。'):'未能装载军粮，未扣款。'):
   (result.ok?(foreign?'Paid '+result.treasury+' gold for one batch.':'One field-ration batch loaded.'):'No rations loaded. No funds spent.');
 };
}
