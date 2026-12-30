import {restitutionPlace,restitutionSites,restitutionQuote,proposeRestitution,answerRestitution,
 townPeaceOutlook,restitutionTerms,signatories,visibleRestitution} from './three-court-settlement.js';
import {FACTIONS} from './data.js?v=world-main-merge-1';
import {signatureChoice} from './agreement-endorsement-ui.js';
import {campaignDate} from './campaign-date.js?v=world-main-merge-1';
import {replyToLetter} from './epistulae.js?v=world-main-merge-1';

function add(parent,tag,label){
 const element=document.createElement(tag);
 if(label!==undefined)element.textContent=label;
 if(tag==='button')element.type='button';
 parent.append(element);
 return element;
}

// A concluded treaty remains readable after peace removes the enemy
// from the war list. File each incoming letter under its sender only.
export function restitutionCorrespondents(state){
 const viewer=state.player;
 const contacts=new Set(state.wars.filter(w=>w.includes(viewer)).map(w=>w.find(id=>id!==viewer)));
 for(const c of state.world?.restitutionConferences||[]){
  if(visibleRestitution(c,viewer))contacts.add(c.proposer===viewer?c.opponent:c.proposer);
 }
 return [...contacts];
}

export function renderRestitutionConference({panel,state,language,target,refresh,fileBySender=false}){
 const me=state.player,zh=language==='zh',lang=zh?1:0;
 const name=id=>FACTIONS[id]?.short?.[lang]||id;
 const term=t=>restitutionPlace(state,t,language)+' → '+name(t.claimant);
 const options=restitutionSites(state,me,target);
 const losses=terms=>{
  let stock=0,freight=0,posts=0;
  for(const t of terms.filter(t=>t.town)){
   const site=state.regions.find(r=>r.id===t.region)?.localEntities?.find(e=>e.id===t.town);
   if(site?.foothold?.owner!==me)continue;
   posts++;stock+=site.foothold.stockFood||0;
   for(const shipment of site.foothold.shipments||[])freight+=shipment.food;
  }
  if(!posts)return '';
  return zh?`生效时将放弃 ${posts} 座军站。目前有 ${stock} 粮在库、${freight} 粮在途，届时余粮不会退还。`:
   `Ratification removes ${posts} depot(s). Stock now: ${stock} food, freight: ${freight}. Remaining supplies are forfeited.`;
 };
 const records=(state.world?.restitutionConferences||[]).filter(c=>
  visibleRestitution(c,me)&&(fileBySender?(c.proposer===me?c.opponent:c.proposer)===target:signatories(c).includes(target))).slice(0,5);
 if(!options.length&&!records.length)return;
 const box=add(panel,'section');
 box.className='rule-block';
 box.id='three-court-restitution-'+target;
 const multi=options.length>1||records.some(c=>c.extraTerms?.length);
 const towns=options.some(x=>x.town)||records.some(c=>restitutionTerms(c).some(t=>t.town));
 const title=towns?(zh?'战区与城镇议和':'DISTRICT AND TOWN PEACE'):multi?(zh?'多方领土归还会议':'FRONTIER PEACE CONFERENCE'):(zh?'三方领土归还会议':'THREE-COURT RESTITUTION');
 add(box,'h3',title+' · '+name(target));
 add(box,'p',zh?'交战对手与每个法理归属方分别收到完整条款。所有同意回信送达后才会同时停战和归还领土。任何一处易手、条款失效或回信遗失，整份和约都不会执行。驻军留在原地。':
  'The enemy and each claimant receive the full treaty. Peace and all transfers require every acceptance to arrive. A lost reply or a change of control voids the settlement. Armies stay in place.');
 if(towns)add(box,'p',zh?'仅归还列名城镇。战区归还不改变其他城镇归属。交还城镇会撤销占领方军站并损失余粮，不授予通行权。':
  'Only named towns change hands. Returning a town closes the occupation depot and forfeits remaining supplies. No passage rights are granted.');
 if(options.length){
  const label=add(box,'label',towns?(zh?'选择归还地点 ':'Place to restore '):(zh?'归还战区 ':'Restore theater '));
  const primary=add(label,'select');
  primary.dataset.restitutionRegion='';
  const extra=options.length>1?add(box,'fieldset'):null;
  if(extra)add(extra,'legend',zh?'一并归还（可选）':'Include in the same treaty');
  const checkboxes=[];
  for(const r of options){
   const text=term(r);
   add(primary,'option',text).value=r.id;
   if(!extra)continue;
   const row=add(extra,'label'),check=add(row,'input');
   check.type='checkbox';check.value=r.id;check.dataset.restitutionExtra=r.id;
   row.append(' '+text);
   checkboxes.push(check);
  }
  const signature=signatureChoice(state,target,'restitution',language);
  if(signature)box.append(signature.label);
  const signer=()=>signature?.select.value||null;
  const summary=add(box,'p'),outlook=add(box,'div'),send=add(box,'button'),feedback=add(box,'p');
  outlook.dataset.restitutionOutlook='';
  outlook.setAttribute('aria-live','polite');
  summary.dataset.restitutionSummary='';
  send.dataset.restitutionSend='';
  feedback.dataset.restitutionFeedback='';
  feedback.setAttribute('role','status');
  const reason=code=>({
   endorser:zh?'联署人已不可用，请重新选择。':'The co-signer is no longer available.',
   treasury:zh?'国库不足，无法支付信使费用。':'Insufficient treasury for the couriers.',
   last_seat:zh?'必须至少保留一个战区。':'Keep at least one theater.',
   hostile_claimants:zh?'归属方之间仍在交战，请调整条款。':'The claimants are at war with each other.',
   pending:zh?'已有一方正在等待另一场会议的结果。':'A participant already has a pending conference.'
  }[code]||(zh?'当前局势已不允许寄出这份和约。':'These terms are no longer available.'));
  const selected=()=>checkboxes.filter(el=>el.checked&&el.value!==primary.value).map(el=>el.value);
  const quote=()=>restitutionQuote(state,me,target,primary.value,selected(),signer());
  let confirmed=null;
  function review(){
   confirmed=null;
   for(const el of checkboxes){
    el.parentElement.hidden=el.value===primary.value;
    if(el.parentElement.hidden)el.checked=false;
   }
   const q=quote(),local=q.terms?.filter(t=>t.town).length||0,places=selected().length+1-local;
   send.disabled=!q.ok;
   outlook.replaceChildren();
   const chosen=new Set([primary.value,...selected()]);
   const sites=options.filter(t=>t.town&&chosen.has(t.id));
   if(sites.length){
    add(outlook,'p',zh?'按现有驻军和税率估算。前值假定补给畅通，后值假定补给中断。抵抗达到 100 且缺少守军时，城镇可能在回信前失守。':
     'Assumes the current garrison and tax rate. Estimates show open and cut supply lines, respectively. At 100 resistance an unguarded town may revert before replies arrive.');
    for(const t of sites){
     const risk=townPeaceOutlook(state,me,t);
     if(!risk)continue;
     const guard=risk.garrison?(zh?'驻军在守':'Garrison present'):risk.relief?(zh?'援军在途，尚未计入':'Reinforcements en route, not counted'):(zh?'缺少驻军':'No garrison');
     const {resistance,months,low,high,deferred}=risk;
     add(outlook,'p',restitutionPlace(state,t,language)+' · '+guard+' · '+(zh?
      `抵抗 ${resistance}，最快 ${months} 个月收齐回信，届时预计 ${low} / ${high}。若等到下一季度再议，补给畅通时预计 ${deferred}。`:
      `Resistance ${resistance}. Earliest replies in ${months} months. Projected resistance ${low} / ${high}. Waiting another quarter with open supply gives ${deferred}.`));
    }
   }
   feedback.textContent=q.ok?'':reason(q.reason);
   summary.textContent=q.ok?(zh?`${places} 个战区${local?' · '+local+' 座城镇':''} · ${q.parties.length-1} 封信 · 共 ${q.fee} 金。每个收信方只需一封信。`:
    `${places} theater(s)${local?' · '+local+' town(s)':''} · ${q.parties.length-1} couriers · ${q.fee} treasury. Each court receives one letter.`):'';
   send.textContent=zh?'寄出归还提议':'Send restitution offer';
  }
  primary.onchange=review;
  if(signature)signature.select.onchange=review;
  for(const check of checkboxes)check.onchange=review;
  review();
  send.onclick=()=>{
   const q=quote();
   if(!q.ok){review();return}
   const risk=losses(q.terms),terms=JSON.stringify([q,risk]);
   if(confirmed!==terms){
    confirmed=terms;
    send.textContent=zh?'确认寄出 · '+q.fee+' 金':'Confirm dispatch · '+q.fee+' treasury';
    feedback.textContent=(q.endorsement?(zh?'联署人 '+q.endorsement.name[1]+'，费用已含 1 金。':'Co-signed by '+q.endorsement.name[0]+'. Fee includes 1 treasury for the signature. '):'')+q.terms.map(term).join(zh?'、':', ')+(zh?'。寄出即付费，送达前不移交。':'. Pay on dispatch. No immediate transfers.')+' '+risk;
    return;
   }
   const result=proposeRestitution(state,me,target,primary.value,selected(),signer());
   if(result.ok)refresh();else review();
  };
 }
 for(const c of records){
  const record=add(box,'article');
  record.dataset.restitutionRecord=c.id;
  add(record,'strong',campaignDate(c.sent.month,c.sent.year,language)+' · '+signatories(c).map(name).join(' / '));
  const list=add(record,'ul');
  for(const t of restitutionTerms(c))add(list,'li',term(t));
  const status={
   pending:zh?'等待独立答复':'Awaiting independent replies',
   concluded:zh?'各方批准，已生效':'All courts ratified',
   refused:zh?'一方拒绝，未生效':'Refused by a court',
   no_reply:zh?'答复未送达，未生效':'Missing replies',
   lapsed:zh?'局势变更，提议失效':'Lapsed after circumstances changed'
  };
  add(record,'p',status[c.status]);
  if(me===c.proposer||me===c.opponent){
   const reply=c.responses[c.opponent];
   const names=[c.issuer&&(zh?'提议人 ':'Proposed by ')+c.issuer.name[lang],
    c.endorsement&&(zh?'联署人 ':'Co-signed by ')+c.endorsement.name[lang],
    c.status==='concluded'&&reply.negotiator&&(zh?'接受方签署人 ':'Accepted by ')+reply.negotiator.name[lang]].filter(Boolean);
   if(names.length){
    add(record,'p',names.join(' · ')).dataset.restitutionSeals='';
    if(c.status==='concluded')add(record,'small',zh?'缔约经历属于参与者本人。任内可能有助于后续谈判，影响会逐渐消退。':'The signers may recall this peace in later talks while in office. Its influence fades over time.');
   }
  }
  if(c.status!=='pending')continue;
  if(c.proposer===me){
   // Never display another court's decision while its reply is sealed.
   for(const id of signatories(c).slice(1)){
    const response=c.responses[id];
    const delivered=response.phase==='done'&&response.decision!=='no_reply';
    const text=delivered?(response.decision==='accept'?(zh?'同意':'Accepted'):(zh?'拒绝':'Refused')):(zh?'尚未收到回信':'Awaiting reply');
    add(record,'div',name(id)+' · '+text);
   }
  }
  const own=c.responses[me];
  if(own?.phase!=='awaiting_decision')continue;
  const out=add(record,'p');
  out.setAttribute('role','status');
  for(const choice of ['accept','refuse']){
   const text=choice==='accept'?(zh?'同意':'ACCEPT'):(zh?'拒绝':'REFUSE');
   const button=add(record,'button',text);
   button.dataset.restitutionAnswer=c.id+':'+choice;
   button.onclick=()=>{
    out.textContent=zh?'确认对整份和约作出答复？':'Confirm this decision on the entire treaty?';
    const confirm=add(out,'button',zh?'确认':'CONFIRM');
    confirm.onclick=()=>{
     const result=own.mailId?replyToLetter(state,own.mailId,choice,{answerRestitution}):answerRestitution(state,c.id,me,choice);
     if(result.ok)refresh();else out.textContent=zh?'此提议已不能答复。':'This proposal can no longer be answered.';
    };
   };
  }
 }
}
