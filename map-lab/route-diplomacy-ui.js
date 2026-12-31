import {FACTIONS} from '../data.js?v=world-main-merge-1';
import {campaignDate} from '../campaign-date.js?v=world-main-merge-1';
import {routeDiplomacy,passageTerms,requestRoutePassage,routeScoutQuote,investigateRouteStop} from '../route-diplomacy.js';

const make=(tag,text,cls)=>{
 const node=document.createElement(tag);
 if(text)node.textContent=text;
 if(cls)node.className=cls;
 return node;
};

export function appendRouteDiplomacy(row,{state,army,route,name,language,getState,onDispatch}){
 const quote=routeDiplomacy(state,army.id,route);
 if(!quote?.stops.length)return;
 const zh=language==='zh',pick=(en,cn)=>zh?cn:en;
 const panel=make('details','','route-diplomacy');
 const title=pick('Passage & scouting','通行与侦察');
 panel.append(make('summary',title+' · '+quote.requests.length+pick(' courts to consult',' 方需交涉')));
 const feedback=make('p','','route-response');
 feedback.setAttribute('role','status');
 const problem=reason=>({
  pending:pick('A proposal to this court is still pending.','已有寄往该方的提议，正在等待回信。'),
  scouting:pick('A traveler is already investigating.','商旅已出发，正在调查。'),
  route:pick('No known route for a traveler.','商旅没有已知可行路线。'),
  scope:pick('Select at least one theater.','请至少选择一个战区。'),
  compensation:pick('Offer a whole number from 0 to 20.','补偿须为 0 至 20 的整数。'),
  existing:pick('A permit is already on file. Check its scope and expiry before reapplying.','已有通行文书，请核对范围和期限，失效后再申请。'),
  abandoned:pick('Talks for this territory are suspended.','该地的通行谈判暂时中止。'),
  treasury:pick('Insufficient treasury.','国库不足。'),
  neutrality:pick('An existing neutrality pledge prevents this request.','中立承诺限制了本次申请。'),
  autonomy:pick('Your overlord restricts negotiations.','宗主限制了对外交涉。'),
  changed:pick('The itinerary or report changed. Compare routes again.','路线或情报已变化，请重新比较路线。')
 }[reason]||pick('This request is unavailable under current diplomatic conditions.','目前的外交条件不允许这项申请。'));
 const checks=[];
 const run=action=>{
  const result=getState()===state?action():{ok:false,reason:'changed'};
  feedback.textContent=result.ok?
   pick('Dispatched for '+result.cost+' gold. A reply may take '+result.months+' months or be lost. No march was ordered.',
    '已支付 '+result.cost+' 金派出，约 '+result.months+' 个月后可能收到回报，也可能失联。军队仍待命。'):problem(result.reason);
  if(result.ok)onDispatch?.(result);
  for(const update of checks)update();
 };
 const build=()=>{
  panel.append(make('p',pick('Use dated reports to request one-way passage for your army. If another court holds a stop, investigate or omit it. Recheck access after the reply.',
    '按已收到的报告为我方申请单向通行。若怀疑沿途易主，可先调查或取消勾选。收到回信后请重新核对通行权。')));
  for(const {target,territories} of quote.requests){
   const box=make('fieldset');box.dataset.court=target;
   box.append(make('legend',FACTIONS[target]?.name?.[zh?1:0]||target));
   const chosen=territories.map(id=>{
    const label=make('label'),input=make('input');
    input.type='checkbox';input.value=id;input.checked=true;
    label.append(input,document.createTextNode(name(id)));box.append(label);
    return input;
   });
   const amount=make('input'),offer=make('label',pick('Compensation (0–20 gold) ','补偿（0–20 金）'));
   Object.assign(amount,{type:'number',min:'0',max:'20',step:'1',value:'0'});
   offer.append(amount);box.append(offer);
   const terms=make('p'),button=make('button',pick('REQUEST PASSAGE','申请通行'),'route-letter');
   button.type='button';
   const selected=()=>chosen.filter(c=>c.checked).map(c=>c.value);
   const update=()=>{
    const q=passageTerms(state,quote,target,selected(),amount.valueAsNumber);
    button.disabled=!q.ok;
    const costs=q.fee===undefined?'':pick(q.postage+' gold now, '+q.fee+' more if signed. Term '+q.duration+' months. ',
     '现付邮资 '+q.postage+' 金，签订后另付 '+q.fee+' 金，有效期 '+q.duration+' 个月。');
    terms.textContent=costs+(q.ok?'':problem(q.reason));
   };
   box.oninput=update;checks.push(update);update();
   button.onclick=()=>run(()=>requestRoutePassage(state,quote,target,selected(),amount.valueAsNumber));
   box.append(terms,button);panel.append(box);
  }
  panel.append(feedback,make('strong',pick('Control reports','控制权报告')));
  for(const stop of quote.stops){
   const entry=make('div','','route-observation'),id=stop.id;
   const source=stop.owner?(FACTIONS[stop.owner]?.short?.[zh?1:0]||stop.owner)+' · '+campaignDate(stop.month,stop.year,language):pick('Unknown','未知');
   const button=make('button');button.type='button';button.dataset.investigate=id;
   const field=make('button'),note=make('small');
   field.type='button';field.dataset.fieldScout=id;
   const update=()=>{
    const q=routeScoutQuote(state,id);
    button.disabled=!q.ok;
    button.textContent=q.ok?pick('Investigate · '+q.cost+' gold · '+q.months+' months','派商旅 · '+q.cost+' 金 · '+q.months+' 个月'):problem(q.reason);
    button.onclick=()=>run(()=>investigateRouteStop(state,quote,id,q));
    const offer=id===quote.nodes[1]&&routeScoutQuote(state,id,army.id);
    const pending=state.controlScouts?.find(op=>op.status==='pending'&&op.actor===state.player&&op.region===id&&op.fieldArmyId===army.id);
    field.hidden=!offer?.fieldArmyId;
    field.disabled=!offer?.ok;
    if(!field.hidden){
     field.textContent=pick('Hire at camp · '+offer.cost+' gold · '+offer.months+' months','驻地雇商旅 · '+offer.cost+' 金 · '+offer.months+' 个月');
     field.onclick=()=>run(()=>investigateRouteStop(state,quote,id,offer));
    }
    const snow=offer?.reason==='snow';
    note.hidden=field.hidden&&!pending&&!snow;
    note.textContent=snow?pick('Camp trip unavailable. Snow blocks the outward or return crossing.','驻地调查暂不可用，去程或返程将遇封山。'):(pending?pick('Camp report pending · '+pending.remaining+' months. ','驻地调查剩余 '+pending.remaining+' 个月。'):'')+
     pick('The traveler must find this army here on return. A closed commercial border can stop the trip.',
      '商旅返回时须在原地找到这支部队。商路封闭也会导致失联。');
   };
   entry.append(make('div',name(id)+' · '+source),button,field,note);panel.append(entry);
   checks.push(update);update();
  }
 };
 panel.ontoggle=()=>{
  if(!panel.open)return;
  if(!checks.length)build();
  else for(const update of checks)update();
 };
 row.append(panel);
}
