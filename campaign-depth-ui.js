import {contest} from './campaign-rivals.js';
import {service,networkScore,trades} from './campaign-network.js';

export function depthPanel(s,t,tr,name,region,btn,place){
 const a=s.race,id=s.player,p=a.players[id];
 if(a.key==='epic'&&a.games){
  const g=a.games,e=g.entries[id],last=p.duel;
  const labels=[tr('巨作','Legacy'),tr('宗教','Faith'),tr('统治','Dominion'),tr('科技','Science')];
  const previous=last?'<p>'+tr('上届','Previous')+' · '+labels[last.path]+' / '+name(last.target)+'　'+last.mine+' ∶ '+last.rival+'　+'+last.points+(last.raw<=0?tr(' · 自身增幅不足',' · No positive gains'):'')+'</p>':'';
  if(a.result)return previous;
  const alive=k=>s.regions.some(r=>r.owner===k);
  const score=k=>alive(k)?contest(s,k)+(g.entries[k]?.backing?4:0):0;
  const contenders=Object.keys(g.start).filter(k=>k!==id&&alive(k));
  const action=e?'<b>'+name(id)+' '+score(id)+' ∶ '+score(e.target)+' '+name(e.target)+'</b> '+
   (e.backing?tr('已赞助 +4','Sponsored +4'):!alive(e.target)?tr('对手出局','Rival eliminated'):
    t.left>12?tr('下半场可赞助','Sponsor in the second half'):
    btn('back','grain',tr('粮 −18','Food −18')+' → +4')+btn('back','gold','−12 ¤ → +4')):
   t.left>12?contenders.map(k=>btn('rival',k,name(k)+' '+score(k))).join(' '):tr('报名已结束','Entries closed');
  return '<h3>'+tr('列国竞赛 · ','Rival games · ')+labels[g.path]+' ×2</h3>'+previous+
   '<p>'+tr('前12月选对手。主项增幅×2，加其他路线最大正增幅。后12月可赞助一次。自身净分为正且击败对手，得6分。','Pick a rival in the first year. Twice the featured gain plus the best other positive gain. Sponsor once in year two. Beat your rival with positive underlying gains for 6 points.')+'</p>'+
   btn('tab',g.path,tr('查看主项','Featured path'))+' '+action;
 }
 if(a.key!=='marathon')return '';
 const sites=p.sites||[],live=service(s,id),job=p.job;
 const labels=[tr('粮仓 · 粮 +4','Granary · +4 food'),tr('市集 · +3 ¤','Market · +3 ¤'),tr('广场 · 当地忠诚 +3','Forum · +3 local loyalty')];
 const site=sites.find(x=>x.place===place);
 const choose=key=>trades.map((k,i)=>k===site?.kind?'':btn('charter',k,labels[i],key)).join(' ');
 let html='<h3>'+tr('行省网络','Provincial network')+' · '+live.length+'/5　+'+networkScore(s,id)+'</h3>'+
 sites.map(x=>'<p>'+region(x.place)+' · '+labels[trades.indexOf(x.kind)]+' '+(live.includes(x)?'✓':tr('停运','Offline'))+'</p>').join('');
 if(p.lastFair)html+='<p>'+tr('上次集市','Last fair')+' · '+(p.lastFair.award?'+'+p.lastFair.award:tr('中断','Interrupted'))+'</p>';
 if(a.result)return html;
 if(p.fair){
  html+='<p>'+tr('集市筹备','Fair')+' · '+p.fair.members.map(x=>region(x.place)).join(' / ')+' · '+p.fair.left+tr(' 月',' mo')+' → +'+p.fair.prize+'</p>';
 }else if(t.elapsed>=48&&t.left>=12&&p.fairRound!==a.round){
  const kinds=new Set(live.map(x=>x.kind)).size;
  html+='<p>'+tr('跨省集市 · 不同类型据点停产12月，围城或失守即失败。','Provincial fair · Distinct sites forgo income for 12 mo. A siege or capture cancels the fair.')+'</p>';
  html+=kinds<2?tr('需要两类运作中的设施','Requires two active facility types'):
   btn('fair','2',tr('两地合办','Two sites')+' → +3')+(kinds===3?btn('fair','3',tr('三地合办','Three sites')+' → +6'):'');
 }
 html+='<p>'+tr('上方选址，建设12月。每6月产出，围城或失守暂停。每处3分，三类齐备另加6分。','Pick a site above. Build for 12 mo. Income every 6 mo. Sieges or occupation suspend operations. 3 pts per site, +6 for all three types.')+'</p>';
 if(job){
  const blocked=!s.regions.some(r=>r.id===job.place&&r.owner===id)||s.armies.some(u=>u.siege?.region===job.place);
  html+='<p>'+region(job.place)+' · '+(blocked?tr('停工','Blocked'):job.left?job.left+tr(' 月',' mo'):choose(job.place))+'</p>';
  if(place!==job.place&&!site)html+=btn('charter','move',tr('迁往 ','Move to ')+region(place)+tr(' · 粮 −6，最多延误3月',' · −6 food, up to 3 mo delay'),place);
 }else if(!site&&sites.length<5&&t.total-t.elapsed>12){
  html+=btn('charter','begin',tr('奠基 · ','Build · ')+region(place)+' −10 ¤',place);
 }
 if(!job&&!site&&sites.length===5&&t.total-t.elapsed>12){
  const lost=sites.find(x=>!s.regions.some(r=>r.id===x.place&&r.owner===id));
  if(lost)html+=btn('charter','replace',tr('放弃','Abandon ')+region(lost.place)+' → '+region(place)+' −10 ¤',place);
 }
 if(site&&!p.fair?.members.some(x=>x.place===place))html+=t.elapsed-site.since>=24?'<p>'+region(place)+tr(' 改建 −8 ¤',' Convert −8 ¤')+'</p>'+choose(place):'<p>'+tr('可改建还需 ','Conversion in ')+(24-t.elapsed+site.since)+tr(' 月',' mo')+'</p>';
 return html;
}
