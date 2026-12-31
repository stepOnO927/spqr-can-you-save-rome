import {depthPanel} from './campaign-depth-ui.js';
import {clocks,timing,standings,objectives} from './campaign-clock.js';

export function mountClock(zh,key,change,local,eurasia=false){
 const row=document.querySelector('.setup-panel #campaign-difficulty')?.closest('label');
 if(!row||local)return;
 const label=document.createElement('label');
 label.style.cssText='display:block;grid-column:1/-1;margin-top:6px';
 label.textContent=zh?'战役长度 · 限时积分赛':'Campaign length · score race';
 const select=document.createElement('select');
 select.id='campaign-clock';
 if(eurasia)select.add(new Option(zh?'不限时 · 欧亚远征（原规则）':'Open · Eurasian expeditions (classic)','frontier'));
 select.add(new Option(eurasia?(zh?'不限时 · 四条胜路与罗马统帅权':'Open · Four paths and Roman command'):(zh?'不限时 · 原规则':'Open · classic rules'),'open'));
 for(const [k,[cn,en,total,span]] of Object.entries(clocks)){
  const feature={epic:zh?'列国竞赛':'Rival games',marathon:zh?'行省网络':'Province network'}[k];
  select.add(new Option((zh?cn+' · '+total+' 月':en+' · '+total+' mo')+' / '+(feature||(zh?'每 '+span+' 月立约':'Pledge every '+span)),k));
 }
 select.value=key;
 select.onchange=()=>change(select.value);
 label.append(select);
 row.after(label);
}
export function clockBadge(s,zh){
 const t=timing(s),p=s.race?.players?.[s.player];
 if(!t||!p)return '';
 if(s.race.result)return zh?' · 终榜':' · Final';
 return ' · '+(t.window>0&&!p.target?(zh?'立约 ':'Pledge ')+t.window:(zh?'剩 ':'Left ')+(t.total-t.elapsed));
}
export function racePanel(s,zh,name,region,btn,place){
 const t=timing(s),a=s.race,p=a?.players?.[s.player];
 if(!t||!p)return '';
 const tr=(cn,en)=>zh?cn:en;
 const rows=a.result||standings(s),lead=rows.filter(r=>r.score===rows[0].score);
 const names={march:tr('开疆','Expand'),study:tr('求知','Scholarship'),relief:tr('保民','Relief')};
 const goals=objectives(s,s.player),town=region(p.town);
 const desc={
  march:tr('净增一地 → 粮 +24','Gain one region → +24 food'),
  study:tr('新学两项科技或思想 → 国库 +16','Learn two techs or ideas → +16 ¤'),
  relief:tr(town+' 忠诚与国粮均达 65 → 全境忠诚 +4',town+' loyalty and national food ≥65 → +4 loyalty everywhere')
 };
 const finish=a.result?'<h3>'+tr('终榜 · ','Final · ')+lead.map(r=>name(r.id)).join(' / ')+tr(' 夺冠 · 可继续自由游玩',' won · free play continues')+'</h3>':'';
 const last=p.last?'<p>'+tr('上期 ','Last ')+names[p.last.key]+' '+Math.floor(p.last.got)+'/'+p.last.need+(p.last.ok?tr(' ✓ +4 分 · 奖励已发',' ✓ +4 pts · reward granted'):tr(' · 未达成',' · missed'))+'</p>':'';
 const choices=a.result?'':Object.keys(names).map(k=>{
  if(p.target&&p.target!==k)return '';
  const [v,need]=goals[k];
  const text=names[k]+' · '+desc[k]+' ('+Math.floor(v)+'/'+need+')';
  if(p.target)return '<b>⚑ '+text+'</b>';
  if(t.window<=0)return '';
  return p.ban===k?'<small>'+names[k]+tr(' · 休整一期',' · on cooldown')+'</small>':btn('pledge',k,text);
 }).join(' ');
 const hint=a.result?'':tr('距结算 '+t.left+' 月','Review in '+t.left+' mo')+(p.target?'':t.window>0?tr(' · '+t.window+' 月内选一项，选后锁定，期末达标得 4 分',' · Lock one within '+t.window+' mo. Meet it at review for 4 pts.'):tr(' · 已过立约期',' · pledges closed'));
 return `<section class="race-board"><h3>${zh?t.zh:t.en} · ${(a.finished??t.elapsed)}/${t.total}　${tr('我方','You')} ${rows.find(r=>r.id===s.player)?.score??0}</h3>
 <progress max="${t.total}" value="${(a.finished??t.elapsed)}"></progress>
 ${finish}${last}<p>${hint}</p>${choices}
 ${depthPanel(s,t,tr,name,region,btn,place)}
 <details><summary>${tr('积分榜','Table')} · ${rows.slice(0,2).map(r=>name(r.id)+' '+r.score).join(' / ')}</summary>
 <p>${tr('最高路线进度 + 次高的一半（下取整）+ 立约分及模式奖励。成功后休整一期。同分共享冠军。独立结算，不改变四条胜路。','Best path + half the second (rounded down) + pledge and mode points. Successful pledges rest one round. Ties share first. Four path victories stay independent.')}</p>
 ${rows.map(r=>'<p>'+name(r.id)+' · '+r.score+'</p>').join('')}</details></section>`;
}

// The normal path controls require a selected province. A landless command
// can still inspect standings or return to the map to attempt a recovery.
export function spectatorBoard(s,zh,name){
 const t=timing(s),a=s.race;
 if(!t)return '';
 const rows=a.result||standings(s);
 const winners=rows.filter(r=>r.score===rows[0].score).map(r=>name(r.id)).join(' / ');
 const caption=a.result?(zh?'终榜 · ':'Final · ')+(winners|| (zh?'无参赛国存续':'No surviving states')):
  (zh?'暂离积分榜':'Out of the standings');
 const note=a.result?(zh?'积分赛已结束，榜单已锁定。':'The race is over. Results are locked.'):
  (zh?'已失去全部领土。可继续观战。若残军在结算前收复领土，将恢复排名。':'No territory remains. Watch the race or reclaim a province with surviving troops before the finish to rejoin.');
 return `<section class="race-board"><h3>${zh?t.zh:t.en} · ${a.finished??t.elapsed}/${t.total}</h3><h3>${caption}</h3><p>${note}</p>
 ${rows.map(r=>'<p>'+name(r.id)+' · '+r.score+'</p>').join('')}</section>`;
}
