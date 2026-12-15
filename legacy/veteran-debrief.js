import {claimReward} from './legacy-core.js?v=20261213';
import {FACTIONS,REGIONS} from '../data.js?v=20261213';
import {GRAND_SITES} from '../grand-map-data.js?v=20261215j';

const places=new Map([...REGIONS.map(region=>[region.id,region.name]),...GRAND_SITES.map(site=>[site.id,site.site])]);
const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const name=(value,zh)=>Array.isArray(value)?value[zh?1:0]||value[0]:value||'—';
export const DEBRIEF_CHOICES=[
 {label:['Honor the fallen and support their families','悼念阵亡者并抚恤家属'],outcome:['The city records a duty of care.','城邦记录了照顾家属的责任。'],politics:{people:3,senate:-1}},
 {label:['Review supply and rotation records','复核补给与轮换记录'],outcome:['The camp archives a practical review of its logistics.','军营归档了对后勤的务实复核。'],politics:{reputation:2,senate:1}},
 {label:['Publish a command accountability inquiry','公布指挥责任调查'],outcome:['The city makes its review public, despite political friction.','城邦公开复核结果，也承受政治摩擦。'],politics:{reputation:3,aristocrats:-2}}
];

export function availableDebriefs(profile){
 const completed=new Set((profile?.veteranDebriefs||[]).map(entry=>entry.runId));
 return (profile?.archive||[]).filter(campaign=>
  typeof campaign?.id==='string'&&campaign.id&&
  ['victory','defeat','retired'].includes(campaign.result)&&
  Array.isArray(campaign.battleHistory)&&campaign.battleHistory.some(battle=>Number.isFinite(battle?.casualties))&&
  !completed.has(campaign.id)
 );
}

export function completeDebrief(profile,runId,choice){
 if(!profile?.buildings?.includes('camp'))return {ok:false,reason:'building'};
 if(!Number.isInteger(choice)||!DEBRIEF_CHOICES[choice])return {ok:false,reason:'choice'};
 const campaign=availableDebriefs(profile).find(item=>item.id===runId);
 if(!campaign)return {ok:false,reason:'unavailable'};
 const battle=campaign.battleHistory.filter(item=>Number.isFinite(item?.casualties)).reduce((worst,item)=>!worst||item.casualties>worst.casualties?item:worst,null);
 const decision=DEBRIEF_CHOICES[choice],awarded=claimReward(profile,'camp:veteran-debrief',50);
 profile.veteranDebriefs||=[];
 profile.veteranDebriefs.push({runId,choice,completedAt:new Date().toISOString(),battle:{year:battle.year,month:battle.month,region:battle.region,casualties:battle.casualties},coinsClaimed:awarded?50:0});
 for(const [key,change] of Object.entries(decision.politics))profile.politics[key]=Math.max(0,Math.min(100,(Number(profile.politics[key])||0)+change));
 return {ok:true,coins:awarded?50:0};
}

export function veteranDebriefHtml(profile,language='en'){
 const zh=language==='zh',t=(en,cn)=>zh?cn:en,available=availableDebriefs(profile)[0],completed=profile?.veteranDebriefs||[];
 const entry=available||null,battle=entry?.battleHistory?.filter(item=>Number.isFinite(item?.casualties)).reduce((worst,item)=>!worst||item.casualties>worst.casualties?item:worst,null);
 const campaign=entry?`<p>${escape(name(FACTIONS[entry.faction]?.short,zh))} · ${t('Heaviest recorded friendly losses','已记录己方伤亡最重一战')}: ${escape(name(places.get(battle.region),zh))} · ${Number(battle.casualties).toLocaleString()} ${t('casualties','人伤亡')}</p><p>${t('Date','日期')}: ${Number.isFinite(battle.year)?`${Math.abs(battle.year)} ${battle.year<0?'BCE':'CE'}`:'—'}${Number.isFinite(battle.month)?` · ${t('month','月')} ${battle.month}`:''} · ${t('Outcome','结果')}: ${battle.winner===entry.faction?t('victory','胜利'):t('defeat','战败')}</p><div class="petition-choices">${DEBRIEF_CHOICES.map((option,index)=>`<button data-veteran-debrief="${index}" data-run-id="${escape(entry.id)}">${escape(name(option.label,zh))}</button>`).join('')}</div>`:`<p>${t('Finish a campaign with a recorded battle to open a review. Earlier saves without individual battle records remain valid.','正式结束一场有战斗记录的战役后即可复盘。没有逐场战斗记录的旧存档仍然有效。')}</p>`;
 const record=completed.slice(-3).reverse().map(item=>`<li>${escape(name(DEBRIEF_CHOICES[item.choice]?.outcome,zh))} · ${t('own losses','己方伤亡')} ${Number(item.battle?.casualties||0).toLocaleString()}</li>`).join('');
 return `<section class="feature-card veteran-debrief"><h3>${t('Veteran battle review','老兵战斗复盘')}</h3><p>${t('Review a battle from a formally ended campaign. Your response shapes the Legacy city, not a past battle or future combat. This is a fictional civic decision.','复盘正式结束战役中的一场战斗。你的决定影响遗产之城，不改变过去的战斗或未来战斗。这是虚构的城邦决策。')}</p>${campaign}${record?`<h4>${t('Recorded reviews','已记录复盘')}</h4><ol>${record}</ol>`:''}<small>${t('First review awards 50 Laurels once per city profile. Later reviews record decisions without another reward.','每份城邦档案的首次复盘仅奖励一次50桂冠金币。后续复盘记录决定，不再发放奖励。')}</small></section>`;
}
