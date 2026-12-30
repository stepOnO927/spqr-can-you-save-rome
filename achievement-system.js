import {campaignMonthsBetween,intelligenceAge} from './campaign-calendar.js';

// Completed milestones stay in the campaign save until formal finalization.
// This module never writes to the permanent Legacy profile or the campaign log.
export const ACHIEVEMENTS=[
 {id:'survive:12',category:'ordinary',name:['One Year of War','烽火一年'],description:['Your command endured twelve campaign months.','你的阵营度过了十二个战役月份。'],coins:60},
 {id:'survive:24',category:'ordinary',name:['The Long Campaign','持久战役'],description:['Your command endured twenty-four campaign months.','你的阵营度过了二十四个战役月份。'],coins:90},
 {id:'survive:36',category:'ordinary',name:['Three Years Under Arms','披甲三年'],description:['Your command endured thirty-six campaign months.','你的阵营度过了三十六个战役月份。'],coins:150,collectible:'laurel-coin'},
 {id:'objective',category:'ordinary',name:['A Campaign Objective','战役目标'],description:['A campaign objective was completed.','完成了一项战役目标。'],coins:80},
 {id:'control:40',category:'hidden',name:['Forty Standards','四十面军旗'],description:['Your command held forty territories at one time.','你的阵营曾同时控制四十处领土。'],coins:120,collectible:'captured-standard'},
 {id:'first-recon',category:'hidden',name:['Eyes Across the Frontier','边境之眼'],description:['Your command gathered military reconnaissance.','你的阵营取得了军事侦察情报。'],coins:75},
 {id:'victory',category:'legendary',name:['History in Your Hands','执掌历史'],description:['Your command prevailed in the civil war.','你的阵营在内战中获胜。'],coins:500,collectible:'victory-map'},
 {id:'challenge',category:'legendary',name:['Against the Chronicle','改写编年史'],description:['An alternate-history scenario ended in victory.','你赢得了一场架空历史情景战役。'],coins:200}
];
// Objective IDs are saved privately while a campaign is active. These names
// are used only by the finalized result and the permanent Museum record.
const OBJECTIVE_TITLES={
 frontier:{name:['The Northern Frontier','北方战线'],description:['Your command completed its northern frontier objective.','你的阵营完成了北方战线目标。']},
 rome:{name:['Rome and Latium','罗马与拉丁姆'],description:['Your command completed its objective for Rome and Latium.','你的阵营完成了罗马与拉丁姆目标。']},
 field:{name:['An Army in the Field','野战军仍存'],description:['Your command completed its field-army objective.','你的阵营完成了保有野战军的目标。']},
 home:{name:['The Home Theater','本土战区'],description:['Your command completed its home-theater objective.','你的阵营完成了本土战区目标。']}
};
export const achievementDefinition=id=>{
 const base=ACHIEVEMENTS.find(a=>a.id===(id.startsWith('objective:')?'objective':id));
 const title=id.startsWith('objective:')?OBJECTIVE_TITLES[id.slice('objective:'.length)]:null;
 return base&&title?{...base,...title}:base;
};
const turn=s=>Math.max(0,campaignMonthsBetween(s.startYear??-49,s.startMonth??1,s.year,s.month)??0);
const stamp=s=>({year:s.year,month:s.month,turn:turn(s)});
export function initializeAchievements(s){s.achievementState||={version:1,completed:{},finalized:false,result:null,endedAt:null};s.achievementState.completed||={};return s.achievementState}
// Use the delivery clock, not the observation clock. Very early saves
// contain undated scout records. Only accept that fallback if no date
// fields exist at all, never for an incomplete or future dispatch.
function firstDispatch(s){
 const reports=(s.militaryRecon||[]).filter(r=>r?.owner===s.player&&['scouts','probe'].includes(r.source));
 let earliest=null,legacy=null;
 for(const r of reports){
  if(!['year','month','observationYear','observationMonth','arrivalYear','arrivalMonth'].some(k=>r[k]!=null)){
   legacy??=r;
   continue;
  }
  if(intelligenceAge(s,r)==null)continue;
  const year=r.arrivalYear??r.year,month=r.arrivalMonth??r.month;
  const elapsed=campaignMonthsBetween(s.startYear??-49,s.startMonth??1,year,month);
  if(elapsed==null||elapsed<0||earliest&&elapsed>=earliest.turn)continue;
  earliest={year,month,turn:elapsed,evidence:{
   source:'military reconnaissance',method:r.source,regionId:r.regionId,
   observationYear:r.observationYear??r.year,observationMonth:r.observationMonth??r.month
  }};
 }
 return earliest||(legacy?{...stamp(s),evidence:{source:'military reconnaissance'}}:null);
}
const playerBattles=s=>(s.battles||[]).filter(b=>b.attacker?.owner===s.player||b.defender?.owner===s.player);
export function evaluateAchievements(s){
 const a=initializeAchievements(s);if(a.finalized||!s.factions?.[s.player])return a;
 const mark=(id,evidence)=>{if(!a.completed[id])a.completed[id]={...stamp(s),evidence}};
 for(const months of [12,24,36])if(turn(s)>=months)mark(`survive:${months}`,{months:turn(s)});
 for(const [goal,progress] of Object.entries(s.objectiveProgress||{}))if(progress?.status==='completed'&&progress.changedTurn>0)mark(`objective:${goal}`,{goal,completedTurn:progress.changedTurn});
 const territories=s.regions.filter(r=>r.owner===s.player).length;
 // The Senate inherits more than forty regions. A new run must earn
 // control through an actual capture or still hold the threshold a year in.
 // Leave dated milestones from older campaigns and settled profiles intact.
 const elapsed=turn(s);
 if(territories>=40&&elapsed>0&&!a.completed['control:40']){
  const captured=(s.campaignEvents||[]).some(e=>e.type==='control'&&e.newOwner===s.player&&e.previousOwner&&e.previousOwner!==s.player&&e.regionId);
  if(captured||elapsed>=12)mark('control:40',{territories});
 }
 if(!a.completed['first-recon']){
  const dispatch=firstDispatch(s);
  if(dispatch)a.completed['first-recon']=dispatch;
 }
 if(s.victory&&['caesar','senate'].includes(s.player)){mark('victory',{territories,battles:playerBattles(s).length});if(s.legacyScenario)mark('challenge',{scenario:s.legacyScenario})}
 return a;
}
export function campaignSummary(s){
 const own=s.player,battles=playerBattles(s),wins=battles.filter(b=>(b.attackerWins?b.attacker?.owner:b.defender?.owner)===own).length;
 const casualties=battles.reduce((n,b)=>n+(Number(b.attacker?.owner===own?b.lossA:b.lossD)||0),0);
 const conquests=new Set((s.campaignEvents||[]).filter(e=>e.type==='control'&&e.newOwner===own&&e.previousOwner!==own).map(e=>e.regionId).filter(Boolean)).size;
 const worstBattle=battles.map(b=>({region:b.region,casualties:Number(b.attacker?.owner===own?b.lossA:b.lossD)||0,won:(b.attackerWins?b.attacker?.owner:b.defender?.owner)===own})).sort((a,b)=>b.casualties-a.casualties)[0]||null;
 const warKeys=new Set(['caesar','senate'].includes(own)?['caesar:senate']:[]);
 for(const war of s.wars||[])if(war.includes(own))warKeys.add([...war].sort().join(':'));
 for(const event of s.campaignEvents||[])if(event.type==='diplomacy'&&event.action==='war'&&[event.factionId,event.targetFactionId].includes(own))warKeys.add([event.factionId,event.targetFactionId].sort().join(':'));
 const commanders=[...new Map(battles.flatMap(b=>[b.attacker,b.defender].filter(side=>side?.owner===own).map(side=>side.commander).filter(Boolean)).map(name=>[JSON.stringify(name),name])).values()].slice(0,8);
 const laterCollapse=s.achievementState?.result==='defeat'&&s.campaignOutcome?.winner===own;
 return {winner:laterCollapse?null:s.campaignOutcome?.winner||null,method:laterCollapse?'post-victory-collapse':s.campaignOutcome?.kind||null,civilWarOutcome:laterCollapse?s.campaignOutcome:s.civilWarOutcome||null,duration:turn(s),year:s.year,month:s.month,rulers:[...(s.world?.leadership?.[own]||[])],territories:s.regions.filter(r=>r.owner===own).length,conquests,wars:warKeys.size,battles:battles.length,wins,losses:battles.length-wins,casualties,worstBattle,commanders,politics:(s.campaignEvents||[]).filter(e=>['diplomacy','objective','rebellion'].includes(e.type)).slice(0,12).map(e=>({id:e.id,type:e.type,action:e.action||e.objectiveStatus||null,year:e.year,month:e.month})),economy:{treasury:s.factions[own]?.treasury??0,food:s.factions[own]?.food??0,manpower:s.factions[own]?.manpower??0,stability:s.factions[own]?.stability??0,legitimacy:s.factions[own]?.legitimacy??0},settlement:s.civilSettlement||null};
}
export function endCampaign(s,result){const a=evaluateAchievements(s);if(a.finalized)return {ok:false,reason:'finalized',state:a};const noCommand=!s.regions.some(r=>r.owner===s.player)&&!s.armies.some(unit=>unit.owner===s.player&&unit.men>0);const chosen=result==='defeat'||noCommand?'defeat':s.victory?'victory':'retired';// Separate the final decision from the run ID shared by earlier saves.
 a.endingId=globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);
 a.finalized=true;a.result=chosen;a.endedAt=stamp(s);a.summary=campaignSummary(s);return {ok:true,state:a,achievements:Object.entries(a.completed).map(([id,record])=>({id,...record}))}}
export function revealedAchievements(s){const a=initializeAchievements(s);return a.finalized?Object.entries(a.completed).map(([id,record])=>({id,...record,definition:achievementDefinition(id)})).filter(x=>x.definition):[]}
