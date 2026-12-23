import {OFFICE_TYPES,initializeOffices,officeCandidates,governorPromotions,promoteGovernor,appointOffice,dismissOffice} from '../office-system.js?v=world-main-merge-1';
import {CHARACTER_CATALOG} from '../characters.js?v=world-main-merge-1';

const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={finance:['Finance officer','财务专员'],supply:['Supply officer','粮秣专员'],administration:['Administration officer','政务专员']};
const hanLabels={finance:['Han court finance officer','汉廷财务官'],supply:['Han court supply officer','汉廷粮秣官'],administration:['Han court administrator','汉廷政务官']};
const effects={finance:['+2 treasury each month','每月国库 +2'],supply:['+2 food each month','每月粮食 +2'],administration:['+1 stability each quarter','每季度稳定度 +1']};

export function renderOffices({panel,state,language,refresh}){
 const zh=language==='zh',idx=zh?1:0,faction=state.player,posts=initializeOffices(state)[faction],box=document.createElement('section');box.className='mission-box';
 const transfers=new Map(governorPromotions(state).map(post=>[post.id,{...post,place:state.regions.find(r=>r.id===post.theater).name[idx]}]));
 const name=id=>state.world.dynasties?.catalog?.[id]?.name[idx]||CHARACTER_CATALOG[id]?.name[idx];
 function candidateLabel(id){
  const post=transfers.get(id);
  if(!post)return name(id);
  return zh?`${name(id)} · 从${post.place}调任（任职${post.months}个月）`:`${name(id)} · Transfer from ${post.place} (${post.months} months)`;
 }
 box.innerHTML=`<h3>${faction==='han'?(zh?'西汉朝廷任命':'WESTERN HAN COURT ASSIGNMENTS'):(zh?'行政任命':'ADMINISTRATIVE ASSIGNMENTS')}</h3><p>${zh?'游戏中的职务，并非历史官职。任命或更换消耗5国库，解除免费。需要可确认年满25岁、忠诚至少40、能够履职且未指挥军队的己方人物；年龄未知或范围跨越25岁时不能任命。一人只能担任一个职务，任职期间不能独立旅行；不再符合条件时会在下次月度经济结算前卸任。':'Simulated assignments, not historical offices. Appointment or replacement costs 5 treasury; dismissal is free. A capable friendly person must be confirmed at least 25 years old and needs at least 40 loyalty, no army command and no other assignment; officeholders cannot travel independently. An ineligible person leaves the assignment before the next monthly economy.'}</p>`+OFFICE_TYPES.map(office=>{
  const current=posts[office],candidates=[...officeCandidates(state,faction,office),...transfers.keys()];
  return `<div class="office-row"><strong>${escape((faction==='han'?hanLabels:labels)[office][idx])} · ${escape(effects[office][idx])}</strong><p>${zh?'当前':'Current'}: ${escape(name(current)||(zh?'空缺':'Vacant'))}</p><label>${zh?'人选':'Candidate'} <select data-office-choice="${office}">${candidates.length?candidates.map(id=>`<option value="${escape(id)}" ${id===current?'selected':''}>${escape(candidateLabel(id))}</option>`).join(''):`<option value="">${zh?'没有合适人选':'No eligible person'}</option>`}</select></label><button data-office-appoint="${office}" ${candidates.length?'':'disabled'}>${zh?'任命或更换':'APPOINT OR REPLACE'}</button><button data-office-dismiss="${office}" ${current?'':'disabled'}>${zh?'解除':'DISMISS'}</button></div>`;
 }).join('')+`<div id="office-feedback" role="status"></div>`;
 panel.append(box);
 box.querySelectorAll('[data-office-appoint]').forEach(button=>button.onclick=()=>{
  const office=button.dataset.officeAppoint,id=box.querySelector(`[data-office-choice="${office}"]`).value,out=box.querySelector('#office-feedback');
  const post=transfers.get(id),previous=posts[office];
  out.textContent=(zh?'确认任命，费用5国库：':'Confirm appointment, cost 5 treasury: ')+(candidateLabel(id)||'')+' ';
  if(post){
   out.textContent+=zh?`${post.place}将空缺，失去每季度 1 点忠诚加成。`:`${post.place} will lose its administrator and the quarterly loyalty bonus. `;
   if(previous)out.textContent+=zh?`${name(previous)}将被免职。`:`${name(previous)} will be dismissed. `;
  }
  const confirm=document.createElement('button');confirm.textContent=zh?'确认':'CONFIRM';out.append(confirm);
  confirm.onclick=()=>{const result=post?promoteGovernor(state,office,id,post.theater):appointOffice(state,office,id);
   if(result.ok)return refresh();
   if(result.reason==='postponed'||result.reason==='rejected'){
    out.textContent=result.reason==='postponed'?(zh?'申请暂缓中。':'Application postponed.'):(zh?'本年度已驳回申请。':'Application rejected for this year.');
    return;
   }
   out.textContent=zh?'无法任命：检查人选、当前职务和国库。':'Unavailable: check eligibility, existing assignment and treasury.'};
 });
 box.querySelectorAll('[data-office-dismiss]').forEach(button=>button.onclick=()=>{
  const office=button.dataset.officeDismiss,out=box.querySelector('#office-feedback');out.textContent=zh?'确认解除该任命？':'Confirm dismissal? ';const confirm=document.createElement('button');confirm.textContent=zh?'确认':'CONFIRM';out.append(confirm);confirm.onclick=()=>{if(dismissOffice(state,office).ok)refresh();else out.textContent=zh?'该职务已空缺。':'The assignment is already vacant.'};
 });
}
