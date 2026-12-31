import {sendInquiry,inquiryCost,inquiryDuration,supportsCourtInquiry,hasPendingInquiry} from './engine.js?v=world-main-merge-1';
import {eligibleTitleAssets} from './peace-titles.js';
import {peaceOfferRegions,peaceTermsText,peaceWarIsCurrent,proposedTitleText} from './peace-terms.js?v=world-main-merge-1';
import {FACTIONS} from './data.js?v=world-main-merge-1';
import {campaignDate} from './campaign-date.js?v=world-main-merge-1';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderPeaceProposal({panel,state,language,target=null,refresh}){
 const actor=state.player,zh=language==='zh',enemies=[...new Set(state.wars.filter(w=>w.includes(actor)).flatMap(w=>w.filter(id=>id!==actor&&supportsCourtInquiry(id)&&(!target||id===target))))];
 if(!enemies.length)return;
 const name=id=>FACTIONS[id]?.short?.[zh?1:0]||id,box=document.createElement('section');box.className='rule-block';box.dataset.peaceProposal='';
 const records=(state.inquiries||[]).filter(x=>x.actor===actor&&x.subject==='peace'&&(!target||x.target===target)).slice(0,4);
 box.innerHTML=`<h3>${zh?'议和与领土条款':'PEACE AND TERRITORIAL TERMS'}</h3><p>${zh?'可让出一个相邻战区换取和平，也可请求对方承认一处已控制地点的法理归属。主城和最后一个战区不能让出。提议不保证获接受；书信可能遗失或遭拒，接受书送达且条款仍有效时才会停战并移交。':'Offer one frontier theater or request title to a place you already hold. Keep your command core and last theater. Letters may be lost or refused. A valid acceptance must arrive before the treaty takes effect.'}</p><label>${zh?'交战对象':'Opponent'} <select data-peace-target>${enemies.map(id=>`<option value="${esc(id)}">${esc(name(id))}</option>`).join('')}</select></label> <label>${zh?'领土条款':'Territorial term'} <select data-peace-region></select></label><p data-peace-quote></p><button data-peace-send></button><p data-peace-feedback role="status"></p>${records.map(x=>`<p>${esc(name(x.target))} · ${campaignDate(x.sentMonth,x.sentYear,language)} · ${esc(x.status==='pending'||x.status==='awaiting_decision'?(zh?'等待回信':'Awaiting reply'):x.status==='refused'?(zh?'议和遭拒':'Declined'):x.status==='no_reply'?(zh?'未收到回信':'No reply received'):x.peaceSettlement==='concluded'?(zh?'和平协议已生效':'Settlement concluded'):(zh?'收到答复，协议未生效':'Reply received; settlement not concluded'))}<br>${esc(x.titleAsset?proposedTitleText(state,x.titleAsset,language):peaceTermsText(x,language))}</p>`).join('')}`;
 panel.append(box);
 for(const record of records.filter(x=>!peaceWarIsCurrent(state,x))){const note=document.createElement('p');note.textContent=zh?`${name(record.target)}：此提议属于已结束的战争，不适用于当前冲突。`:`${name(record.target)}: this offer belongs to an ended war and cannot settle the current conflict.`;box.append(note)}
 const opponent=box.querySelector('[data-peace-target]'),region=box.querySelector('[data-peace-region]'),button=box.querySelector('[data-peace-send]'),feedback=box.querySelector('[data-peace-feedback]'),fee=inquiryCost(state,actor);
 const demands=new Map();
 const quote=()=>{
  delete button.dataset.confirmed;button.textContent=zh?`寄出议和提议 · ${fee}国库`:`Send peace offer · ${fee} treasury`;feedback.textContent='';
  const pending=hasPendingInquiry(state,actor,opponent.value);
  button.disabled=pending||state.factions[actor].treasury<fee;
  button.title=pending?(zh?'已有寄往该方的待回复信件。':'A letter to this court is already pending.'):state.factions[actor].treasury<fee?(zh?'国库不足。':'Insufficient treasury.'):'';
  box.querySelector('[data-peace-quote]').textContent=(zh?`往返预计${inquiryDuration(opponent.value)}个月。`:`Estimated round trip: ${inquiryDuration(opponent.value)} months. `)+(demands.has(region.value)?proposedTitleText(state,demands.get(region.value),language):region.value?(zh?'移交后将失去该战区的税粮和兵源；驻军不会自动转移或改换阵营。':'Transfer removes that theater’s taxes, food and recruits; armies do not teleport or change factions.'):(zh?'维持现有控制，不涉及领土移交。':'Current control is retained without a territorial transfer.'));
 };
 const options=()=>{
  demands.clear();
  region.innerHTML=`<option value="">${zh?'维持现有控制':'Retain current control'}</option>`+peaceOfferRegions(state,actor,opponent.value).map(r=>`<option value="${esc(r.id)}">${zh?'让出':'Offer'} · ${esc(r.name[zh?1:0])}</option>`).join('');
  for(const {kind,id,name} of eligibleTitleAssets(state,actor,opponent.value)){
   const value='title:'+kind+':'+id;
   demands.set(value,{kind,id});
   region.add(new Option((zh?'请求承认':'Request title')+' · '+name[zh?1:0]+' · '+(kind==='local'?(zh?'城镇':'town'):(zh?'战区':'theater')),value));
  }
  quote();
 };
 opponent.onchange=options;region.onchange=quote;options();
 button.onclick=()=>{
  if(!button.dataset.confirmed){button.dataset.confirmed='true';button.textContent=zh?`确认向${name(opponent.value)}寄出条款 · ${fee}国库`:`Confirm terms to ${name(opponent.value)} · ${fee} treasury`;feedback.textContent=demands.has(region.value)?proposedTitleText(state,demands.get(region.value),language):region.value?(zh?'你将提出让出所选战区；收到有效接受前仍由本方控制。':'You are offering the selected theater; it remains yours until a valid acceptance arrives.'):(zh?'这是一封议和提议，寄出后战争不会立即结束。':'This is a peace offer; sending it does not immediately end the war.');return}
  const result=sendInquiry(state,actor,opponent.value,'peace',demands.has(region.value)?{titleAsset:demands.get(region.value)}:{offerRegion:region.value||null});
  if(result.ok)refresh();else{quote();feedback.textContent=zh?'无法寄出：请检查战区控制、已知边界、资金和待回复信件。':'Cannot send: check control, reported frontier, treasury and pending letters.'}
 };
}
