import {buyCampRations,campRationQuote,provisionRomanArmy,convoyPackQuote,packConvoyFood} from './engine.js?v=world-main-merge-1';
import {RATION_SOLDIER_MONTHS} from './market-goods.js?v=world-main-merge-1';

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
 ${cargo}<button type="button" class="action" id="${home?'load-roman-rations':'buy-camp-rations'}" ${enabled?'':'disabled'}>${label}</button><p role="status" class="ration-status" hidden></p></div>`;
}

export function bindRations(root,s,id,lang,refresh){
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
