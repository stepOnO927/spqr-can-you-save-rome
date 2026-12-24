import {marketHireQuote,inviteMarketClerk} from '../local-market-hire.js';
import {localRulerPortraitUrl} from '../local-ruler-portrait.js';

export function renderMarketHire({state,entity,actor,language,panel,refresh,onShowCharacter}){
 const zh=language==='zh',id=entity.id,quote=marketHireQuote(state,id,actor);
 if(quote.reason==='unknown')return;
 const book=entity.marketHire;
 const row=document.createElement('section');
 row.dataset.marketHire=quote.reason||'ready';
 const title=document.createElement('h4');
 title.textContent=zh?'地方举荐 · 市吏':'LOCAL NOMINATION · MARKET CLERK';
 row.append(title);
 const note=text=>{const p=document.createElement('p');p.textContent=text;row.append(p)};
 const button=(label,handler)=>{
  const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=handler;
  row.append(b);
 };
 const label=zh?1:0;
 if(quote.reason==='recruited'){
  const person=state.world.characters[quote.personId];
  if(!person||person.faction!==actor)return;
  note(zh?book.clerk.name[1]+'曾受地方举荐。地方官员和领土归属不受影响。':
   book.clerk.name[0]+' was nominated here. Local offices and sovereignty are unchanged.');
  if(onShowCharacter)button(zh?'查看人物':'VIEW CHARACTER',()=>onShowCharacter(quote.personId));
 }else if(quote.ok){
  const portrait=document.createElement('img');portrait.alt='';portrait.width=42;portrait.height=49;
  portrait.src=localRulerPortraitUrl('clerk:'+id+':'+book.clerk.seed);
  row.append(portrait);
  const c=quote.clerk,age=state.year-c.birthYear;
  note(zh?`${c.name[1]}（虚构）· ${age} 岁 · 才干 ${c.skill}/5。议事会可能拒绝，途中须维持贸易与通行。护送费不退。`:
   `${c.name[0]} (fictional) · Age ${age} · Aptitude ${c.skill}/5. The council may decline. Maintain trade and passage during travel. Escort fees are spent either way.`);
  if(quote.route.length>1)note(quote.route.map(id=>state.regions.find(r=>r.id===id).name[label]).join(' → '));
  button(zh?`邀请市吏 · ${quote.cost} 金 · ${quote.months} 个月`:`INVITE CLERK · ${quote.cost} TREASURY · ${quote.months} MONTHS`,()=>{
   inviteMarketClerk(state,id,actor);refresh();
  });
 }else{
  const messages={
   trade:['Negotiate a trade compact, complete a grain delivery and obtain local passage or protection.','先签贸易协定并完成粮食交割，再取得地方通行或保护关系。'],
   delivery:['Await a paid quarterly grain delivery. The community must have surplus food.','等待一笔季度粮食交割。当地须有余粮，本方须能付款。'],
   passage:['Grain received. Negotiate local passage or protection to send an escort.','粮食已交割。请商谈地方通行或保护关系，再派护卫。'],
   route:['No known civilian return route.','目前没有已知的民用返程路线。'],
   expiring:['The agreements must cover the entire journey.','协定须在护送结束时仍然有效。'],
   travel:[`Escort dispatched. Reply in ${quote.remaining} months.`,`已派护卫，尚需 ${quote.remaining} 个月收到答复。`],
   cooldown:[`Try again in ${quote.remaining} months.`,`${quote.remaining} 个月后可再次邀请。`],
   resources:[`The escort requires ${quote.cost} treasury.`,`护送需要 ${quote.cost} 金。`],
   unavailable:['No clerk is available for another nomination.','目前没有可以举荐的市吏。']
  };
  if(quote.reason==='cooldown')note(book.replies[actor].outcome==='refused'?(zh?'议事会拒绝举荐。':'The council declined.'):(zh?'护送途中受阻。':'The journey was interrupted.'));
  note(messages[quote.reason][label]);
 }
 panel.append(row);
}
