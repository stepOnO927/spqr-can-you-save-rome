import {personTravelChoices,startPersonTravel} from './personal-diplomacy.js?v=world-main-merge-1';

// Shared by the campaign dossier and the atlas. The displayed quote must
// still match every step of the trip when the player confirms.
export function bindJourneyPreview({s,id,zh,destination,purposeField,out,preview,refresh,getState=()=>s}){
  if(!preview)return;
  destination.onchange=purposeField.onchange=()=>out.replaceChildren();
  preview.onclick=()=>{
   const dest=destination.value,purpose=purposeField.value;
   const choices=personTravelChoices(s,id,dest,purpose);
   out.replaceChildren();
   if(!choices.length){
    out.textContent=zh?'无法出行，请检查人物位置、健康和边境许可。':'Check the traveler’s location, health and border access.';
    return;
   }
   const place=key=>s.regions.find(r=>r.id===key).name[zh?1:0];
   const fare=p=>zh?p.months+' 个月 · '+p.cost+' 金':p.months+' months · '+p.cost+' gold';
   let selection;
   if(choices.length>1){
    const label=document.createElement('label');
    label.textContent=zh?'选择路线 ':'Choose route ';
    selection=document.createElement('select');
    selection.className='person-route';
    choices.forEach((p,index)=>{
     const option=document.createElement('option');
     option.value=String(index);
     option.textContent=(index===0?(zh?'最快':'Fastest'):index===choices.length-1?(zh?'最省钱':'Cheapest'):(zh?'较省钱':'Lower fare'))+
      ' · '+fare(p)+(p.affordable?'':(zh?' · 余额不足':' · Short of funds'));
     selection.append(option);
    });
    selection.value=String(Math.max(0,choices.findIndex(p=>p.affordable)));
    label.append(selection);out.append(label);
   }
   const details=document.createElement('span'),confirm=document.createElement('button');
   confirm.type='button';
   confirm.textContent=zh?'确认出发':'CONFIRM DEPARTURE';
   const renderQuote=()=>{
    const p=choices[Number(selection?.value||0)];
    const stops=p.legs.map(leg=>(leg.sea?(zh?' ⇢ 海路 ⇢ ':' ⇢ sea ⇢ '):' → ')+place(leg.to));
    const line=zh?'预计 '+p.months+' 个月，费用 '+p.cost+' 金。':'Estimated '+p.months+' months; cost '+p.cost+' gold. ';
    const caution=p.unconfirmed.length?(zh?' 控制方待核实，抵达时复查。':' Control unconfirmed. Access will be checked on arrival.'):'';
    details.style.display='block';
    details.style.overflowWrap='anywhere';
    details.textContent=line+place(s.world.characters[id].location)+stops.join('')+caution+
     (p.affordable?'':(zh?' 国库不足。':' Insufficient funds.'));
    confirm.disabled=!p.affordable;
    confirm.onclick=()=>{
     if(getState()===s&&destination.value===dest&&purposeField.value===purpose&&
        startPersonTravel(s,id,dest,{purpose,maxFare:p.cost,expected:p}).ok){refresh();return}
     out.textContent=zh?'出行条件已变化，请重新查看行程。':'Travel conditions have changed. Preview the journey again.';
    };
   };
   if(selection)selection.onchange=renderQuote;
   out.append(details,confirm);renderQuote();
  };
}
