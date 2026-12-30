import {agents,courierRulings,courierFile,COURIER_FEE,harborDossier} from './intelligence-case.js?v=20261213';

export function courierHtml(profile,{t,n,esc,politicsNames}){
 if(harborDossier(profile)?.status!=='closed')return '';
 const f=courierFile(profile),button=(id,label,disabled=false)=>`<button data-courier="${id}" ${disabled?'disabled':''}>${esc(label)}</button>`;
 const date=value=>esc(String(value||'').slice(0,10));
 const head=`<h3>${t('The second receipt','第二张收据')}</h3><p>${t('A fictional follow-up to the harbor inquiry. Two receipts have surfaced for one delivery. Did the courier collect twice?','港口封印案后续，人物与案情均为虚构。一批货出现两张收据，信使是否收了两次钱？')}</p>`;
 const wrap=body=>`<div class="feature-card courier-file">${head}${body}</div>`;
 if(!f)return wrap(`<h4>${t('Spy dossiers · choose one contact','密探档案 · 选择一名联络人')}</h4><div class="petition-choices">${Object.entries(agents).map(([id,a])=>button(id,n(a.name)+' · '+n(a.access))).join('')}</div>`);
 if(!Object.hasOwn(agents,f.first))return '';
 const other=f.first==='clerk'?'boatman':'clerk';
 const note=(id,when)=>`<li><strong>${esc(n(agents[id].name))}</strong> · ${date(when)}<p>${esc(n(agents[id].access))}</p>${esc(n(agents[id].report))}</li>`;
 const evidence=`<ol class="dossier-evidence">${note(f.first,f.startedAt)}${f.comparedAt?note(other,f.comparedAt):''}</ol>`;
 if(f.status==='open'){
  const risk=f.publicInquiry?t('Your earlier allegation is public. A second unsupported charge risks greater damage to your reputation.','上次指控已经公开。再次提出无凭指控会更严重地损害声望。'):'';
  const compare=f.comparedAt?'':button('compare',t('Consult ','另询')+n(agents[other].name)+' · '+COURIER_FEE+t(' Laurels',' 桂冠金币'),profile.coins<COURIER_FEE);
  return wrap(evidence+compare+`<p>${risk}</p><div class="petition-choices">${Object.entries(courierRulings).map(([id,label])=>button(id,n(label))).join('')}</div>`);
 }
 if(f.status!=='closed'||!Object.hasOwn(courierRulings,f.verdict))return '';
 const result=f.verdict==='seal'?t('The sources remain safe. The accounts are still open.','线人安全，但账目尚未查清。'):
 f.verdict==='money'?t('No witness saw a second payment. The charge failed.','无人目击第二次付款，指控无法成立。'):
 f.comparedAt||f.first==='clerk'?t('The dispatch mark led to a copied receipt. The audit corrected the register.','发件记号指向一张誊本，审计后已更正登记。'):t('Without a register entry, the dispatch could not be traced.','没有登记线索，无法追查文书去向。');
 const changes=Object.entries(f.effects||{}).filter(([key,v])=>Object.hasOwn(politicsNames,key)&&Number.isFinite(v)).map(([key,v])=>esc(n(politicsNames[key]))+' '+(v>0?'+':'')+v).join(' · ');
 return `<article class="dossier-record courier-file">${head}${evidence}<strong>${date(f.closedAt)} · ${esc(n(courierRulings[f.verdict]))}</strong><p>${result}</p><p>${changes}</p></article>`;
}
