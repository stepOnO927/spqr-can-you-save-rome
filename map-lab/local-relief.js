import {localReliefQuote,proposeLocalLeagueMotion} from '../local-league-governance.js';

export function renderLocalRelief(state,league,council,zh,name,date,refresh){
 if(!league.members.includes(state.player)||league.status!=='active')return;
 const group=document.createElement('section');
 group.dataset.localRelief=league.id;
 const note=text=>{const p=document.createElement('p');p.textContent=text;group.append(p)};
 const quote=localReliefQuote(state,league.id,state.player);
 const records=(state.world.localLeagueMotions||[]).filter(m=>m.leagueId===league.id&&m.kind==='relief'&&m.electorate.includes(state.player));
 const current=records.find(m=>m.status==='voting');
 const last=records.filter(m=>m.status!=='voting').at(-1);
 if(last){
  const outcome=last.status==='passed'?(zh?'获拨 4¤':'received 4¤'):last.status==='rejected'?(zh?'未获通过':'rejected'):(zh?'失效，未拨款':'lapsed without payment');
  note((zh?'上次援款表决':'Last relief vote')+' · '+date(last.closed||last.opened)+' · '+name(last.target)+' · '+outcome);
 }
 if(current||quote.ok){
  note(zh?'欠费成员每十二个月可免费请求一次援款。三个月后须获三分之二成员支持，从公共储备拨付 4¤，至少留下 3¤ 用于守城。欠费仍按原章程处理。':'A member in arrears may ask once every 12 months without a fee. After three months a two-thirds vote can release 4¤ from the common reserve, leaving at least 3¤ for defense. Dues remain in force.');
 }
 if(quote.ok){
  const button=document.createElement('button');
  button.dataset.requestRelief=league.id;
  button.textContent=zh?'请求同盟援款 · 4¤':'REQUEST LEAGUE RELIEF · 4¤';
  button.onclick=()=>{
   if(proposeLocalLeagueMotion(state,league.id,state.player,'relief',state.player).ok)refresh();
  };
  group.append(button);
 }else if(!current&&quote.reason!=='pending'){
  const reasons={
   current:['Only members in arrears can request league relief.','仅欠缴会费的成员可以申请同盟援款。'],
   term:['Too little time for a relief vote before expiry.','盟约期限不足，无法完成援款表决。'],
   reserve:['Relief requires 7¤ in the common reserve.','公共储备不足 7¤，暂不能拨款。'],
   cooldown:['Wait 12 months between relief requests.','两次援款申请须间隔十二个月。']
  };
  if(reasons[quote.reason])note(reasons[quote.reason][zh?1:0]);
 }
 if(group.childElementCount)council.append(group);
}
