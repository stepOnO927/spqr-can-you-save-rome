function levyReview(outcome,zh){
 const q=outcome.replacement;
 if(outcome.basis!=='field-collapse'||!q||![q.cost,q.food,q.manpower,q.treasury,q.stock,q.available].every(Number.isFinite))return '';
 const shortages=[[q.cost-q.treasury,'treasury','金'],[q.food-q.stock,'food','粮食'],[q.manpower-q.available,'manpower','兵源']]
  .filter(([gap])=>gap>0).map(([gap,en,cn])=>zh?gap+cn:gap+' '+en);
 if(!shortages.length)return '';
 return '<p class="ending-result-reason">'+(zh?
  `战败当月，现有据点征召新军最低需要 ${q.cost} 金、${q.food} 粮食和 ${q.manpower} 兵源。尚缺${shortages.join('、')}。`:
  `At defeat, the cheapest levy in your remaining territory required ${q.cost} treasury, ${q.food} food and ${q.manpower} manpower. You were short of ${shortages.join(', ')}.`)+'</p>';
}
import {revealedAchievements,campaignSummary} from './achievement-system.js?v=20261215a';
import {campaignDate} from './campaign-calendar.js';
import {FACTIONS} from './data.js';
import {CHARACTER_CATALOG} from './characters.js';
import {eventText} from './campaign-reports.js?v=20261215a';

const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function civilWarNote(summary,zh){const outcome=summary.civilWarOutcome;if(!outcome)return '';const victor=esc(FACTIONS[outcome.winner]?.short?.[zh?1:0]||outcome.winner);return `<p class="ending-world-result">${zh?`罗马内战：${victor}获胜。`:`Roman civil war: ${victor} prevailed.`}</p>`}
function victoryReason(outcome,zh){if(outcome?.kind==='settlement')return zh?'双方达成政治和议。':'A political settlement ended the war.';if(outcome?.basis==='field-collapse')return zh?'敌方核心军团被击溃，余下野战兵力不足；己方控制关键目标，内战已有军事结局。':'The enemy core army and remaining field force were broken while your command held its strategic objective.';return zh?'敌方主力瓦解，战略目标已经实现。':'The opposing command has collapsed and the strategic campaign is won.'}
function defeatEconomyReview(state,zh){
 const faction=state.factions?.[state.player];
 if(!faction)return '';
 const food=Number(faction.food),treasury=Number(faction.treasury),observations=[];
 if(Number.isFinite(food)&&food<0)observations.push(zh?`终局存粮 ${food}；长期缺粮会削弱军队并可能使其溃散。`:`Final food ${food}; prolonged shortages weaken armies and can dissolve them.`);
 if(Number.isFinite(treasury)&&treasury<0)observations.push(zh?`终局国库 ${treasury}；赤字损害稳定与士气，也限制征兵和建设。`:`Final treasury ${treasury}; debt harms stability and morale and limits recruiting and construction.`);
 if(!observations.length)return '';
 return `<p class="ending-result-reason">${zh?'资源复盘：':'Resource review: '}${observations.join(' ')} ${zh?'下次可提前检查月度收支，保护产粮领土，调整军队与舰队开支，并衡量临时征粮的代价。这些选择都不能保证胜利。':'In a future campaign, review the monthly budget early, protect food-producing territory, adjust army and fleet costs, and weigh the cost of emergency provisions. None of these choices guarantees victory.'}</p>`;
}
function defeatReason(state,zh,summary){
 const outcome=state.campaignOutcome;
 if(state.achievementState?.result==='defeat'&&summary?.method==='post-victory-collapse'){
  const field=(state.armies||[]).filter(a=>a.owner===state.player&&a.men>0).reduce((n,a)=>n+a.men,0).toLocaleString();
  return `<p class="ending-result-reason">${zh?`己方此前赢得罗马内战，但继续执政的最终结局是战败。终局控制 ${summary.territories} 处领土，尚有 ${field} 名野战兵力；先前的内战胜利不等于此次执政得以延续。`:`Your command won the Roman civil war earlier, but its continued rule ended in defeat. It held ${summary.territories} territories and ${field} field troops at the end; the earlier civil-war victory did not preserve its later rule.`}</p>${defeatEconomyReview(state,zh)}`;
 }
 if(state.achievementState?.result!=='defeat'||outcome&&outcome.loser!==state.player)return '';
 if(!outcome){const field=(state.armies||[]).filter(a=>a.owner===state.player&&a.men>0).reduce((n,a)=>n+a.men,0).toLocaleString(),territories=(state.regions||[]).filter(r=>r.owner===state.player).length;return `<p class="ending-result-reason">${zh?`战败时仍有 ${territories} 处领土、${field} 名野战兵力；这份存档没有记录更详细的终局判定依据。`:`At defeat, your command held ${territories} territories and ${field} field troops. This save has no more detailed result basis.`}</p>${defeatEconomyReview(state,zh)}`}
 if(outcome.kind==='settlement')return `<p class="ending-result-reason">${outcome.playerAccepted?(zh?'你接受了对方提出的内战和议。战争以政治解决告终，这在战役规则中算作己方战败；领土和国库并未全部丧失。':'You accepted the rival’s civil settlement. The political agreement ended the war and counts as a campaign defeat, even though you retained territory and treasury.'):(zh?'内战以对方有利的政治和议告终。这份旧存档没有记录玩家是否亲自同意；剩余领土和国库并不代表内战胜利。':'The civil war ended in the rival’s favor through a political settlement. This older save does not record whether you personally agreed; retained territory and treasury do not amount to victory.')}</p>`;
 if(outcome.kind!=='military')return '';
 const field=(state.armies||[]).filter(a=>a.owner===state.player&&a.men>0).reduce((n,a)=>n+a.men,0).toLocaleString();
 const cause=outcome.basis==='field-collapse'?(zh?'核心军队已无足够兵力，己方野战主力低于维持战局所需；对方控制决定性目标。仍持有领土和储备，不能代替有效的野战兵力。':'Your core army was no longer strong enough and the remaining field force fell below the campaign threshold while the rival held its decisive objective. Territory and reserves could not replace an effective field force.'):outcome.basis==='territorial-rout'?(zh?'关键领土与野战兵力同时失守，对方控制决定性目标。':'Strategic territory and field strength were lost while the rival held its decisive objective.'):outcome.basis==='collapse'?(zh?'己方已失去全部领土，野战兵力不足以维持指挥。':'Your command lost all territory and had too few field troops to continue.'):(zh?'对方已取得军事胜利；该存档没有保留更详细的判定依据。':'The rival won the military campaign; this save has no further basis recorded.');
 const battleContext=Number(summary?.wins)>Number(summary?.losses)?`<p class="ending-result-reason">${zh?`你赢得了 ${summary.wins} 场战斗，输掉 ${summary.losses} 场；但战役结局还取决于最终控制的目标、领土和存活的野战兵力。`:`You won ${summary.wins} battles and lost ${summary.losses}, but the campaign also depends on the objectives, territory and field troops held at its end.`}</p>`:'';
 return `<p class="ending-result-reason">${zh?'结局依据 · 残存己方野战兵力':'Why the campaign ended · surviving field troops'}: ${field}. ${cause}</p>${levyReview(outcome,zh)}${battleContext}${defeatEconomyReview(state,zh)}`;
}
export function campaignSettlementHtml(state,lang){
 const offer=state.pendingCivilSettlement;
 if(!offer||offer.target!==state.player||state.achievementState?.finalized)return '';
 const zh=lang==='zh',rival=esc(FACTIONS[offer.actor]?.short?.[zh?1:0]||offer.actor),ceded=state.regions.find(r=>r.id===offer.territory),territory=esc(ceded?.name?.[zh?1:0]||offer.territory);
 const terms=ceded?(zh?`接受将移交${territory}，战争结束，对方取得战役胜利。拒绝则继续交战。`:`Acceptance cedes ${territory}, ends the war, and gives the rival campaign victory. Declining continues the war.`):(zh?'接受将结束战争，对方取得战役胜利。拒绝则继续交战。':'Acceptance ends the war and gives the rival campaign victory. Declining continues the war.');
 return `<section class="campaign-ending settlement-choice" aria-label="${zh?'内战和议提议':'Civil settlement offer'}"><span>${zh?'需要你的裁决':'YOUR DECISION'}</span><h2>${zh?'内战和议':'Civil settlement'}</h2><p>${rival}${zh?'提出结束内战。':' proposes ending the civil war. '}${terms}</p><p>${zh?'这是政治结局，不代表己方已失去所有领土或储备。拒绝后，对方至少24个月不会再次提出内战和议；你仍可主动议和。':'This political result does not mean you have lost every territory or reserve. After a decline, the rival will not offer another civil settlement for at least 24 months; you may still propose one.'}</p><div class="ending-actions"><button id="settlement-language">${zh?'ENGLISH':'中文'}</button><button id="settlement-decline">${zh?'拒绝，继续战争':'DECLINE · CONTINUE WAR'}</button><button id="settlement-accept">${zh?'接受，结束战役':'ACCEPT · END CAMPAIGN'}</button></div></section>`;
}
function receiptText(receipt,zh){
 switch(receipt?.status){
  case 'recorded':return zh?'已归档。本局成就累计获得 '+receipt.coins+' 枚月桂币，重复读档不会再次发放。':'Archived. Achievement rewards for this campaign total '+receipt.coins+' Laurel Coins. Reloading does not pay again.';
  case 'alternate':return zh?'这场战役已有另一个结局入档。下列记录仅供回顾，原档案和奖励保持不变。':'Another ending for this campaign is already archived. These milestones are for review only. The original record and rewards are unchanged.';
  case 'archived':return zh?'这场战役已结算，详细记录已移出近期档案。奖励不会重复发放。':'This campaign was settled earlier and is outside the recent archive. No second payment is due.';
  case 'unsaved':return zh?'尚未确认保存到遗产之城。请下载战役存档以便稍后重试。':'Legacy storage has not been confirmed. Download the campaign save to retry later.';
  default:return zh?'以下成就只在战役结束后揭晓。':'These achievements are revealed only after the campaign ends.';
 }
}
export function campaignEndingHtml(state,lang,receipt){
 if(!state.achievementState?.finalized)return '';
 const zh=lang==='zh',result=state.achievementState.result,labels={victory:['Victory','胜利'],defeat:['Defeat','战败'],retired:['Campaign ended','战役结束']},categories={ordinary:['Ordinary','普通'],hidden:['Hidden','隐藏'],legendary:['Legendary','传奇']},earned=revealedAchievements(state);
 const summary=state.achievementState.summary||campaignSummary(state),faction=id=>esc(FACTIONS[id]?.short?.[zh?1:0]||id||'—'),rulers=summary.rulers.map(id=>CHARACTER_CATALOG[id]?.name?.[zh?1:0]||id).join(zh?'、':', ')||'—';
 const outcome=summary.method==='post-victory-collapse'?(zh?'胜后覆灭':'Post-victory collapse'):summary.method==='settlement'?(zh?'政治和议':'Negotiated settlement'):summary.method==='military'?(zh?'军事胜利':'Military victory'):['caesar','senate'].includes(state.player)?(zh?'未达成内战胜利':'Civil war unresolved'):(zh?'独立势力战役结束':'Independent campaign concluded');
 const chronicle=`<details class="ending-chronicle"><summary>${zh?'查看编年史':'REVIEW CHRONICLE'}</summary><div>${(state.campaignEvents||[]).slice(0,30).map(e=>{const item=eventText(state,e,lang);return `<p><small>${esc(campaignDate(e.year,e.month,zh))}</small> ${esc(item.title)}${item.description?' — '+esc(item.description):''}</p>`}).join('')||`<p>${zh?'尚无记录。':'No recorded events.'}</p>`}</div></details>`;
 const s=`<div class="ending-summary"><h3>${zh?'战役总览':'CAMPAIGN SUMMARY'}</h3><p>${zh?'胜方':'Winner'}: ${faction(summary.winner)} · ${zh?'结果':'Outcome'}: ${outcome} · ${zh?'历时':'Duration'}: ${summary.duration} ${zh?'个月':'months'}</p><p>${zh?'执政者':'Ruler'}: ${esc(rulers)} · ${zh?'领土':'Territories'}: ${summary.territories} · ${zh?'战争':'Wars'}: ${summary.wars}</p><p>${zh?'战斗':'Battles'}: ${summary.battles} · ${zh?'胜／负':'Won / lost'}: ${summary.wins} / ${summary.losses} · ${zh?'己方伤亡':'Friendly casualties'}: ${Number(summary.casualties).toLocaleString()}</p><p>${zh?'参战指挥官':'Commanders'}: ${esc(summary.commanders.map(c=>Array.isArray(c)?c[zh?1:0]:c).join(zh?'、':', ')||'—')}</p><p>${zh?'国库／粮食／兵源':'Treasury / food / manpower'}: ${summary.economy.treasury} / ${summary.economy.food} / ${Number(summary.economy.manpower).toLocaleString()} · ${zh?'稳定／合法性':'Stability / legitimacy'}: ${summary.economy.stability}% / ${summary.economy.legitimacy}%</p><p>${zh?'政治变动记录':'Political developments'}: ${summary.politics.length} · ${zh?'完整记录见编年史':'See the chronicle for details'}</p></div>`;
 return `<section class="campaign-ending" aria-label="${zh?'战役结算':'Campaign results'}"><span>${zh?'历史已写就':'HISTORY IS WRITTEN'}</span><h2>${esc(labels[result]?.[zh?1:0]||result)}</h2>${s}${defeatReason(state,zh,summary)}${civilWarNote(summary,zh)}${chronicle}<p class="campaign-receipt">${esc(receiptText(receipt,zh))}</p><div class="ending-achievements">${earned.length?earned.map(({id,definition,year,month})=>`<article><small>${esc(categories[definition.category][zh?1:0])} · ${esc(campaignDate(year,month,zh))}</small><strong>${esc(definition.name[zh?1:0])}</strong><p>${esc(definition.description[zh?1:0])}</p></article>`).join(''):`<p>${zh?'本次没有达成成就。':'No achievements earned in this campaign.'}</p>`}</div><div class="ending-actions"><button id="ending-language">${zh?'ENGLISH':'中文'}</button><label for="ending-slot">${zh?'存档栏位':'Save slot'} <select id="ending-slot"><option value="1">1</option><option value="2">2</option><option value="3">3</option></select></label><button id="ending-load">${zh?'读取旧存档':'LOAD SAVED CAMPAIGN'}</button><span id="ending-load-feedback" role="status"></span><button id="ending-download">${zh?'下载结算存档':'DOWNLOAD FINAL SAVE'}</button><a href="${globalThis.location?.pathname?.includes('/map-lab/')?'../legacy/':'./legacy/'}">${zh?'前往罗马遗产博物馆':'VIEW LEGACY MUSEUM'} ↗</a></div></section>`;
}

export function campaignVictoryHtml(state,lang){if(!state.victory||state.victoryAcknowledged||state.achievementState?.finalized)return '';const zh=lang==='zh';return `<section class="campaign-ending victory-choice" aria-label="${zh?'战役胜利':'Campaign victory'}"><span>${zh?'内战结局':'CIVIL WAR RESULT'}</span><h2>${zh?'战役胜利':'Campaign victory'}</h2><p>${victoryReason(state.campaignOutcome,zh)}</p><p>${zh?'继续执政不会揭晓成就；正式结束战役后才结算。':'Continue ruling without revealing achievements; finalize the campaign to see its record.'}</p><div class="ending-actions"><button id="victory-language">${zh?'ENGLISH':'中文'}</button><button id="victory-continue">${zh?'继续执政':'CONTINUE PLAYING'}</button><button id="victory-end">${zh?'结束战役':'END CAMPAIGN'}</button><button id="victory-chronicle">${zh?'查看编年史':'REVIEW CHRONICLE'}</button><a href="${globalThis.location?.pathname?.includes('/map-lab/')?'../legacy/':'./legacy/'}">${zh?'罗马遗产':'LEGACY'} ↗</a></div></section>`}
