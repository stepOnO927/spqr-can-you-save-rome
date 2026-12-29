import {neighborIntroductionDestinations,quoteNeighborIntroduction,requestNeighborIntroduction} from '../neighbor-introductions.js';
import {localDiscoveryLevel} from '../local-discovery.js?v=world-main-merge-1';

export function renderNeighborIntroduction({state,sourceId,actor,language,panel,refresh}){
 if(localDiscoveryLevel(state,actor,sourceId)<3)return;
 const targets=neighborIntroductionDestinations(state,sourceId).map(id=>state.regions.find(region=>region.id===id)).filter(Boolean);
 if(!targets.length)return;
 const zh=language==='zh',box=document.createElement('section');box.className='mission-box';box.id='neighbor-introduction';
 const title=document.createElement('strong');title.textContent=zh?'邻近引荐':'NEIGHBOR INTRODUCTION';
 const description=document.createElement('p');description.textContent=zh?'已建立联系的地方宫廷可花费5国库，用约两个月引荐一个相邻陆路战区的社群。消息只涉及一处地点，通行与地方权力会在抵达时重新核实。':'A local court with an established relationship can introduce one community in an adjacent land theater for 5 treasury and about two months. Passage and local authority are checked again on arrival.';
 const label=document.createElement('label');label.textContent=zh?'目标战区 ':'Target theater ';
 const select=document.createElement('select');select.id='neighbor-introduction-destination';
 for(const target of targets){const option=document.createElement('option');option.value=target.id;option.textContent=target.name[zh?1:0];select.append(option)}label.append(select);
 const quoteText=document.createElement('p');quoteText.id='neighbor-introduction-quote';
 const button=document.createElement('button');button.id='neighbor-introduction-send';button.type='button';button.textContent=zh?'请求引荐':'REQUEST INTRODUCTION';
 const feedback=document.createElement('div');feedback.id='neighbor-introduction-feedback';feedback.setAttribute('role','status');
 box.append(title,description,label,quoteText,button,feedback);panel.append(box);
 const update=()=>{const quote=quoteNeighborIntroduction(state,sourceId,select.value,actor);button.disabled=!quote.ok;quoteText.textContent=quote.ok?(zh?'费用5国库，约两个月；一次最多获知一个地方社群。':'Costs 5 treasury and about two months; at most one local community is introduced.'):({contact:zh?'需要已确认的地方联系及有效通行、贸易或附属关系。':'Requires an identified court and active access, trade or subject ties.',access:zh?'现有边境报告不允许民用通行。':'Current border reports do not allow civilian passage.',treasury:zh?'国库不足。':'Insufficient treasury.',pending:zh?'这条引荐已在途中。':'This introduction is already pending.',capacity:zh?'已有两项引荐在途。':'Two introductions are already pending.'}[quote.reason]||(zh?'目前无法请求引荐。':'Introduction unavailable.'));
  if(quote.guided)quoteText.textContent+=zh?' 优先核实这个据点的向导在过去一年带回的线索。':' The court will first try to verify a recent lead from this post’s guide.';
  feedback.replaceChildren()};
 select.onchange=update;update();
 button.onclick=()=>{const quote=quoteNeighborIntroduction(state,sourceId,select.value,actor);if(!quote.ok){update();return}feedback.textContent=zh?'确认花费5国库？':'Confirm spending 5 treasury?';const confirm=document.createElement('button');confirm.type='button';confirm.textContent=zh?'确认请求':'CONFIRM REQUEST';feedback.append(confirm);confirm.onclick=()=>{const result=requestNeighborIntroduction(state,sourceId,select.value,actor);if(result.ok)refresh();else update()}};
}
