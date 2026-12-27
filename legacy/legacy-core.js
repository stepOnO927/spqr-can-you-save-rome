import {navalJournal} from '../naval-journal.js';
import {observeArmies} from '../character-system.js';
import {beginBriefing,updateObjectives} from '../campaign-reports.js?v=20261215a';
import {achievementDefinition,campaignSummary} from '../achievement-system.js?v=20261215a';
import {FACTIONS} from '../data.js?v=20261213';
import {ARTIFACTS} from './museum.js?v=20261223d';
import {museumPrestige} from './museum-curation.js?v=20261213';
export const PROFILE_KEY='spqr-legacy-profile-v1';
export const BUILDINGS={curia:{name:['Curia','元老院'],price:0,position:[48,35],icon:'♜'},archive:{name:['Archive','档案馆'],price:0,position:[33,53],icon:'▤'},arch:{name:['Triumphal Arch','凯旋门'],price:0,position:[64,52],icon:'⌒'},camp:{name:['Military Camp','军营'],price:300,position:[16,31],icon:'⚑'},museum:{name:['Museum','博物馆'],price:350,position:[75,28],icon:'◈'},temple:{name:['Temple District','神庙区'],price:450,position:[31,16],icon:'♙'},circus:{name:['Circus of Mars','战车赛马场'],price:550,position:[78,71],icon:'◎',requires:'temple'},library:{name:['Library & Academy','图书馆与学院'],price:500,position:[48,68],icon:'▦'},harbor:{name:['Harbor Office','港务局'],price:450,position:[88,43],icon:'⚓'},court:{name:['Court','法庭'],price:400,position:[56,16],icon:'⚖'},intelligence:{name:['Intelligence Office','情报局'],price:500,position:[17,67],icon:'◉'},palace:{name:['State Residence','国政官邸'],price:1200,position:[50,7],icon:'♛'}};
export const GOODS={
 'banner-eagle':{category:'cosmetic',name:['Eagle standard','鹰旗纹样'],price:180},'theme-senate':{category:'cosmetic',name:['Senate parchment','元老院羊皮纸'],price:220},'race-blue':{category:'cosmetic',name:['Veneti racing blue','蓝队战车涂装'],price:240},'theme-harbor':{category:'cosmetic',name:['Foreign harbor awnings','异邦港口遮篷'],price:260,requires:'harbor'},
 'museum-figures':{category:'collection',name:['Great Figures gallery','伟人展厅'],price:250,requires:'museum'},'museum-ritual':{category:'collection',name:['Ritual gallery','祭仪展厅'],price:250,requires:'museum'},'museum-siege':{category:'collection',name:['Siege works collection','攻城工程馆藏'],price:270,requires:'museum'},
 'scenario-rubicon':{category:'scenario',name:['Rubicon under siege · alternate 49 BCE','卢比孔河危局 · 架空前49年'],price:900,requires:'archive'},
 'scenario-pharsalus':{category:'scenario',name:['Thessaly campaign · 48 BCE scenario','色萨利战役 · 前48年情景'],price:1100,requires:'palace'},
 'advisor-note':{category:'perk',name:['Opening scouting note','开局侦察提示'],price:280},'archive-capacity':{category:'perk',name:['Expanded archive index','扩充档案索引'],price:300},
 'curia-cases':{category:'minigame',name:['Curia: civic disputes','元老院：民事争议'],price:420,requires:'curia'},'race-festival':{category:'minigame',name:['Festival race day','节庆赛日'],price:650,requires:'circus'},'race-tight':{category:'minigame',name:['Narrow circuit','狭窄赛道'],price:600,requires:'circus'},'chronicle-gold':{category:'utility',name:['Gilded chronicle','镀金编年史'],price:240,requires:'archive'}
};
function normalizeCampDrill(value){
 if(!value||typeof value!=='object'||!['active','complete'].includes(value.status)||!Number.isInteger(value.stage)||value.stage<0||value.stage>3)return null;
 if(!Array.isArray(value.answers)||value.answers.length!==value.stage||value.answers.some(answer=>!Number.isInteger(answer)||answer<0||answer>2))return null;
 if(value.status==='active'&&value.stage===3||value.status==='complete'&&value.stage!==3)return null;
 const score=value.answers.reduce((total,answer)=>total+2-answer,0),grade=score>=5?'careful':score>=3?'mixed':'poor';
 return {...value,answers:[...value.answers],...(value.status==='complete'?{score,grade,coinsClaimed:value.coinsClaimed===50?50:0}:{})};
}
function normalizeLibraryInquiry(value){
 if(!value||typeof value!=='object'||!['active','complete'].includes(value.status)||!Number.isInteger(value.stage)||value.stage<0||value.stage>3)return null;
 if(!Array.isArray(value.answers)||value.answers.length!==value.stage||value.answers.some(answer=>!Number.isInteger(answer)||answer<0||answer>2))return null;
 if(value.status==='active'&&value.stage===3||value.status==='complete'&&value.stage!==3)return null;
 const answers=[...value.answers],score=answers.reduce((sum,answer,index)=>sum+(answer===[1,0,2][index]?2:0),0);
 return {...value,answers,...(value.status==='complete'?{score,coinsClaimed:value.coinsClaimed===50?50:0}:{})};
}
// A victory milestone can precede a different final result. Retain only the
// exceptions needed by the old award fallback and one outstanding defeat.
function outcomeEvidence(profile){
 const archive=Array.isArray(profile.archive)?profile.archive:[];
 const awards=new Set((Array.isArray(profile.achievements)?profile.achievements:[])
  .filter(a=>a?.id==='victory').map(a=>a.runId));
 const excluded=new Set((Array.isArray(profile.nonTriumphIds)?profile.nonTriumphIds:[])
  .filter(id=>typeof id==='string'&&awards.has(id)));
 for(const entry of archive){
  if(entry?.result==='victory')excluded.delete(entry.id);
  else if(entry?.id&&awards.has(entry.id))excluded.add(entry.id);
 }
 const defeat=archive.find(a=>a?.result==='defeat'&&typeof a.id==='string'&&a.id);
 const prior=profile.lastDefeatId;
 const remembered=typeof prior==='string'&&!archive.some(a=>a?.id===prior&&a.result!=='defeat')?prior:null;
 return {nonTriumphIds:[...excluded],lastDefeatId:defeat?.id||remembered};
}
function normalizeTriumphs(profile,evidence){
 const records=[],seen=new Map();
 const archivedResult=new Map((Array.isArray(profile.archive)?profile.archive:[]).filter(record=>typeof record?.id==='string').map(record=>[record.id,record.result]));
 const excluded=new Set(evidence.nonTriumphIds);
 const contradicted=id=>excluded.has(id)||archivedResult.has(id)&&archivedResult.get(id)!=='victory';
 const add=(record,fallback=false)=>{
  if(!record||typeof record.id!=='string'||!record.id)return;
  if(contradicted(record.id))return;
  if(!fallback&&!FACTIONS[record.faction])return;
  const clean={id:record.id,faction:FACTIONS[record.faction]?record.faction:'unknown',year:Number.isInteger(record.year)?record.year:null,month:Number.isInteger(record.month)&&record.month>=1&&record.month<=12?record.month:null,territories:Number.isInteger(record.territories)&&record.territories>=0?record.territories:null,method:['military','settlement'].includes(record.method)?record.method:null,scenario:typeof record.scenario==='string'?record.scenario:null};
  const index=seen.get(record.id);
  if(index!==undefined){if(records[index].faction==='unknown'&&clean.faction!=='unknown')records[index]=clean;return}
  seen.set(record.id,records.length);records.push(clean);
 };
 for(const record of Array.isArray(profile.triumphs)?profile.triumphs:[])add(record);
 for(const record of Array.isArray(profile.archive)?profile.archive:[])if(record?.result==='victory')add({...record,method:record.summary?.method});
 // An earlier civil-war milestone can be earned during continued rule that
 // later ends in defeat. Its award is not a completed-campaign triumph.
 for(const award of Array.isArray(profile.achievements)?profile.achievements:[])if(award?.id==='victory'&&award.claimed&&typeof award.runId==='string'&&!contradicted(award.runId))add({id:award.runId},true);
 return records;
}
const initial=()=>({version:2,coins:150,buildings:['curia','archive','arch'],purchases:[],rewards:['founder-grant'],achievements:[],collectibles:[],featuredArtifacts:[],archive:[],triumphs:[],memorialRunId:null,titles:[],decisions:[],senateVotes:[],activities:[],veteranDebriefs:[],campDrill:null,campDrillBest:0,campDrillRuns:0,libraryInquiry:null,libraryInquiryBest:0,libraryInquiryRuns:0,templeFestival:null,intelligenceDossiers:[],legalCases:[],palaceCouncils:[],harborTradeReports:[],harborEvents:[],politics:{people:50,senate:50,aristocrats:50,corruption:20,reputation:50},race:{runs:0,wins:0,best:99,eliminated:[],champions:[]},theme:'default',banner:'classic',raceColor:'gold',scenario:null});
function cleanStones(records){
 const seen=new Set(),stones=[];
 if(!Array.isArray(records))return stones;
 for(const r of records){
  if(!r||typeof r.runId!=='string'||!r.runId||typeof r.region!=='string'||!r.region||
    !Object.hasOwn(FACTIONS,r.owner)||typeof r.owner!=='string'||typeof r.text!=='string'||!r.text.trim()||
    !Number.isInteger(r.year)||r.year===0||!Number.isInteger(r.month)||r.month<1||r.month>12)continue;
  const key=JSON.stringify([r.runId,r.region]);
  if(seen.has(key))continue;
  seen.add(key);
  stones.push({runId:r.runId,region:r.region,owner:r.owner,text:r.text.trim().slice(0,120),year:r.year,month:r.month});
 }
 return stones;
}

export function normalizeProfile(value){const base=initial(),p=value&&typeof value==='object'?value:{},evidence=outcomeEvidence(p),triumphs=normalizeTriumphs(p,evidence);return {...base,...p,...evidence,museumStones:cleanStones(p.museumStones),version:2,coins:Math.max(0,Number(p.coins??base.coins)||0),buildings:[...new Set([...base.buildings,...(Array.isArray(p.buildings)?p.buildings:[])])].filter(x=>BUILDINGS[x]),purchases:[...new Set(Array.isArray(p.purchases)?p.purchases:[])].filter(x=>GOODS[x]),rewards:[...new Set([...base.rewards,...(Array.isArray(p.rewards)?p.rewards:[])])],achievements:Array.isArray(p.achievements)?p.achievements:[],collectibles:[...new Set(Array.isArray(p.collectibles)?p.collectibles:[])],featuredArtifacts:[...new Set(Array.isArray(p.featuredArtifacts)?p.featuredArtifacts:[])].filter(id=>Array.isArray(p.collectibles)&&p.collectibles.includes(id)&&ARTIFACTS.some(item=>item.id===id)).slice(0,3),archive:Array.isArray(p.archive)?p.archive:[],triumphs,memorialRunId:typeof p.memorialRunId==='string'&&triumphs.some(record=>record.id===p.memorialRunId)?p.memorialRunId:null,titles:Array.isArray(p.titles)?p.titles:[],decisions:Array.isArray(p.decisions)?p.decisions:[],senateVotes:Array.isArray(p.senateVotes)?p.senateVotes:[],activities:Array.isArray(p.activities)?p.activities:[],veteranDebriefs:Array.isArray(p.veteranDebriefs)?p.veteranDebriefs.filter(item=>typeof item?.runId==='string'&&Number.isInteger(item.choice)&&item.choice>=0&&item.choice<3):[],campDrill:normalizeCampDrill(p.campDrill),campDrillBest:Number.isInteger(p.campDrillBest)?Math.max(0,Math.min(6,p.campDrillBest)):0,campDrillRuns:Number.isInteger(p.campDrillRuns)?Math.max(0,p.campDrillRuns):0,libraryInquiry:normalizeLibraryInquiry(p.libraryInquiry),libraryInquiryBest:Number.isInteger(p.libraryInquiryBest)?Math.max(0,Math.min(6,p.libraryInquiryBest)):0,libraryInquiryRuns:Number.isInteger(p.libraryInquiryRuns)?Math.max(0,p.libraryInquiryRuns):0,intelligenceDossiers:Array.isArray(p.intelligenceDossiers)?p.intelligenceDossiers:[],legalCases:Array.isArray(p.legalCases)?p.legalCases:[],palaceCouncils:Array.isArray(p.palaceCouncils)?p.palaceCouncils:[],harborTradeReports:Array.isArray(p.harborTradeReports)?p.harborTradeReports:[],harborEvents:Array.isArray(p.harborEvents)?p.harborEvents:[],banner:p.banner==='eagle'&&Array.isArray(p.purchases)&&p.purchases.includes('banner-eagle')?'eagle':'classic',raceColor:p.raceColor==='blue'&&Array.isArray(p.purchases)&&p.purchases.includes('race-blue')?'blue':'gold',politics:{...base.politics,...p.politics},race:{...base.race,...p.race,eliminated:Array.isArray(p.race?.eliminated)?p.race.eliminated:[],champions:Array.isArray(p.race?.champions)?p.race.champions:[]}}}
// Missing storage is a new city. An unreadable existing city must survive
// both automatic campaign settlement and incidental writes in the hub.
const profileFields=Object.keys(initial()).filter(key=>key!=='version');
function readCity(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||!profileFields.some(key=>Object.hasOwn(value,key))||
    (value.version!=null&&![1,2].includes(Number(value.version))))throw Error('unsupported city');
 return normalizeProfile(value);
}
export function readProfileSnapshot(raw){
 if(raw==null)return {profile:initial(),protected:false};
 try{return {profile:readCity(JSON.parse(raw)),protected:false}}
 catch{return {profile:initial(),protected:true}}
}
export function loadProfile(storage){
 try{return readProfileSnapshot((storage??globalThis.localStorage).getItem(PROFILE_KEY)).profile}
 catch{return initial()}
}
export function saveProfile(profile,storage,{replaceSnapshot}={}){
 try{
  const store=storage??globalThis.localStorage;
  const raw=store.getItem(PROFILE_KEY);
  if(replaceSnapshot!==undefined?raw!==replaceSnapshot:readProfileSnapshot(raw).protected)return false;
  store.setItem(PROFILE_KEY,JSON.stringify(readCity(profile)));
  return true;
 }catch{return false}
}
// Allow older indented exports of expanded archives as well as compact files.
export const PROFILE_FILE_BYTES=8*1024*1024;
export function exportProfile(profile){return JSON.stringify({kind:'spqr-legacy-profile',version:2,profile:normalizeProfile(profile)})}
export function importProfile(text){
 if(typeof text!=='string'||text.length>PROFILE_FILE_BYTES||new TextEncoder().encode(text).length>PROFILE_FILE_BYTES)throw Error('invalid profile file');
 const file=JSON.parse(text);
 if(file?.kind!=='spqr-legacy-profile'||(file.version!=null&&![1,2].includes(Number(file.version))))throw Error('invalid profile file');
 return readCity(file.profile);
}
export function claimReward(profile,key,amount){if(profile.rewards.includes(key))return false;profile.rewards.push(key);profile.coins+=amount;return true}
export function dedicateTriumph(profile,runId){
 if(typeof runId!=='string'||!Array.isArray(profile.triumphs)||!profile.triumphs.some(record=>record.id===runId))return {ok:false,reason:'victory'};
 if(profile.memorialRunId===runId)return {ok:false,reason:'already'};
 profile.memorialRunId=runId;
 return {ok:true};
}
export const MUSEUM_MILESTONES=[
 {id:'objects-3',kind:'artifacts',threshold:3,coins:50},
 {id:'halls-3',kind:'halls',threshold:3,coins:75},
 {id:'objects-6',kind:'artifacts',threshold:6,coins:100},
 {id:'halls-5',kind:'halls',threshold:5,coins:125}
];
export function settleMuseumMilestones(profile){
 if(!profile.buildings?.includes('museum'))return [];
 const standing=museumPrestige(profile),earned=[];
 for(const milestone of MUSEUM_MILESTONES){
  if(standing[milestone.kind]>=milestone.threshold&&claimReward(profile,`museum:${milestone.id}`,milestone.coins))earned.push(milestone);
 }
 return earned;
}
export function applyCosmetic(profile,id){if(id==='banner-classic'){profile.banner='classic';return true}if(id==='race-gold'){profile.raceColor='gold';return true}if(!profile.purchases.includes(id)||GOODS[id]?.category!=='cosmetic')return false;if(id==='theme-senate')profile.theme='senate';if(id==='theme-harbor')profile.theme='harbor';if(id==='banner-eagle')profile.banner='eagle';if(id==='race-blue')profile.raceColor='blue';return true}
export function purchase(profile,id){const item=BUILDINGS[id]||GOODS[id];if(!item)return {ok:false,reason:'unknown'};const collection=BUILDINGS[id]?'buildings':'purchases';if(profile[collection].includes(id))return {ok:false,reason:'owned'};if(item.requires&&!profile.buildings.includes(item.requires))return {ok:false,reason:'requires'};if(profile.coins<item.price)return {ok:false,reason:'coins'};profile.coins-=item.price;profile[collection].push(id);if(id==='museum')profile.collectibles.push('senate-tablet');if(id==='camp')profile.collectibles.push('legion-sword');if(id==='museum-figures')profile.collectibles.push('cato-bust');if(id==='museum-ritual')profile.collectibles.push('votive-lamp');if(id==='museum-siege')profile.collectibles.push('massilia-tower');applyCosmetic(profile,id);return {ok:true}}
function campaignChronicle(state){
 const own=state.player;
 const visible=(state.campaignEvents||[]).filter(event=>event&&Number.isInteger(event.year)&&Number.isInteger(event.month)&&event.month>=1&&event.month<=12&&(
  event.type==='control'&&[event.previousOwner,event.newOwner].includes(own)||
  event.type==='battle'&&Array.isArray(event.affectedFactionIds)&&event.affectedFactionIds.includes(own)||
  event.type==='objective'&&event.factionId===own||
  event.type==='diplomacy'&&[event.factionId,event.targetFactionId].includes(own)||
  event.type==='rebellion'&&event.previousOwner===own
 ));
 // The live event log is newest first. Keep the latest 120, then display them in historical order.
 return visible.slice(0,120).map(event=>({
  type:event.type,year:event.year,month:event.month,
  region:event.regionId??null,previousOwner:event.previousOwner??null,newOwner:event.newOwner??null,
  outcome:event.outcome??null,casualties:Number.isFinite(event.ownCasualties)?Math.max(0,event.ownCasualties):null,
  actor:event.factionId??null,target:event.targetFactionId??null,action:event.action??null,
  objective:event.objectiveId??null,status:event.objectiveStatus??null
 })).reverse();
}
const runKey=state=>state.legacyRunId||`legacy-${state.player}-${state.startYear??-49}-${state.startMonth??1}`;
function matchesEnding(entry,state){
 const {endedAt,result,endingId}=state.achievementState;
 if(!endedAt||entry.faction&&entry.faction!==state.player||
    entry.result&&entry.result!==result||entry.year!=null&&entry.year!==endedAt.year||
    entry.month!=null&&entry.month!==endedAt.month)return false;
 if(entry.endingId||endingId)return entry.endingId===endingId;
 // Pre-identity saves may still repair missing fields. Never replace a
 // witnessed chronicle with conflicting events from an older branch.
 return !entry.chronicle?.length||JSON.stringify(entry.chronicle)===JSON.stringify(campaignChronicle(state));
}
export function campaignReceipt(profile,state){
 if(!state.achievementState?.finalized)return null;
 const id=runKey(state),entry=profile.archive.find(a=>a.id===id);
 if(!entry){
  const known=profile.settledRunIds?.includes(id)||profile.achievements.some(a=>a.runId===id)||profile.triumphs?.some(a=>a.id===id);
  return {status:known?'archived':'unsaved'};
 }
 if(!matchesEnding(entry,state))return {status:'alternate'};
 const awards=profile.achievements.filter(a=>a.runId===id&&a.claimed);
 return {status:'recorded',coins:awards.reduce((sum,a)=>sum+(Number.isSafeInteger(a.coins)?a.coins:0),0)};
}
export function recordCampaign(profile,state){
 if(!state?.achievementState?.finalized||!state.factions?.[state.player])return [];
 const id=runKey(state);profile.achievements||=[];const done=[];
 // The visible archive is bounded. Keep the identity of a settled run
 // after its summary rolls out so an old save cannot reopen a civic hearing.
 const settled=new Set([
  ...(Array.isArray(profile.settledRunIds)?profile.settledRunIds:[]),
  ...profile.archive.map(a=>a.id),
  ...profile.achievements.map(a=>a.runId),
  ...(profile.triumphs||[]).map(t=>t.id)
 ].filter(Boolean));
 const existing=profile.archive.find(a=>a.id===id);
 if(existing&&!matchesEnding(existing,state))return [];
 const firstSettlement=!settled.has(id);
 // The archive is a rolling window. It cannot authorize another settlement
 // after an earlier run has left the window, even with a different ending.
 if(!firstSettlement&&!existing)return [];
 // Keep a permanent rubbing of each completed dedication by the player.
 // A captured site retains its original patron. Older archive records can
 // recover their rubbings once when their completed save is opened.
 if(firstSettlement||!existing.stonesRecorded){
  const stones=state.regions.flatMap(site=>Array.isArray(site.inscriptions)?
   site.inscriptions.filter(item=>item?.owner===state.player).map(item=>({...item,region:site.id,runId:id})):[]);
  profile.museumStones=cleanStones([...(profile.museumStones||[]),...stones]);
  if(existing)existing.stonesRecorded=true;
 }
 settled.add(id);
 profile.settledRunIds=[...settled];
 if(firstSettlement)for(const [achievementId,record] of Object.entries(state.achievementState.completed)){
  const definition=achievementDefinition(achievementId);if(!definition)continue;
  const key=`campaign:${id}:${achievementId}`,already=profile.achievements.some(a=>a.key===key);
  if(already)continue;
  const coins=state.difficulty==='veteran'?Math.round(definition.coins*1.25):achievementId==='victory'&&state.difficulty==='beginner'?350:definition.coins;
  const awarded=claimReward(profile,key,coins);
  profile.achievements.push({key,id:achievementId,runId:id,category:definition.category,year:record.year,month:record.month,turn:record.turn,evidence:record.evidence,coins:awarded?coins:0,claimed:profile.rewards.includes(key)});
  if(awarded)done.push(achievementId);
  if(definition.collectible)profile.collectibles.push(definition.collectible);
  if(achievementId==='victory'&&state.achievementState.result==='victory'){profile.collectibles.push(state.player==='caesar'?'caesar-bust':'pompey-coin');profile.titles.push(state.player==='caesar'?'Caesarian Victor':'Senatorial Defender')}
  if(achievementId==='challenge')profile.titles.push(state.legacyScenario==='scenario-pharsalus'?'Thessaly Victor':'Rubicon Survivor');
 }
 const ownBattles=(state.battles||[]).filter(b=>b.attacker?.owner===state.player||b.defender?.owner===state.player);
 const notable=ownBattles.slice(0,4).map(b=>({region:b.region,winner:b.attackerWins?b.attacker?.owner:b.defender?.owner}));
 const battleHistory=ownBattles.slice(0,80).map(b=>{
  const attacking=b.attacker?.owner===state.player;
  return {year:Number.isFinite(b.year)?b.year:null,month:Number.isFinite(b.month)?b.month:null,region:b.region??null,attacker:b.attacker?.owner??null,defender:b.defender?.owner??null,winner:(b.attackerWins?b.attacker?.owner:b.defender?.owner)??null,casualties:Math.max(0,Number(attacking?b.lossA:b.lossD)||0),commander:(attacking?b.attacker?.commander:b.defender?.commander)??null};
 });
 const chronicle=campaignChronicle(state);
 const savedSummary=state.achievementState.summary;
 const highlights=savedSummary&&(savedSummary.conquests===undefined||savedSummary.worstBattle===undefined)?campaignSummary(state):null;
 const summary=savedSummary?JSON.parse(JSON.stringify({...savedSummary,conquests:savedSummary.conquests??highlights?.conquests,worstBattle:savedSummary.worstBattle===undefined?highlights?.worstBattle:savedSummary.worstBattle})):null;
 if(firstSettlement&&summary?.duration>=12)profile.civicTerms=(Number.isSafeInteger(profile.civicTerms)?profile.civicTerms:0)+1;
 if(!existing&&firstSettlement){profile.archive.unshift({id,endingId:state.achievementState.endingId,stonesRecorded:true,year:state.achievementState.endedAt.year,month:state.achievementState.endedAt.month,result:state.achievementState.result,faction:state.player,territories:state.regions.filter(r=>r.owner===state.player).length,battles:ownBattles.length,battleHistory,chronicle,summary,notable});
  Object.assign(profile,outcomeEvidence(profile));
  profile.archive=profile.archive.slice(0,profile.purchases.includes('archive-capacity')?100:50)}
 else if(existing&&summary&&(!['caesar','senate'].includes(state.player)||existing.summary?.conquests===undefined)){
  existing.summary=summary;
  existing.battles=ownBattles.length;
  existing.notable=notable;
 }
 // Backfill older finalized runs once. An alternate ending must not
 // replace an archived naval record or claim any additional reward.
 const archived=existing||profile.archive[0];
 if(archived?.id===id&&archived.navalHistory===undefined){
  const journal=navalJournal(state);
  archived.navalHistory=journal?.total?JSON.parse(JSON.stringify(journal)):null;
 }
 if(existing&&ownBattles.length>4)existing.notable=notable;
 if(existing&&(!Array.isArray(existing.battleHistory)||ownBattles.length>80&&existing.battleHistory.length===80&&JSON.stringify(existing.battleHistory)!==JSON.stringify(battleHistory)))existing.battleHistory=battleHistory;
 if(existing&&chronicle.length&&(!Array.isArray(existing.chronicle)||JSON.stringify(existing.chronicle)!==JSON.stringify(chronicle)))existing.chronicle=chronicle;
 if(state.achievementState.result==='victory'){
  profile.triumphs ||= [];
  const record={id,faction:state.player,year:state.achievementState.endedAt.year,month:state.achievementState.endedAt.month,territories:state.regions.filter(r=>r.owner===state.player).length,method:summary?.method==='settlement'?'settlement':'military',scenario:state.legacyScenario||null};
  const old=profile.triumphs.findIndex(item=>item.id===id);
  if(old<0)profile.triumphs.unshift(record);
  else if(profile.triumphs[old].faction==='unknown')profile.triumphs[old]=record;
 }
 profile.collectibles=[...new Set(profile.collectibles)];profile.titles=[...new Set(profile.titles)];return done;
}
export function createScenario(id,createGrand){
 if(!['scenario-rubicon','scenario-pharsalus'].includes(id))return null;
 const s=createGrand(id==='scenario-pharsalus'?'caesar':'senate');
 s.legacyScenario=id;s.difficulty='standard';
 if(id==='scenario-rubicon'){
  s.scenarioLabel=['Rubicon under siege (alternate history)','卢比孔河危局（架空历史）'];
  s.factions.senate.treasury=Math.max(10,s.factions.senate.treasury-30);
  s.factions.senate.food=Math.max(10,s.factions.senate.food-12);
  // In this alternate opening Caesar already holds northern Italy. The Senate's
  // levies have withdrawn to Arretium, leaving a playable front before Rome.
  const northernItaly=s.regions.find(r=>r.id==='italiaN');
  const arretineLine=s.regions.find(r=>r.site?.[0]==='Arretium');
  if(northernItaly&&arretineLine){
   northernItaly.owner='caesar';
   const caesarian=s.armies.find(a=>a.id==='xiii'),levies=s.armies.find(a=>a.id==='italy');
   if(caesarian){caesarian.region=northernItaly.id;caesarian.move=null}
   if(levies){levies.region=arretineLine.id;levies.move=null}
  }
 }else{
  s.year=-48;s.month=6;s.startYear=-48;s.startMonth=6;
  s.scenarioLabel=['Thessaly campaign · historically inspired, alternate deployment','色萨利战役 · 历史背景启发的架空部署'];
  const landing=s.regions.find(r=>r.site?.[0]==='Apollonia'),field=s.regions.find(r=>r.site?.[0]==='Larissa');
  if(landing&&field){
   landing.owner='caesar';
   const caesarian=s.armies.find(a=>a.id==='xiii'),pompeian=s.armies.find(a=>a.id==='pompey');
   if(caesarian){caesarian.region=landing.id;caesarian.move=null}
   if(pompeian){pompeian.region=field.id;pompeian.move=null}
  }
 }
 for(const targets of Object.values(s.knowledge))for(const knowledge of Object.values(targets))knowledge.sightings={};
 observeArmies(s);
 updateObjectives(s,true);
 s.briefingBaseline=beginBriefing(s);
 return s;
}
