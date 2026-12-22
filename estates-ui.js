import {districts,goods,commission,estateQuote,dispatchWorkers,useWine} from './estates.js';
import {LAND,RIVERS,mapPoint} from './map.js?v=world-main-merge-1';

const art={
 wine:'<path d="M20 11Q21 3 28 3M20 11Q9 14 6 4Q19 2 20 11" fill="#9bc57b" stroke="#bdd895" stroke-width="2"/>'+[[11,15],[20,15],[29,15],[15,23],[25,23],[20,31]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5.3" fill="#b776bd" stroke="#512f51"/><circle cx="${x-1}" cy="${y-2}" r="1.6" fill="#ffd1ed"/>`).join(''),
 grain:'<path d="M10 36L30 6" stroke="#ffe296" stroke-width="2"/><g fill="#edbb54" transform="rotate(32 20 20)"><ellipse cx="20" cy="7" rx="3" ry="6"/>'+[12,19,26].map(y=>`<path d="M20 ${y+6}q-9 -2 -8 -10q7 1 8 10q9 -2 8 -10q-7 1 -8 10"/>`).join('')+'</g>',
 iron:'<path fill="#91a3ad" d="M2 30L10 14 26 6 37 19 32 32 15 35Z"/><path fill="#e0ebed" d="M10 14L26 6 21 19 2 30Z"/><path fill="#536575" d="M21 19L37 19 32 32 15 35Z"/>',
 timber:'<path d="M20 35V16" stroke="#d89d5d" stroke-width="5"/><path fill="#8db47a" d="M20 1L9 17H14L4 29H36L26 17H31Z"/>',
 horses:'<path fill="#eebf89" d="M8 34Q10 25 18 19L6 23 3 18 14 6 13 1 20 5 25 2Q37 19 34 34Z"/><circle cx="16" cy="12" r="1.7"/>'
};
const icon=g=>`<svg viewBox="0 0 40 40" width="36" height="36" aria-hidden="true">${art[g]}</svg>`;
const signed=n=>n>0?'+'+n:String(n);
const pinOffsets={cisalpine:[-47,-33],italiaN:[31,-35],picenum:[63,1],roma:[-35,24],italiaS:[18,31],sicilia:[-18,44],narbo:[-14,21],gaul:[-6,-10],hispaniaN:[-37,-30],hanGuanzhong:[-23,-12],hanHenan:[20,4]};
function atlas(list,selected,zh){
 const east=selected.startsWith('han');
 const box=east?'1970 218 547 355':'50 58 852 466';
 return `<svg class="estate-atlas" viewBox="${box}" aria-label="${zh?'资源产地':'Resource districts'}">
  <path d="${LAND}" fill-rule="evenodd" fill="#ad996f" stroke="#d8c599" stroke-width="2"/>
  <path d="${RIVERS}" fill="none" stroke="#56685e" stroke-width="1.7"/>
  ${list.filter(d=>d.id.startsWith('han')===east).map(d=>{
    const [x,y]=mapPoint(d.id),[a,b]=pinOffsets[d.id]||[0,0];
    return `<g transform="translate(${x+a} ${y+b})" role="button" tabindex="0" data-site="${d.id}" aria-label="${zh?d.zh:d.en}">
    <title>${zh?d.zh:d.en} · ${goods[d.good][+zh]}</title>
    <path d="M0 0L${-a} ${-b}" stroke="#302011" stroke-width="3"/><circle cx="${-a}" cy="${-b}" r="4" fill="#45280e"/>
    <circle r="29" fill="${d.own?'#221b18':'#47433b'}" stroke="${d.id===selected?'#fff6aa':d.own?'#f4c05f':'#776044'}" stroke-width="${d.id===selected?6:3}"/>
    <g transform="translate(-20 -20)" opacity="${d.own?1:.62}">${art[d.good]}</g></g>`;
  }).join('')}</svg>`;
}

export function mountEstates(s,lang,pause,render,marketPanel=null){
 const zh=lang==='zh',T=(en,cn)=>zh?cn:en,list=districts(s),c=commission(s);
 const own=list.filter(d=>d.own),first=own.filter(d=>d.good===c.target).sort((a,b)=>b.richness-a.richness)[0]||own[0];
 if(!first)return;
 const name=d=>zh?d.zh:d.en,good=id=>goods[id][+zh];
 const e=s.estates?.owner===s.player?s.estates:null;
 const waiting=e?.pending.length||0,last=e?.receipts?.[0];
 const button=document.createElement('button');
 button.id='estate-open';
 const title=waiting?T('Crews out · advance','已派工 · 推进月份'):last?.lost?T('Cargo lost','采集受阻'):last?T('Harvest report','收获报告'):T('Dispatch · '+c.left+(c.left===1?' month':' months'),'去派工 · 限时 '+c.left+' 个月');
 const note=c.paid?T('Two work sites','可同时派工两处'):T(`${good(c.target)} ${c.done}/12`,`${good(c.target)} ${c.done}/12 批`);
 button.innerHTML=icon(c.target)+`<span><b>${title}</b><small>${note} ${c.paid?'':' · +'+c.reward+' ¤'}</small></span><strong>›</strong>`;
 if(marketPanel)marketPanel.prepend(button);
 else document.querySelector('.map-tools')?.append(button);
 button.onclick=()=>{
  pause();
  let id=first.id,options={teams:3,wage:2,policy:'hire',use:'sell',improve:false};
  const dlg=document.createElement('dialog');
  dlg.className='estate-dialog';dlg.setAttribute('aria-label',T('Production districts','资源产地'));
  document.body.append(dlg);
  dlg.onclose=()=>{dlg.remove();render();document.querySelector('#estate-open')?.focus({preventScroll:true})};
  const choices=(field,entries)=>`<div class="estate-choices">${entries.map(([v,label])=>`<button data-field="${field}" data-value="${v}" aria-pressed="${options[field]===v}">${label}</button>`).join('')}</div>`;
  function paint(){
   const d=list.find(x=>x.id===id),site=e?.sites[id]||{},q=estateQuote(s,id,options),f=s.factions[s.player];
   const region=s.regions.find(r=>r.id===id),stock=d.good==='wine'?site.stock||0:s.markets?.regions?.[id]?.goods[d.good]?.stock||0;
   const receipts=(e?.receipts||[]).map(o=>`${good(o.good||list.find(x=>x.id===o.id)?.good||'wine')} · ${o.lost?T('Interrupted','采集受阻'):o.use==='sell'?T('Net ','净额 ')+signed(o.value-o.cost)+' ¤':T('Stored ','入库 ')+(o.output-(o.overflow||0))}`).join(' / ');
   const warnings={busy:T('Crew already dispatched','此地已派工'),limit:T('Advance a month to return crews','推进月份后工队返回'),workers:T('Raise wages or free up manpower','提高工钱或腾出兵源'),funds:T('Insufficient treasury','国库不足'),siege:T('Under siege','围城中无法开工'),market:T('Storage unavailable','当地无仓库')};
   const keep=d.good==='wine'?T('Feast · 3 wine → +4 loyalty','设宴 · 3 批酒换 4 忠诚'):T('Stock enters the local trade market.','入库后可在当地市场交易。');
   const amount=q?q.value-q.cost:0;
   const high=q&&options.wage<3?estateQuote(s,id,{...options,wage:3}):null;
   const shortage=q&&!q.blocked&&q.hired+q.forced<options.teams;
   const advice=shortage?(high&&high.output>q.output?
     T(`High wages recruit ${high.people-q.people} more workers for ${high.output-q.output} extra batches.`,`改发高薪能多招 ${high.people-q.people} 人，多产 ${high.output-q.output} 批。`):
     T('Reduce crew size or let the district rest.','缩小工队，或换一处产地让这里休整。')):'';
   dlg.innerHTML=`<header><div><small>${T('MERCHANT CONTRACT','商人委托')} · ${c.paid?T('FILLED','已履约'):T(c.left+(c.left===1?' month left':' months left'),'剩余 '+c.left+' 个月')}</small>
    <h2>${c.paid?T('Contract filled','商人已收货'):T('Sell 12 batches of '+good(c.target),'交付 12 批'+good(c.target))}</h2></div>
    <b>${c.done}/12 · +${c.reward} ¤</b><button data-close aria-label="${T('Close','关闭')}">✕</button></header>
    <div class="estate-layout"><section>
    ${atlas(list,id,zh)}
    <p>${T('Gold rings mark your districts. Select a resource.','金圈为己方产地，点选资源查看。')} ${receipts?'◆ '+receipts:''}</p>
    <div class="estate-sites">${own.map(a=>`<button data-site="${a.id}" aria-pressed="${a.id===id}">${icon(a.good)}<span>${name(a)}<small>${good(a.good)} · ${'◆'.repeat(a.richness)}</small></span></button>`).join('')}</div>
    <p>${c.expanded?T('Send two crews per month. Contracts change every three months.','每月可派两队。每三个月更换订单。'):T('Sell to merchants before the deadline to unlock a second crew. One month per trip.','限期内卖给商人，解锁第二支工队。每趟耗时一个月。')}</p>
    </section><section class="estate-order"><h3>${icon(d.good)} ${name(d)} · ${good(d.good)}</h3>
    ${!q?`<p>${T('Outside your control. Capture the district to put crews to work.','尚未控制此地。夺取该战区后可派工。')}</p><p>${T('Richness','丰度')} ${d.richness}/5</p>`:`
    <p>${T('Richness','丰度')} ${d.richness}/5 · ${q.peak?T('Peak season','旺季'):T('Regular season','平季')} · ${T('Loyalty','忠诚')} ${Math.round(region.loyalty)} · ${T('Stock','库存')} ${stock}</p>
    <label>${T('Available manpower','可调兵源')} ${f.manpower} · ${T('Request','计划派遣')} ${options.teams*200} <input type="range" min="1" max="6" value="${options.teams}" aria-label="${T('Teams','工队数量')}"></label>
    <small>${T('Wages per 200 workers','每 200 人月薪')} · ${T('Willing','应募意愿')} ${q.willing}% · ${T('Fatigue','疲劳')} −${site.fatigue||0}%</small>
    ${choices('wage',[[1,T('Low','低薪')+' 1'],[2,T('Fair','常薪')+' 2'],[3,T('High','高薪')+' 3']])}
    ${q.bonded?`<small>${q.republic?T('Republic · civic scrutiny','共和国 · 公民监督'):T('Imperial estates','帝国庄园')}</small>
    ${choices('policy',[['hire',T('Hire','自由雇佣')],['estate',T('Slave labour','奴隶劳役')],['free',T('Free · 9 ¤','解放 · 9 ¤')]])}
    <p>${options.policy==='estate'?T('Forced labour lowers output and increases fatigue. Upkeep 1 per team.','强迫劳作效率低，疲劳更重。每队供养费 1。'):options.policy==='free'?T('Permanent emancipation here. Willingness +14.','永久解放此地奴隶，应募意愿 +14。'):T('Workers return next month. High taxes and fatigue deter volunteers.','雇工占用兵源一个月。重税和疲劳降低意愿。')}</p>`:''}
    ${site.improved?T('Tools upgraded','工具已升级'):`<label><input type="checkbox" data-improve ${options.improve?'checked':''}> ${T('Upgrade tools · 12 ¤ permanently raises yield','改良工具 · 12 ¤ 永久增产')}</label>`}
    ${choices('use',[['sell',T('Sell','出售')+' · '+q.price+' ¤'],['keep',T('Store','入库')]])}
    ${options.use==='keep'?`<p>${keep}</p>`:`<p>${d.good==='wine'&&d.richness===5?(q.fine?T('Fine wine · +1 per batch. Repeated sales lower prices.','佳酿 · 每批多卖 1 ¤。连续出售会压价。'):T('Hire at high wages for fine wine. Repeated sales lower prices.','高薪雇工可酿佳酿，连续出售会压价。')):T('Repeat sales depress local prices. Rest to recover.','连续抛售会压低当地价格，休整可恢复。')}</p>`}
    ${d.good==='wine'&&stock>=3?`<button data-feast ${site.feast===s.year*12+s.month||region.loyalty>=100?'disabled':''}>${keep}</button>`:''}
    <div class="estate-result" aria-live="polite">${advice?'<small>'+advice+'</small>':''}<b>${T('Hired','雇到')} ${q.people}${q.forced?T(' · forced ',' · 强征 ')+q.forced*200:''} → ${q.output} ${T('batches','批')} · ${T('Net','净额')} ${signed(amount)} ¤</b>
    <small>${T('Pay now','现付')} ${q.cost}/${f.treasury} ¤ · ${T('Next month','下月')} +${q.value} ¤</small>
    <small>${T('Loyalty','忠诚')} ${signed(q.loyalty)} · ${T('Legitimacy','合法性')} ${signed(q.legitimacy)}</small></div>
    <button data-work ${q.blocked?'disabled':''}>${warnings[q.blocked]||T('Dispatch crew →','派工 →')}</button>`}
    </section></div>`;
  }
  dlg.onclick=ev=>{
   const b=ev.target.closest('button,[data-site]');if(!b)return;
   const a=b.dataset;
   if('close' in a)return dlg.close();
   if('work' in a&&dispatchWorkers(s,id,options))return dlg.close();
   if('feast' in a&&useWine(s,id))return dlg.close();
   if(a.site){id=a.site;options.policy='hire';options.improve=false}
   if(a.field)options[a.field]=a.field==='wage'?Number(a.value):a.value;
   paint();
   if(a.field)dlg.querySelector(`[data-field="${a.field}"][aria-pressed="true"]`)?.focus({preventScroll:true});
  };
  dlg.onkeydown=ev=>{
   ev.stopPropagation();
   if(ev.target.matches('g[data-site]')&&['Enter',' '].includes(ev.key)){ev.preventDefault();id=ev.target.dataset.site;options.policy='hire';options.improve=false;paint()}
  };
  dlg.onchange=ev=>{
   if(ev.target.type==='range')options.teams=Number(ev.target.value);
   else options.improve=ev.target.checked;
   paint();dlg.querySelector('input[type="'+ev.target.type+'"]')?.focus({preventScroll:true});
  };
  paint();dlg.showModal();
 };
}
