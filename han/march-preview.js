// The forecast is advisory. Only a single displayed road can be ordered.
export function marchPreview(routes,selected,lang,esc){
 const d=(en,zh)=>lang?zh:en;
 const status={
  own:d('Home','本土'),unclaimed:d('No reported controller','报告无控制方'),
  unknown:d('Access unknown','通行权未知'),compact:d('Political agreement','政治协定或都护权'),
  permit:d('Permit covers arrival','许可覆盖抵达日期'),expires:d('Permit expires before entry','许可无法覆盖抵达日期'),
  request:d('Passage required','须申请借道'),war:d('At war · contested entry','交战中 · 敌境行军')
 };
 const road={road:d('Road','道路'),pass:d('Mountain pass','山口'),river:d('River route','沿河通道'),
  steppe:d('Steppe','草原'),oasis:d('Oasis','绿洲'),desert:d('Desert','沙漠')};
 const name=leg=>esc(leg.name[lang]||leg.name[0]);
 const cancel='<button id="han-cancel-preview">'+d('Choose another route','改选路线')+'</button>';
 const choice=routes[selected];
 if(!choice)return '<section class="han-march-preview">'+d('No connecting road.','没有相连的道路。')+cancel+'</section>';
 const first=choice.legs[0],end=choice.legs.at(-1);
 const list=routes.map((r,i)=>{
  const requests=r.legs.some(l=>['request','expires'].includes(l.right));
  const uncertain=r.legs.some(l=>l.stale||!l.known);
  const war=r.legs.some(l=>l.right==='war');
  const flags=[requests&&d('Permission needed','需许可'),uncertain&&d('Recheck control','待核实'),war&&d('War','交战'),
   r.legs.some(l=>l.thin)&&d('Supply risk','补给风险')].filter(Boolean);
  return `<button type="button" data-han-route="${i}" aria-pressed="${selected===i}"><b>${i?d('Alternative','备选')+' '+i:d('Recommended','建议路线')} · ${r.months} ${d('months','个月')}</b><br>${r.legs.map(name).join(' → ')}<br>${flags.join(' · ')||d('No known obstacle','暂无已知阻碍')}</button>`;
 }).join('');
 const steps=choice.legs.map(l=>{
  const condition=l.known&&l.stale?d(' · unconfirmed',' · 待核实'):'';
  const age=l.known&&l.age>0?' · '+l.age+d(' mo. ago',' 个月前'):'';
  const validity=l.permitMonths==null?'':' · '+l.permitMonths+d(' months left',' 个月后到期');
  const threat=l.threats==null?d('No recent military report','无近期军报'):l.threats?d('Reported enemies','军报敌军')+' ≈ '+l.threats:d('No enemies reported','军报未见敌军');
  const stock=l.capacity==null?d('Local capacity unknown','当地容量未知'):d('Demand / capacity','需求 / 容量')+' '+l.need+' / '+l.capacity;
  const risk=l.thin?d(' · carry rations',' · 建议携粮'):'';
  return `<li><strong>${name(l)} · +${l.months} ${d('mo.','月')}</strong>
   <div class="han-route-right">${status[l.right]}${validity}${condition}${age}</div>
   <div>${road[l.kind]||d('Road','道路')} · ${d('Road supply','沿途补给')} ${l.roadSupply}${risk}</div>
   <div>${stock} · ${threat}</div></li>`;
 }).join('');
 const warning=choice.legs.some(l=>l.right==='request'||l.right==='expires')
  ?`<p class="han-passage-warning">${d('Request military passage or change route. Trade rights do not cover troops.','请申请军事借道或改道，商贸协议不能用于行军。')}</p>`:'';
 const request=choice.legs.find(l=>l.right==='request'&&!l.stale);
 const ask=request?`<button id="han-route-request">${d('Request passage at ','申请借道 · ')}${name(request)}</button>`:'';
 return `<section class="han-march-preview"><h3>${d('March preview','行军预览')} · ${name(end)}</h3>
  <p>${d('Estimated travel','预计行程')} · ${choice.months} ${d('month(s)','个月')}</p>
  <p class="muted">${d('Preference balances time, passage, reports of enemies and supply. Unknown control needs scouting. Negotiation time is extra.','建议路线权衡耗时、通行、已知敌情与补给。控制未明时先侦察，交涉另需时间。')}</p>
  <div class="han-route-choices">${list}</div><ol>${steps}</ol>${warning}${ask}
  <p>${d('Only the first leg is ordered. Review the next road on arrival.','仅下达首段行军令，抵达后请复核下一段。')}</p>
  <button id="han-confirm-march">${d('Confirm march','确认行军')} → ${name(first)} · ${first.duration} ${d('mo.','月')}</button>${cancel}</section>`;
}
