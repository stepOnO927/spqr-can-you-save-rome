// Keep the original setup controls, validation, transfer and storage handlers.
export function titleScreen(panel,zh,last){
 const get=q=>panel.querySelector(q),pick=q=>get(q).closest('label');
 const start=get('#start-campaign'),quick=get('#quick-start'),slot=get('#slot-choice');
 panel.classList.add('capitol');
 panel.parentElement.classList.add('dusk');
 const main=document.createElement('div');
 main.className='title-stack';
 main.innerHTML=`<div class="era">ROMA <i></i> XLIX A.C.N.</div>
  <div class="gold-type" aria-hidden="true">SPQR</div>
  <div class="motto">${zh?'你能拯救罗马吗？':'CAN YOU SAVE ROME?'}</div>
  <div class="settings-row"></div><div class="start-row"></div><div class="archive-row"></div>`;
 main.querySelector('.settings-row').append(pick('#faction-choice'),pick('#campaign-difficulty'));
 const actions=main.querySelector('.start-row');
 actions.append(start);
 if(quick)actions.append(quick);
 main.querySelector('.archive-row').append(pick('#slot-choice'),get('.setup-saves'));
 if(last&&slot.querySelector('option[value="'+last+'"]')){
  const resume=document.createElement('button');
  resume.className='resume-game';resume.type='button';
  resume.textContent=(zh?'继续  ·  ':'Resume  ·  ')+slot.querySelector('option[value="'+last+'"]').textContent;
  resume.onclick=()=>{slot.value=last;slot.dispatchEvent(new Event('change'));get('[data-slot="load"]').click()};
  actions.prepend(resume);
 }
 main.append(get('.setup-advanced'));
 for(const hint of [get('.setup-feedback'),get('.storage-note')])if(hint)actions.before(hint);
 panel.append(main);
 const sparks=document.createElement('div');
 sparks.className='embers';sparks.setAttribute('aria-hidden','true');
 sparks.innerHTML=Array.from({length:22},(_,i)=>`<i style="left:${28+i*47%72}%;animation-delay:-${i*1.3}s;animation-duration:${7+i%6}s"></i>`).join('');
 panel.parentElement.prepend(sparks);
}

const art=new Set('caesar pompey cleopatra ptolemy orodes artavasdes juba bocchus bogud deiotarus pharnaces antony cicero cato lepidus scipio labienus arsinoe pacorus'.split(' '));

// Do not consult a foreign court's live succession, health or position.
export function courtList(s,targets){
 return targets.filter(id=>id!==s.player&&id!=='rebels'&&(id!=='han'||s.factions.han)).map(id=>({
  id, people:[...new Set(s.knowledge?.[s.player]?.[id]?.reportedLeaders||[])].filter(key=>typeof key==='string')
 }));
}

export function mountCourts(host,ctx){
 const {s,zh,targets,name,person,mark,esc,war,ally,relation,orders,pause,act}=ctx;
 const say=(cn,en)=>zh?cn:en;
 const courts=courtList(s,targets);
 if(!courts.length)return;
 const portrait=(id,key)=>art.has(key)?`<img src="./assets/portraits/${key}-128.jpg" alt="">`:mark(id);
 const status=id=>war(id)?'hostile':ally(id)?'friend':'neutral';
 const stance=id=>war(id)?say('交战','At war'):ally(id)?say('同盟','Allied'):say('和平','At peace');
 const rail=document.createElement('nav');
 rail.className='court-rail';rail.ariaLabel=say('外国领袖','Foreign leaders');
 const list=courts.flatMap(({id,people})=>(people.length?people:[null]).map(key=>({id,key})));
 rail.innerHTML=`<div class="seals">${list.map(({id,key},i)=>{
  const label=esc([name(id),person(key),stance(id)].filter(Boolean).join(' · '));
  return `<button class="seal-face ${status(id)}" data-court="${esc(id)}" data-seat="${i}" title="${label}" aria-label="${label}">${portrait(id,key)}<span aria-hidden="true">${war(id)?'⚔':ally(id)?'◆':''}</span></button>`;
 }).join('')}</div><button class="more-seals" aria-label="${say('浏览领袖','Scroll leaders')}">›</button>`;
 host.querySelector('#lang').before(rail);
 const strip=rail.firstElementChild;
 strip.scrollLeft=ctx.offset;
 strip.onscroll=()=>ctx.onScroll(strip.scrollLeft);
 rail.lastElementChild.onclick=()=>strip.scrollLeft=strip.scrollWidth-strip.scrollLeft<=strip.clientWidth+2?0:strip.scrollLeft+Math.max(40,strip.clientWidth-40);
 strip.onwheel=e=>{if(strip.scrollWidth>strip.clientWidth){e.preventDefault();strip.scrollLeft+=e.deltaY||e.deltaX}};
 const update=()=>rail.classList.toggle('fits',strip.scrollWidth<=rail.clientWidth-2);
 update();
 function audience(i){
  pause();
  const d=document.createElement('dialog');
  d.className='audience';d.setAttribute('aria-labelledby','audience-title');
  document.querySelector('#app').append(d);
  const close=()=>{d.close();d.remove()};
  d.oncancel=close;
  function draw(){
   const {id,key}=list[i],who=person(key);
   const rel=relation(id),choices=orders(id);
   const battles=(s.battles||[]).filter(b=>[b.attacker.owner,b.defender.owner].includes(s.player)&&[b.attacker.owner,b.defender.owner].includes(id));
   const wins=battles.filter(b=>(b.attackerWins?b.attacker.owner:b.defender.owner)===s.player).length;
   d.innerHTML=`<div class="audience-nav"><button data-prev aria-label="${say('上一个','Previous')}">‹</button>
    <strong>${say('外交会见','DIPLOMATIC AUDIENCE')} · ${i+1} / ${list.length}</strong>
    <button data-next aria-label="${say('下一个','Next')}">›</button><button data-exit aria-label="${say('关闭','Close')}">×</button></div>
    <section><div class="effigy ${status(id)}">${portrait(id,key)}</div>
    <div class="audience-copy"><small>${esc(name(id))}</small><h2 id="audience-title">${esc(who||say('领袖尚未确认','Unconfirmed ruler'))}</h2>
    <div class="court-status ${status(id)}">${stance(id)} · ${say('关系','Relations')} ${rel>0?'+':''}${rel}</div>
    <div class="rapport"><i style="width:${Math.min(100,Math.max(0,(rel+100)/2))}%"></i></div>
    <small>${say('据我方最新情报','Last reported identity')}</small></div></section>
    ${battles.length?`<p class="past-wars">${say('交战记录','Head to head')} · ${wins}${say('胜',' won')} / ${battles.length-wins}${say('负',' lost')}</p>`:''}
    <div class="court-actions">${choices.map(({key,label,block})=>`<button data-treat="${key}" ${block?'disabled':''}>${esc(label)}${block?`<small>${esc(block)}</small>`:''}</button>`).join('')}</div>
    <footer>${say('国库','Treasury')} · ${s.factions[s.player].treasury} ¤</footer>`;
   d.querySelector('[data-exit]').onclick=close;
   const shift=n=>{i=(i+n+list.length)%list.length;draw();d.querySelector(n>0?'[data-next]':'[data-prev]').focus()};
   d.querySelector('[data-prev]').onclick=()=>shift(-1);
   d.querySelector('[data-next]').onclick=()=>shift(1);
   d.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();shift(e.key==='ArrowLeft'?-1:1)}};
   for(const btn of d.querySelectorAll('[data-treat]'))btn.onclick=()=>{
    const action=btn.dataset.treat;
    if(['war','break'].includes(action)&&!btn.dataset.confirmed){
     btn.dataset.confirmed='yes';btn.textContent=say('再次点击确认','Click again to confirm')+' · '+name(id);return;
    }
    close();act(id,action);
   };
  }
  draw();d.showModal();
 }
 strip.onclick=e=>{const btn=e.target.closest('[data-seat]');if(btn)audience(Number(btn.dataset.seat))};
}

// Rebuild honours from the save's actual battles, including subordinate formations.
export function serviceRecord(s,id){
 const record=[];
 for(const b of s.battles||[]){
  const attacking=b.attacker.owner===s.player;
  const side=attacking?b.attacker:b.defender;
  if(side.owner!==s.player)continue;
  const unit=side.units?.find(u=>u.id===id);
  if(!unit&&side.id!==id)continue;
  record.push({region:b.region,year:b.year,month:b.month,win:attacking===b.attackerWins,
   loss:unit?.loss??(attacking?b.lossA:b.lossD),flank:attacking&&b.flank});
 }
 return record;
}
export function honours(record,zh,place,date){
 if(!record.length)return '';
 const wins=record.filter(b=>b.win),loss=record.reduce((n,b)=>n+b.loss,0);
 const title=wins.some(b=>b.region==='roma')?(zh?'罗马之鹰':'Eagle of Rome'):
  wins.filter(b=>b.flank).length>=2?(zh?'两翼之刃':'Blade of the Flanks'):
  wins.length>=3&&record.slice(0,3).every(b=>b.win)?(zh?'三战三捷':'Three in succession'):
  wins.length>=5?(zh?'百战老兵':'Veterans'):'';
 return `<details class="honours"><summary>${title?'✦ '+title+' · ':''}${zh?'军团战史':'Service record'} · ${wins.length}/${record.length} ${zh?'胜':'won'}</summary>
 <small>${zh?'累计伤亡':'Casualties'} · ${loss.toLocaleString()}</small>
 ${record.map(b=>`<div><span>${b.win?'★':'×'} ${place(b.region)}</span><small>${date(b.month,b.year,zh?'zh':'en')} · −${b.loss}</small></div>`).join('')}</details>`;
}
