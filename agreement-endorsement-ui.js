import {agreementEndorsers,endorseableTypes} from './agreement-endorsement.js';
import {AGREEMENT_TYPES} from './agreements.js?v=world-main-merge-1';
import {sendAgreementProposal} from './agreement-negotiations.js?v=world-main-merge-1';
import {campaignDate} from './campaign-date.js?v=world-main-merge-1';

function option(value,text){
 const o=document.createElement('option');o.value=value;o.textContent=text;return o;
}

// The options use only our own record of attendance. The other court's
// decision, and whether it still credits a visit, travel back by courier.
export function signatureChoice(state,target,type,language){
 const rows=agreementEndorsers(state,state.player,target,type);
 if(!rows.length)return null;
 const zh=language==='zh',label=document.createElement('label'),select=document.createElement('select');
 label.className='agreement-signature';
 label.append(document.createTextNode(zh?'具名联署 · 十年内赴约记录 ':'Co-signature · visits in the last decade '));
 if(type==='restitution')select.dataset.restitutionEndorser='';
 else select.dataset.agreementEndorser='';
 select.append(option('',zh?'仅寄公函':'No co-signer'));
 for(const row of rows){
  const last=campaignDate(row.last.month,row.last.year,language);
  select.append(option(row.id,zh?row.name[1]+' · '+row.visits.length+' 次 · 最近于 '+last:row.name[0]+' · '+row.visits.length+(row.visits.length===1?' visit · latest ':' visits · latest ')+last));
 }
 const note=document.createElement('small');
 note.textContent=zh?' 联署另付 1 金。最近三年须有赴约，最多计三次。对方认可的守信者更有说服力，仍可能遭拒。':' A signature costs 1 extra treasury. One visit within three years is required. Up to three visits count. A local reputation for reliability helps but cannot guarantee approval.';
 if(type==='restitution')note.textContent+=zh?' 仅交战对手收到联署。对方会按自己的赴约记录核实，其他归属方独立决定。':' Only the enemy sees the co-signature and checks its own records. Other claimants decide independently.';
 label.append(select,note);
 return {label,select};
}

export function renderEndorsedProposals({panel,state,language,target,refresh}){
 const zh=language==='zh',actor=state.player;
 const pending=state.world.agreementLetters?.find(x=>x.actor===actor&&x.target===target&&x.status==='pending');
 if(pending){
  if(Array.isArray(pending.endorsement?.name)){
   const note=document.createElement('p');note.className='battle-note';
   note.textContent=(zh?'联署提议等待回信 · ':'Co-signed proposal awaiting reply · ')+pending.endorsement.name[zh?1:0];
   panel.append(note);
  }
  return;
 }
 const choice=signatureChoice(state,target,'trade',language);
 if(!choice)return;
 const box=document.createElement('section'),title=document.createElement('strong'),type=document.createElement('select');
 box.className='rule-block';title.textContent=zh?'外交公函':'Diplomatic proposal';
 type.setAttribute('aria-label',zh?'公函条款':'Proposed agreement');
 const labels={trade:['Trade','贸易'],military_access:['Mutual military access · all theaters','双向军事通行 · 全部战区'],intelligence:['Intelligence sharing','情报共享']};
 for(const key of endorseableTypes)type.append(option(key,labels[key][zh?1:0]));
 const send=document.createElement('button'),feedback=document.createElement('p');
 send.type='button';send.dataset.sendEndorsed='';feedback.setAttribute('role','status');
 function quote(){
  const cost=choice.select.value?3:2,fee=AGREEMENT_TYPES[type.value].cost;
  send.textContent=zh?'寄出 · '+cost+' 金':'Send · '+cost+' treasury';
  feedback.textContent=zh?'约 4 个月往返，达成协议再付 '+fee+' 金。信件可能遗失。':'Allow four months for a reply. Pay '+fee+' more on ratification. Letters may be lost.';
 }
 choice.select.onchange=type.onchange=quote;quote();
 send.onclick=()=>{
  const result=sendAgreementProposal(state,actor,target,type.value,{endorser:choice.select.value||null});
  if(result.ok){refresh();return}
  feedback.textContent=result.reason==='treasury'?(zh?'请备足寄信与缔约开支。':'Reserve both postage and ratification costs.'):(zh?'未寄出，请核对既有协定、外交限制和联署人状态。':'Unable to send. Check existing treaties, restrictions and signer availability.');
 };
 box.append(title,type,choice.label,send,feedback);panel.append(box);
}
