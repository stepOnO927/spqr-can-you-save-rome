import {campaignDate} from '../campaign-calendar.js';
import {landDocket} from './land-docket.js?v=20261227a';
import {PROFILE_FILE_BYTES,PROFILE_KEY,BUILDINGS,GOODS,MUSEUM_MILESTONES,settleMuseumMilestones,readProfileSnapshot,saveProfile,exportProfile,importProfile,purchase,applyCosmetic,createScenario,claimReward,dedicateTriumph} from './legacy-core.js?v=20261228j';
import {eagleMark} from './banner-art.js';
import {grainDocket,emergencyDocket} from './grain-docket.js?v=20261227a';
import {PETITIONS,decidePetition,availablePetitions,villaDocket} from './civic.js?v=20261227a';
import {GRAIN_MOTIONS,projectGrainVote,castGrainVote} from './senate-vote.js?v=20261227a';
import {artifactProvenance} from './artifact-provenance.js';
import {ARTIFACTS} from './museum.js?v=20261223d';
import {raceInvitations,selectableDrivers,raceRivals,startRace,settleRace} from './race.js?v=20261226b';
import {availableActivities,resolveActivity} from './activities.js?v=20261213';
import {courierHtml} from './courier-ui.js';
import {investigateCourier,courierFile,harborDossier,beginHarborDossier,corroborateHarborDossier,closeHarborDossier,HARBOR_COSTS} from './intelligence-case.js?v=20261213';
import {boundaryCase,beginBoundaryCase,corroborateBoundaryCase,closeBoundaryCase,BOUNDARY_COSTS} from './legal-case.js?v=20261213';
import {palaceCouncil,conveneCouncil,draftCharter,settleCouncil,COUNCIL_COST,COUNCIL_AUDIENCES,COUNCIL_CHARTERS,COUNCIL_RESPONSES} from './palace-council.js?v=20261213';
import {newGrandGame} from '../engine.js?v=20261228p';
import {stageHandoff} from '../view-handoff.js';
import {archivePanelHtml,achievementMuseumHtml} from './archive-ui.js?v=20261227h';
import {triumphalArchHtml} from './arch-ui.js?v=20261215';
import {veteranHallHtml} from './veteran-hall.js?v=20261213';
import {veteranDebriefHtml,completeDebrief} from './veteran-debrief.js?v=20261213';
import {libraryCodexHtml,bindLibraryCodex} from './library-codex.js?v=20261228h';
import {harborOfficeHtml} from './harbor-ui.js?v=20261213';
import {commissionMerchantReport,acquireTyrianCloth,settleHarborExchange,settleGrainContractReview} from './harbor-trade.js?v=20261213';
import {CAMP_DRILL_STAGES,CAMP_DRILL_GRADES,beginCampDrill,answerCampDrill} from './camp-drill.js?v=20261213';
import {INQUIRY_STAGES,INQUIRY_SOURCE,beginLibraryInquiry,answerLibraryInquiry} from './library-inquiry.js?v=20261213';
import {FESTIVAL_PLANS,FESTIVAL_COUNSELS,FESTIVAL_PRIORITIES,beginTempleFestival,counselTempleFestival,settleTempleFestival} from './temple-festival.js?v=20261213';
import {MUSEUM_HALLS,museumHallFor,museumPrestige,curateArtifact,removeFeaturedArtifact} from './museum-curation.js?v=20261213';
import {browserStorage,tryStore} from '../browser-storage.js?v=20261213';
import {cityArchitecture,cityFoundation} from './city-architecture.js?v=4';

const localStorage=browserStorage('localStorage'),sessionStorage=browserStorage('sessionStorage');
// Remember the exact bytes we read or wrote. A second read could already
// belong to another tab, causing us to miss its update.
let lastCity=localStorage.getItem(PROFILE_KEY);
let {profile,protected:cityProtected}=readProfileSnapshot(lastCity);
const cityStorage={
 getItem(key){return globalThis.localStorage.getItem(key)},
 setItem(key,value){localStorage.setItem(key,value);lastCity=value}
};
let lang=localStorage.getItem('spqr-lang')==='zh'?'zh':'en',panel='city',selected='curia',filter='all',race=null,notice='',pendingMuseumBonus=0,storageFailure=false;
// Read and compare the stored snapshot before acting on an old view. A
// campaign can finish in another tab, or this page can return from BFCache.
function writeCity(){storageFailure=cityProtected||!saveProfile(profile,cityStorage,{replaceSnapshot:lastCity})}
function adoptCity(){
 const snapshot=localStorage.getItem(PROFILE_KEY);
 if(snapshot===lastCity)return false;
 lastCity=snapshot;
 ({profile,protected:cityProtected}=readProfileSnapshot(snapshot));
 pendingMuseumBonus=0;
 storageFailure=false;
 selectedPetitionId=null;
 if(settleMuseumMilestones(profile).length)writeCity();
 return true;
}
function refreshCity(){
 // Rendering would stop the live race. Rebase its result at the finish line.
 if(race||!adoptCity())return false;
 notify(t('City updated from another tab. Check the new balance before spending.','另一页面已更新城邦，请核对余额后再消费。'));
 return true;
}
if(settleMuseumMilestones(profile).length)writeCity();
let libraryBranch='material',librarySelection='roadmaking',selectedPetitionId=null;
const n=value=>value?.[lang==='zh'?1:0]||'';
const t=(en,zh)=>lang==='zh'?zh:en;
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const shopTypeNames={building:['Building','建筑'],cosmetic:['Cosmetic','外观'],scenario:['Scenario','剧本'],perk:['Legacy perk','遗产加成'],collection:['Collection','展厅'],minigame:['Minigame','小游戏'],utility:['Utility','功能']};
const politicsNames={people:['Popular support','民众支持'],senate:['Senatorial support','元老院支持'],aristocrats:['Aristocratic support','贵族支持'],corruption:['Corruption','腐败'],reputation:['Reputation','声望']};
const owned=id=>profile.buildings.includes(id);
const persist=()=>{pendingMuseumBonus+=settleMuseumMilestones(profile).reduce((sum,item)=>sum+item.coins,0);writeCity()};
function notify(message){notice=message+(pendingMuseumBonus?t(` Museum collection +${pendingMuseumBonus} Laurels.`,` 馆藏里程碑 +${pendingMuseumBonus}桂冠金币。`):'')+(storageFailure?t(' Browser storage is unavailable; these city changes will not survive a reload.',' 浏览器存储不可用；这些城市变化在刷新后不会保留。'):'');pendingMuseumBonus=0;render()}
function openBuilding(id){selected=id;panel='building';render();window.scrollTo(0,0)}
function navigateTo(destination){panel=destination;render();window.scrollTo(0,0)}
function beginScenario(id){const state=id?createScenario(id,newGrandGame):newGrandGame('caesar');if(!state)return;state.legacyScoutNote=profile.purchases.includes('advisor-note');try{stageHandoff(sessionStorage,state,'atlas');location.assign('../map-lab/')}catch{notify(t('Browser storage is unavailable; open a new campaign from the title screen.','浏览器存储不可用；请从游戏进入界面开始新战役。'))}}
function cosmeticHtml(){const owned=id=>profile.purchases.includes(id);const choice=(id,label,active)=>`<button data-apply="${id}" aria-pressed="${active}" ${active?'disabled':''}>${label}</button>`;return `<section class="feature-card cosmetic-wardrobe"><h3>${t('Owned appearances','已拥有的外观')}</h3><p>${t('Switch purchased looks freely. The eagle decorates Roman army standards without changing faction colors or combat.','已购外观可自由切换。鹰徽只装饰罗马军旗，不改变阵营颜色或战斗数值。')}</p><h4>${t('City','城邦')}</h4><div class="petition-choices"><button data-apply-theme="default" ${profile.theme==='default'?'disabled':''}>${t('Classic city','经典城邦')}</button>${['theme-senate','theme-harbor'].filter(owned).map(id=>choice(id,esc(n(GOODS[id].name)),profile.theme===id.replace('theme-',''))).join('')}</div><h4>${t('Legion standard','军团旗帜')}</h4><div class="petition-choices">${choice('banner-classic',t('Classic standard','经典军旗'),profile.banner!=='eagle')}${owned('banner-eagle')?choice('banner-eagle',`${eagleMark({size:19})} ${t('Eagle standard','鹰旗')}`,profile.banner==='eagle'):''}</div><h4>${t('Chariot livery','战车涂装')}</h4><div class="petition-choices">${choice('race-gold',t('Classic gold','经典金色'),profile.raceColor!=='blue')}${owned('race-blue')?choice('race-blue',t('Blue livery','蓝色涂装'),profile.raceColor==='blue'):''}</div></section>`}
function shopHtml(){const products=[...Object.entries(BUILDINGS).map(([id,item])=>[id,item,'building']),...Object.entries(GOODS).map(([id,item])=>[id,item,item.category])];return `<div class="panel-head"><span>FORUM MERCATORVM</span><h2>${t('Out-of-run shop','遗产商店')}</h2><p>${t('Laurel Coins are permanent and cannot be spent during campaign turns.','桂冠金币永久保存，不能用于战役回合。')}</p></div><div class="shop-grid">${products.map(([id,item,type])=>{const have=BUILDINGS[id]?owned(id):profile.purchases.includes(id),blocked=item.requires&&!owned(item.requires);return `<article class="shop-card ${have?'owned':''}"><div class="shop-icon">${BUILDINGS[id]?.icon||({cosmetic:'✦',scenario:'◈',perk:'☉',collection:'▤',minigame:'◎',utility:'⌘'}[type]||'✧')}</div><div><small>${esc(n(shopTypeNames[type]||[type,type]))}</small><h3>${esc(n(item.name))}</h3><p>${blocked?t('Requires ','需要 ')+n(BUILDINGS[item.requires].name):t('Permanent unlock','永久解锁')}</p><button data-buy="${id}" ${have||blocked||profile.coins<item.price?'disabled':''}>${have?t('OWNED','已拥有'):`${item.price} ◉`}</button></div></article>`}).join('')}</div>`}
function artifactVisible(a){return a.kind!=='campaign'&&!['caesar-bust','pompey-coin'].includes(a.id)||profile.collectibles.includes(a.id)}
function inspectArtifact(id){
 if(!owned('museum'))return;
 const items=ARTIFACTS.filter(a=>profile.collectibles.includes(a.id)&&artifactVisible(a)&&(filter==='all'||museumHallFor(a)===filter));
 let index=items.findIndex(a=>a.id===id);
 if(index<0)return;
 const dialog=document.createElement('dialog');
 dialog.className='artifact-viewer';
 dialog.setAttribute('aria-labelledby','artifact-title');
 dialog.innerHTML=`<header><span>MVSAEVM · SPQR</span><button data-dismiss autofocus>${t('Close','关闭')} ×</button></header>
 <section aria-live="polite"></section>
 <footer><button data-prev>← ${t('Previous','上一件')}</button><span></span><button data-next>${t('Next','下一件')} →</button></footer>`;
 const show=step=>{
  index=(index+step+items.length)%items.length;
  const a=items[index],hall=MUSEUM_HALLS.find(h=>h.id===museumHallFor(a));
  const records=artifactProvenance(profile,a.id,lang);
  dialog.querySelector('section').innerHTML=`<img src="${a.image}" alt="${esc(n(a.name))}"><div><small>${esc(n(hall.name))} · ${a.kind==='history'?t('HISTORICAL EDUCATION','史实教育'):t('CAMPAIGN MEMORABILIA','战役纪念')}</small>
  <h2 id="artifact-title">${esc(n(a.name))}</h2><p>${esc(n(a.desc))}</p>
  ${records.length?`<h3>${t('Campaign records','战役记录')}</h3><ul class="accessions">${records.map(row=>`<li>${esc(row)}</li>`).join('')}</ul>`:''}
  <h3>${t('Acquisition','收藏途径')}</h3><p>${esc(n(a.condition))}</p>
  ${a.source?`<a href="${esc(a.source.url)}" target="_blank" rel="noopener noreferrer">${esc(n(a.source.name))} ↗</a>`:''}</div>`;
  dialog.querySelector('footer span').textContent=(index+1)+' / '+items.length;
  dialog.scrollTop=0;
 };
 dialog.querySelector('footer').hidden=items.length<2;
 dialog.querySelector('[data-prev]').onclick=()=>show(-1);
 dialog.querySelector('[data-next]').onclick=()=>show(1);
 dialog.querySelector('[data-dismiss]').onclick=()=>dialog.close();
 dialog.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(e.key==='ArrowLeft'?-1:1)}
 };
 dialog.onclose=()=>dialog.remove();
 document.querySelector('#app').append(dialog);
 show(0);
 dialog.showModal();
}
function museumHtml(){
 if(!owned('museum'))return `${constructionHtml('museum')}${achievementMuseumHtml(profile,lang,filter)}`;
 const visible=ARTIFACTS.filter(artifactVisible),ownedArtifacts=visible.filter(a=>profile.collectibles.includes(a.id)),featured=(profile.featuredArtifacts||[]).map(id=>ownedArtifacts.find(a=>a.id===id)).filter(Boolean),standing=museumPrestige(profile);
 const nextMilestone=MUSEUM_MILESTONES.find(item=>!profile.rewards.includes(`museum:${item.id}`));
 const milestoneNote=nextMilestone?`${t('Next curator reward','下一项馆藏奖励')}: ${standing[nextMilestone.kind]}/${nextMilestone.threshold} ${nextMilestone.kind==='halls'?t('galleries','展厅'):t('objects','件藏品')} · +${nextMilestone.coins} ${t('Laurels','桂冠金币')}`:t('All curator rewards earned.','全部馆藏奖励已获得。');
 const halls=[{id:'all',name:['All galleries','全部展厅']},...MUSEUM_HALLS];
 if(!halls.some(hall=>hall.id===filter))filter='all';
 const exhibits=visible.filter(a=>filter==='all'||museumHallFor(a)===filter);
 const display=`<section class="museum-showcase"><div><span class="museum-kicker">CVRATOR · MVSÆVM</span><h3>${t('Featured collection','精选陈列')}</h3><p>${t('Select up to three earned objects. The arrangement is saved with your Legacy city.','从已获得的藏品中选出至多三件陈列；布展会保存在遗产之城档案中。')}</p></div><div class="museum-pedestals">${Array.from({length:3},(_,index)=>{const a=featured[index];return a?`<div class="museum-pedestal"><img src="${a.image}" alt=""><strong>${esc(n(a.name))}</strong><button data-unfeature="${a.id}">${t('Remove from display','撤下陈列')}</button></div>`:`<div class="museum-pedestal empty"><span>✦</span><strong>${t('Unassigned plinth','尚未布展')}</strong></div>`}).join('')}</div></section>`;
 return `<div class="panel-head"><span>MVSÆVM</span><h2>${t('Museum of the Republic','共和国博物馆')}</h2><p>${t('Collected objects, historical teaching models and memories of completed campaigns.','陈列藏品、历史教学模型与已完成战役的纪念物。')}</p></div><div class="museum-standing"><strong>${standing.prestige}</strong><span>${t('Collection prestige','馆藏声望')} · ${standing.artifacts} ${t('objects','件藏品')} · ${standing.halls} / ${MUSEUM_HALLS.length} ${t('galleries represented','个展厅有藏品')}</span></div><p class="museum-progress">${milestoneNote}</p>${display}<div class="filter-bar museum-halls">${halls.map(hall=>`<button data-filter="${hall.id}" class="${filter===hall.id?'active':''}">${esc(n(hall.name))}</button>`).join('')}</div><div class="museum-grid">${exhibits.map(a=>{const has=profile.collectibles.includes(a.id),hall=MUSEUM_HALLS.find(h=>h.id===museumHallFor(a));return `<article class="artifact ${has?'':'locked'}">${has?`<button class="artifact-open" data-inspect="${a.id}" aria-label="${t('Inspect','查看')} ${esc(n(a.name))}"><img src="${a.image}" alt="${esc(n(a.name))}"><span>＋ ${t('Inspect','放大查看')}</span></button>`:`<img src="${a.image}" alt="${esc(n(a.name))}">`}<small>${a.kind==='history'?t('HISTORICAL EDUCATION','史实教育'):t('CAMPAIGN MEMORABILIA','战役纪念')} · ${esc(n(hall.name))}</small><h3>${esc(n(a.name))}</h3><p>${esc(n(a.desc))}</p>${a.source?`<a class="artifact-source" href="${esc(a.source.url)}" target="_blank" rel="noopener noreferrer">${t('Historical source','史料来源')}: ${esc(n(a.source.name))}</a>`:''}<em>${has?t('IN COLLECTION','已收藏'):esc(n(a.condition))}</em>${has?`<button data-feature="${a.id}" ${featured.some(item=>item.id===a.id)?'disabled':''}>${featured.some(item=>item.id===a.id)?t('ON DISPLAY','陈列中'):t('FEATURE OBJECT','精选陈列')}</button>`:''}</article>`}).join('')}</div>`+achievementMuseumHtml(profile,lang,filter);
}
function returningArmy(runId){
 const record=profile.triumphs?.find(r=>r.id===runId);
 if(!record||!['senate','caesar'].includes(record.faction))return '';
 const victor=record.faction==='caesar'?t('Caesar','凯撒'):t('Senate','元老院');
 return t('Veterans of the victorious army','凯旋归来的老兵')+' · '+victor+' · '+campaignDate(record.year,record.month,lang==='zh');
}
function civicRecord(d){
 const item=PETITIONS.find(x=>x.id===d.id);
 if(!item||!Number.isInteger(d.choice)||!item.choices[d.choice])return '';
 const changes=Object.entries(d.effects||{}).filter(([key,value])=>Object.hasOwn(politicsNames,key)&&Number.isFinite(value))
  .map(([key,value])=>esc(n(politicsNames[key]))+' '+(value>0?'+':'')+value);
 if(item.allotment!=null||item.review!=null){
  const source=returningArmy(d.runId);
  if(source)changes.push(esc(source));
 }
 if(Number.isFinite(d.coinsClaimed))changes.push(t('Laurels','桂冠金币')+' +'+d.coinsClaimed);
 const date=typeof d.at==='string'?esc(d.at.slice(0,10)):'';
 return '<p>§ '+esc(n(item.title))+' — '+esc(n(item.choices[d.choice]))+'<br><small>'+[date,...changes].filter(Boolean).join(' · ')+'</small></p>';
}
function curiaHtml(){
 const follow=grainDocket(profile),emergency=emergencyDocket(profile),villa=villaDocket(profile);
 const land=landDocket(profile);
 const landWait=land?.remaining?'<p class="land-wait">'+t(
  'The land appeal returns after '+land.remaining+' more ruling'+(land.remaining===1?'':'s')+' or another archived campaign of at least 12 months.',
  '再裁决 '+land.remaining+' 案或新归档一场至少 12 个月的战役后，元老院将复审分地案。')+'</p>':'';
 const waiting=land?.remaining||villa?.remaining||follow?.remaining||emergency?.remaining;
 const estateWait=villa?.remaining?'<p class="villa-wait">'+t(
  'The estate case returns after '+villa.remaining+' more ruling'+(villa.remaining===1?'':'s')+' or a new campaign of at least 12 months is archived.',
  '庄园案将在再审理 '+villa.remaining+' 件诉状后复议。新归档一场持续至少 12 个月的战役也可推进。')+'</p>':'';
 const pause=follow?.remaining?
  '<p class="grain-wait">'+t('The grain inquiry resumes after '+follow.remaining+' more ruling'+(follow.remaining===1?'':'s')+' or once you archive another campaign lasting at least 12 months.','粮案将在再审理 '+follow.remaining+' 件诉状后继续。也可新归档一场持续至少 12 个月的战役来推进。')+'</p>':'';

 const available=availablePetitions(profile),pending=available.filter(item=>!profile.decisions.some(decision=>decision.id===item.id));
 const petition=pending.find(item=>item.id===selectedPetitionId)||pending.find(item=>item===emergency?.next)||pending.find(item=>item===follow?.next)||pending[0];
 const docket=pending.length>1?`<section class="curia-docket"><h3>${t('Pending docket','待审案卷')} · ${pending.length}</h3><div class="curia-docket-list">${pending.map(item=>`<button data-select-petition="${item.id}" aria-pressed="${petition?.id===item.id}">${esc(n(item.title))}${item.requires?` <small>${t('Follow-up','后续案')}</small>`:''}</button>`).join('')}</div></section>`:'';
 const vote=profile.senateVotes?.find(item=>item.id==='grain'),grainHeard=profile.decisions.some(item=>item.id==='grain');
 const motionHtml=!grainHeard?'':vote?`<section class="feature-card senate-vote"><h3>${t('Grain motion · recorded','粮食议案 · 已入档')}</h3><p>${esc(n(GRAIN_MOTIONS[vote.motion]?.name))} · ${vote.yes} ${t('for','赞成')} / ${vote.no} ${t('against','反对')} · ${vote.passed?t('Passed','通过'):t('Rejected','否决')}</p><small>${t('Laurels claimed','已领取桂冠')} ${Number(vote.coinsClaimed)||0} · ${esc(typeof vote.at==='string'?vote.at.slice(0,10):'—')}</small></section>`:`<section class="feature-card senate-vote"><h3>${t('Vote on the grain motion','表决粮食议案')}</h3><p>${t('After hearing the grain petition, propose one measure. The 36-seat game vote uses current civic support; 19 votes pass.','粮食诉状审理后可提出一项措施。36席的游戏化表决依据当前城邦支持度；19票通过。')}</p><div class="senate-motions">${Object.entries(GRAIN_MOTIONS).map(([id,motion])=>{const count=projectGrainVote(profile,id);return `<button data-grain-motion="${id}"><strong>${esc(n(motion.name))}</strong><span>${count.yes} ${t('for','赞成')} / ${count.no} ${t('against','反对')} · ${count.passed?t('Projected to pass','预计通过'):t('Projected to fail','预计未通过')}</span></button>`}).join('')}</div><small>${t('One formal vote per city profile. Prior rulings change the count; this is an abstract game model, not a reconstruction of the historical Senate.','每份城邦档案只有一次正式表决。先前裁决会改变票数；这是抽象游戏模型，并非历史元老院程序的复原。')}</small></section>`;
 return `<div class="panel-head"><span>CVRIA IVLIA</span><h2>${t('The Senate sits','元老院开议')}</h2><p>${t('Choose a case from the docket. Your rulings change support and may return as a legacy of their own.','从案卷中选择要审理的案件。裁决会改变支持率，也可能在未来留下后果。')}</p></div><div class="politics">${Object.entries(profile.politics).map(([key,value])=>`<div><span>${esc(n(politicsNames[key]||[key,key]))}</span><b>${value}</b><i style="--amount:${value}%"></i></div>`).join('')}</div>${docket}${petition?`<article class="petition"><span>${t('PENDING PETITION','待审呈请')} · ${pending.length} ${t('remaining','待处理')}</span><h3>${esc(n(petition.title))}</h3>${petition===land?.next?'<small class="returning-army">'+esc(returningArmy(land.runId))+'</small>':''}<p>${esc(n(petition.text))}</p><div class="petition-choices">${petition.choices.map((choice,i)=>`<button data-petition="${petition.id}" data-choice="${i}">${esc(n(choice))}</button>`).join('')}</div></article>`:`<article class="petition"><h3>${waiting?t('The Senate adjourns','元老院暂时休会'):t('The docket is closed','案卷已结')}</h3><p>${t('All available petitions have been heard. The rulings are recorded below.','目前可审的诉状均已处理，裁决记录见下方。')}</p></article>`}${landWait}${estateWait}${motionHtml}${pause}${emergency?.remaining?'<p class="decree-wait">'+t('The decree returns for review after one other ruling or a newly archived campaign of at least 12 months.','再审理一案或新归档一场至少 12 个月的战役后，元老院将复议紧急法令。')+'</p>':''}<div class="decision-log">${profile.decisions.slice().reverse().map(civicRecord).join('')}</div>`;
}
function archiveHtml(){return archivePanelHtml(profile,lang)}
function archHtml(){return triumphalArchHtml(profile,lang)}
function campDrillHtml(){
 const drill=profile.campDrill,scene=drill?.status==='active'?CAMP_DRILL_STAGES[drill.stage]:null;
 const record=drill?.answers?.length?`<ol class="camp-drill-record">${drill.answers.map((answer,index)=>{const part=CAMP_DRILL_STAGES[index],choice=part.choices[answer];return `<li><strong>${esc(n(part.title))}</strong><span>${esc(n(choice.label))}</span><small>${esc(n(choice.result))}</small></li>`}).join('')}</ol>`:'';
 const body=scene?`<div class="camp-drill-progress">${t('Station','阶段')} ${drill.stage+1} / ${CAMP_DRILL_STAGES.length}</div><h4>${esc(n(scene.title))}</h4><p>${esc(n(scene.text))}</p><div class="petition-choices">${scene.choices.map((choice,index)=>`<button data-drill-choice="${index}">${esc(n(choice.label))}</button>`).join('')}</div>`:
 drill?.status==='complete'?`<div class="camp-drill-result"><strong>${esc(n(CAMP_DRILL_GRADES[drill.grade].name))}</strong><p>${esc(n(CAMP_DRILL_GRADES[drill.grade].summary))}</p><p>${t('Score','得分')} ${drill.score} / 6 · ${t('Best','最佳')} ${profile.campDrillBest} / 6 · ${t('Laurels claimed','已领取桂冠')} ${drill.coinsClaimed}</p></div><button data-drill-start="1">${t('Replay the exercise','重做演练')}</button>`:
 `<p>${t('Three decisions test how the camp handles dated reports, provisions and fatigue. The exercise is fictional and gives no campaign combat bonus.','三项决策考验军营如何处理有日期的报告、粮秣与疲劳。演练为虚构内容，不提供战役战斗加成。')}</p><button data-drill-start="1">${t('Begin logistics exercise','开始后勤演练')}</button>${profile.rewards.includes('camp:drill')?`<small>${t('An earlier drill reward is already recorded.','此前的演练奖励已记录。')}</small>`:''}`;
 return `<div class="feature-card camp-drill"><h3>${t('Camp readiness exercise','军营准备演练')}</h3>${body}${record}<small>${t('One Laurel reward per Legacy profile; replays keep the best score.','每份遗产档案仅可领取一次桂冠奖励；重玩会保留最高得分。')}</small></div>`;
}
function campHtml(){return `<div class="panel-head"><span>CASTRA</span><h2>${t('Military Camp','军营')}</h2><p>${t('Inspect veterans, standards and camp exercises.','检阅老兵、军旗与军营演练。')}</p></div>${veteranHallHtml(profile,lang)}${veteranDebriefHtml(profile,lang)}<div class="feature-card"><h3>${t('Legion standard','军团旗帜')}</h3><div class="camp-standard-preview"><span class="camp-standard-pole">${profile.banner==='eagle'?eagleMark({size:36}):'✦'}</span><div><strong>${profile.banner==='eagle'?t('Eagle standard equipped','已装备鹰旗'):t('Classic standard equipped','已装备经典军旗')}</strong><small>${t('Roman army flags keep their faction insignia. Change the decoration in the shop wardrobe.','罗马军旗保留阵营徽记。可在商店衣橱切换装饰。')}</small></div></div></div>${campDrillHtml()}`}
function templeHtml(){
 const record=profile.templeFestival,date=value=>typeof value==='string'?esc(value.slice(0,10)):'—';
 const content=!record?`<p>${t('Plan a fictional civic festival. The treasury choice, local consultation and final priority will shape the permanent city record.','筹办一场虚构的城邦节庆。经费选择、地方协商与最终优先事项会改变永久城邦记录。')}</p><div class="petition-choices">${Object.entries(FESTIVAL_PLANS).map(([id,item])=>`<button data-festival-step="begin" data-festival-plan="${id}" ${profile.coins<item.cost?'disabled':''}>${esc(n(item.name))} · ${item.cost} ◉</button>`).join('')}</div>`:
 record.status==='planning'?`<p>${t('Prepared','已筹备')} ${date(record.openedAt)} · ${esc(n(FESTIVAL_PLANS[record.plan]?.name))} · ${record.spent} ◉</p><p>${t('Who should shape the public program?','谁来参与制定公共活动安排？')}</p><div class="petition-choices">${Object.entries(FESTIVAL_COUNSELS).map(([id,item])=>`<button data-festival-step="counsel" data-festival-counsel="${id}">${esc(n(item.name))}</button>`).join('')}</div>`:
 record.status==='ready'?`<p>${t('Consultation recorded','协商已记录')} ${date(record.counseledAt)} · ${esc(n(FESTIVAL_COUNSELS[record.counsel]?.name))}</p><p>${t('How should the final resources be used?','剩余资源应如何使用？')}</p><div class="petition-choices">${Object.entries(FESTIVAL_PRIORITIES).map(([id,item])=>`<button data-festival-step="settle" data-festival-priority="${id}">${esc(n(item.name))}</button>`).join('')}</div>`:
 `<p>${t('Festival record sealed','节庆记录已封存')} ${date(record.settledAt)} · ${esc(n(FESTIVAL_PLANS[record.plan]?.name))} · ${esc(n(FESTIVAL_COUNSELS[record.counsel]?.name))} · ${esc(n(FESTIVAL_PRIORITIES[record.priority]?.name))}</p><p>${t('Permanent civic effects','永久城邦影响')}: ${Object.entries(record.effects||{}).map(([key,amount])=>`${esc(n(politicsNames[key]||[key,key]))} ${amount>=0?'+':''}${amount}`).join(' · ')} · ${t('Laurels claimed','已领取桂冠')} ${record.coinsClaimed||0}</p>`;
 return `<div class="panel-head"><span>TEMPLA ROMAE</span><h2>${t('Temple District','神庙区')}</h2><p>${t('Civic rites sponsor the public games.','公共祭仪为赛会提供赞助。')}</p></div><div class="feature-card temple-festival"><h3>${t('Festival of Mars · civic scenario','马尔斯节庆 · 城邦情景')}</h3>${content}<small>${t('This city exercise is fictional. Cicero’s De Legibus 2.19 proposes rules for public and private rites; it does not document this festival or its effects.','这项城邦活动为虚构情景。西塞罗《论法律》2.19提出公私祭仪的规则，并不记载本节庆或其效果。')} <a href="https://ancientlibrary.net/cicero-de-legibus/2/" target="_blank" rel="noopener noreferrer">${t('Primary text','原始文本')}</a></small></div><div class="feature-card"><h3>${t('Circus of Mars','马尔斯赛马场')}</h3><p>${owned('circus')?t('The Circus is open for races.','赛马场已开放。'):t('Build the Circus to hold chariot races.','建造赛马场即可举办战车比赛。')}</p></div>`;
}
function activityHtml(building){
 const cases=availableActivities(profile,building),records=cases.map(activity=>({activity,record:profile.activities?.find(item=>item.id===activity.id)})),completed=records.filter(item=>item.record),next=records.find(item=>!item.record)?.activity;
 if(!cases.length)return '';
 const archive=completed.length?`<details class="civic-activity-record"><summary>${t('Civic record','城邦记录')} · ${completed.length}</summary><ol>${completed.slice().reverse().map(({activity,record})=>{
  const choice=activity.choices[record.choice],effects=record.effects&&typeof record.effects==='object'&&!Array.isArray(record.effects)?Object.entries(record.effects).filter(([key,value])=>politicsNames[key]&&Number.isFinite(value)&&value!==0):null;
  const impact=effects?effects.length?effects.map(([key,value])=>`${esc(n(politicsNames[key]))} ${value>0?'+':''}${value}`).join(' · '):t('No civic statistic changed','城邦数值没有变化'):t('Earlier record; exact changes were not stored','旧档案未保存具体变化');
  const reward=Number.isFinite(record.coinsClaimed)?`${t('Laurels claimed','已领取桂冠')} ${record.coinsClaimed}`:profile.rewards.includes(`activity:${activity.id}`)?t('Laurel reward recorded in earlier save','旧档案已记录桂冠奖励'):t('No Laurel reward','未获桂冠奖励');
  return `<li><strong>${esc(n(activity.title))}</strong><small>${esc(typeof record.at==='string'?record.at.slice(0,10):'—')}</small><span>${t('Choice','选择')}: ${esc(n(choice)||'—')}</span><span>${t('Civic impact','城邦影响')}: ${impact}</span><small>${reward}</small></li>`;
 }).join('')}</ol></details>`:'';
 return `<div class="feature-card civic-activity"><h3>${next?.requiresDecision?t('Appeal docket','上诉案卷'):t('Civic exercises','城邦活动')} · ${cases.length-completed.length} ${t('remaining','待处理')}</h3>${next?`<h4>${esc(n(next.title))}</h4><p>${esc(n(next.text))}</p><div class="petition-choices">${next.choices.map((choice,index)=>`<button data-activity="${next.id}" data-activity-choice="${index}">${esc(n(choice))}</button>`).join('')}</div>`:`<p>${t('All exercises are recorded in this city.','此城区的活动均已记录。')}</p>`}<small>${t('Choices change the permanent civic record; rewards can be claimed once.','选择会改变永久城邦记录；奖励只能领取一次。')}</small>${archive}</div>`
}
function libraryInquiryHtml(){
 const record=profile.libraryInquiry,stage=record?.status==='active'?INQUIRY_STAGES[record.stage]:null;
 const history=record?.answers?.length?`<ol class="camp-drill-record">${record.answers.map((answer,index)=>{const part=INQUIRY_STAGES[index],choice=part.choices[answer];return `<li><strong>${esc(n(part.title))}</strong><span>${esc(n(choice.label))}</span><small>${esc(n(choice.result))}</small></li>`}).join('')}</ol>`:'';
 const body=stage?`<div class="camp-drill-progress">${t('Source question','史料问题')} ${record.stage+1} / ${INQUIRY_STAGES.length}</div><h4>${esc(n(stage.title))}</h4><p>${esc(n(stage.text))}</p><div class="petition-choices">${stage.choices.map((choice,index)=>`<button data-library-answer="${index}">${esc(n(choice.label))}</button>`).join('')}</div>`:
 record?.status==='complete'?`<p>${record.score>=4?t('The source dossier is ready for the Museum.','史料审读卷已可收入博物馆。'):t('The dossier needs a clearer distinction between evidence and interpretation.','卷宗仍需更清楚地区分证据与解释。')}</p><p>${t('Score','得分')} ${record.score} / 6 · ${t('Best','最佳')} ${profile.libraryInquiryBest} / 6 · ${t('Attempts','尝试次数')} ${profile.libraryInquiryRuns} · ${t('Laurels claimed','已领取桂冠')} ${record.coinsClaimed||0}</p><button data-library-start="1">${t('Review another copy','重新审读')}</button>`:
 `<p>${t('Read a real campaign passage, assess its author, then label a modern Museum model. A careful dossier can earn a collectible.','阅读真实战役史料，判断作者立场，再为博物馆的现代模型撰写说明。审读严谨即可获得一件藏品。')}</p><button data-library-start="1">${t('Begin source inquiry','开始史料审读')}</button>`;
 return `<section class="feature-card library-inquiry"><h3>${t('Massilia · source inquiry','马赛 · 史料审读')}</h3>${body}${history}<small>${t('The source is Caesar’s participant account. This challenge does not change campaign research or reveal hidden campaign information. One Laurel reward per Legacy profile.','史料来自凯撒这位参战者的记述。此挑战不改变战役研究，也不透露战役隐藏信息。每份遗产档案仅可领取一次桂冠奖励。')} <a href="${esc(INQUIRY_SOURCE.url)}" target="_blank" rel="noopener noreferrer">${esc(n(INQUIRY_SOURCE.name))}</a></small></section>`;
}
function libraryHtml(){return libraryCodexHtml(lang,libraryBranch,librarySelection)+libraryInquiryHtml()}
function harborHtml(){return harborOfficeHtml(profile,lang)}
function courtHtml(){
 const reviewStatus=profile.rewards.includes('court:review')
  ?`<p>${t('Transparent record published · 40 Laurels claimed','透明记录已公布 · 40桂冠金币已领取')}</p>`
  :`<button data-review="1">${t('Publish transparent record','公布透明记录')}</button>`;
 const record=boundaryCase(profile),sources={registry:['Archive boundary register','档案馆界址簿'],survey:['Surveyor’s sketch','测量员草图']},verdicts={provisional:['Shared access pending further hearing','待进一步听证前暂准共同通行'],public:['Award the disputed strip to the public granary','将争议地带判给公共粮仓'],private:['Award the disputed strip to the private claimant','将争议地带判给私人申诉人']};
 const date=value=>typeof value==='string'?esc(value.slice(0,10)):'—';
 const evidence=(Array.isArray(record?.evidence)?record.evidence:[]).map((source,index)=>`<li>${date(index===0?record.openedAt:record.corroboratedAt)} · ${esc(n(sources[source]||[source,source]))}</li>`).join('');
 const caseBody=!record?`<p>${t('A fictional public granary and a neighbor claim the same riverside strip. Choose the first record to inspect. Neither document alone proves fraud.','一座虚构的公共粮仓与邻户主张同一块河边土地。先选择查验的记录；任何单份文书都不能证明舞弊。')}</p><div class="petition-choices"><button data-boundary="begin" data-source="registry" ${profile.coins<BOUNDARY_COSTS.registry?'disabled':''}>${t(`Inspect register · ${BOUNDARY_COSTS.registry} Laurels`,`查验界址簿 · ${BOUNDARY_COSTS.registry}桂冠`)}</button><button data-boundary="begin" data-source="survey" ${profile.coins<BOUNDARY_COSTS.survey?'disabled':''}>${t(`Inspect survey · ${BOUNDARY_COSTS.survey} Laurels`,`查验测绘图 · ${BOUNDARY_COSTS.survey}桂冠`)}</button></div>`:
 record.status==='open'?`<p>${t('Case opened','案卷立案')} ${date(record.openedAt)} · ${t('First source','首份来源')}: ${esc(n(sources[record.source]||['Unknown','未知']))}</p><ol class="dossier-evidence">${evidence}</ol><p>${record.corroborated?t('Both documents disagree about access. The conflict is real; neither establishes who altered the boundary or why.','两份文书对通行权的记载不一致。冲突确实存在，但仍无法查明是谁改变界址以及原因。'):t('Only one document is on file. A final award now carries greater political risk.','目前仅有一份文书。现在直接判定归属，政治风险更高。')}</p>${record.corroborated?'':`<button data-boundary="corroborate" ${profile.coins<BOUNDARY_COSTS.corroboration?'disabled':''}>${t(`Check the independent record · ${BOUNDARY_COSTS.corroboration} Laurels`,`核查另一份独立记录 · ${BOUNDARY_COSTS.corroboration}桂冠`)}</button>`}<div class="petition-choices">${Object.entries(verdicts).map(([id,name])=>`<button data-boundary="close" data-verdict="${id}">${esc(n(name))}</button>`).join('')}</div><small>${t('A temporary order preserves access; a final award may satisfy one side and anger another. Checking both records reduces, but cannot erase, uncertainty.','临时裁定可维持通行；最终归属可能使一方满意、另一方不满。核查两份记录能减少但无法消除不确定性。')}</small>`:
 `<p>${t('Case closed','案件已结')} ${date(record.closedAt)} · ${esc(n(verdicts[record.verdict]||['Unknown ruling','未知裁决']))}</p><ol class="dossier-evidence">${evidence}</ol><p>${t('Independent cross-check','独立交叉核查')}: ${record.corroborated?t('yes','已做'):t('no','未做')} · ${t('Laurels claimed','已领取桂冠')} ${Number(record.coinsClaimed)||0}</p><p>${Object.entries(record.effects||{}).map(([key,value])=>`${esc(n(politicsNames[key]||[key,key]))} ${value>=0?'+':''}${Number(value)||0}`).join(' · ')}</p>`;
 return `<div class="panel-head"><span>BASILICA</span><h2>${t('Court of Appeals','上诉法庭')}</h2></div><div class="feature-card"><h3>${t('Review civic rulings','复核民事裁决')}</h3><p>${t('The Curia has decided','元老院已裁决')} ${profile.decisions.length} ${t('petitions. Corruption stands at','件诉状。腐败指数')} ${profile.politics.corruption}.</p>${reviewStatus}</div><div class="feature-card boundary-case"><h3>${t('Tiber boundary case · fictional','台伯河界址案 · 虚构')}</h3>${caseBody}</div>`;
}
function intelligenceHtml(){
 const courier=courierHtml(profile,{t,n,esc,politicsNames}),sealed=courierFile(profile)?.status==='closed';
 const dossier=harborDossier(profile),evidenceNames={'registry-copy':['Copied harbor manifest: the seal differs from the fee register; error or tampering remains possible.','港口货单副本：封印与收费簿不符；仍可能是誊录错误或有人篡改。'],'dockhand-claim':['Dockhand testimony: a seal was replaced after dark, but the witness cannot name who ordered it.','码头工人证词：夜间有人换过封印，但证人无法指出是谁下令。']};
 const routeNames={registry:['registry inspection','查验账册'],informant:['dockside inquiry','码头访查']},verdictNames={audit:['Confidential audit','秘密审计'],accuse:['Public allegation of fraud','公开提出舞弊指控'],close:['Close as unproven','证据不足结案']};
 const date=value=>typeof value==='string'?esc(value.slice(0,10)):'—';
 const evidence=(Array.isArray(dossier?.evidence)?dossier.evidence:[]).map((id,index)=>`<li><small>${date(index===0?dossier.startedAt:dossier.corroboratedAt)} · ${t('unverified source','未经核实来源')}</small><br>${esc(n(evidenceNames[id]||['Unverified note','未经核实的笔记']))}</li>`).join('');
 const active=!dossier?`<p>${t('A fictional harbor seal appears on two inconsistent records. Choose an initial source; neither route identifies a culprit.','虚构港口案中，两份记录的封印似乎不一致。先选择调查来源；任何路线都不会直接确认嫌疑人。')}</p><div class="petition-choices"><button data-dossier="begin" data-route="registry" ${profile.coins<HARBOR_COSTS.registry?'disabled':''}>${t(`Inspect registry · ${HARBOR_COSTS.registry} Laurels`,`查验账册 · ${HARBOR_COSTS.registry}桂冠`)}</button><button data-dossier="begin" data-route="informant" ${profile.coins<HARBOR_COSTS.informant?'disabled':''}>${t(`Question dockhand · ${HARBOR_COSTS.informant} Laurels`,`询问码头工人 · ${HARBOR_COSTS.informant}桂冠`)}</button></div>`:
 dossier.status==='open'?`<p>${t('Opened','立案')} ${date(dossier.startedAt)} · ${esc(n(routeNames[dossier.route]||['unknown source','未知来源']))}</p><ol class="dossier-evidence">${evidence}</ol><p>${dossier.corroborated?t('The two sources independently support an inconsistent seal. They still do not prove who changed it or why.','两条独立线索支持封印不一致，但仍不能证明是谁更换或出于什么目的。'):t('Only one source is on file. A public allegation now risks a serious loss of reputation.','目前只有一条来源。此时公开指控，声望损失风险较高。')}</p>${dossier.corroborated?'':`<button data-dossier="corroborate" ${profile.coins<HARBOR_COSTS.corroboration?'disabled':''}>${t(`Cross-check independent source · ${HARBOR_COSTS.corroboration} Laurels`,`独立交叉核查 · ${HARBOR_COSTS.corroboration}桂冠`)}</button>`}<div class="dossier-verdicts"><button data-dossier="close" data-verdict="audit">${t('Order confidential audit','下令秘密审计')}</button><button data-dossier="close" data-verdict="accuse">${t('Allege fraud publicly','公开提出舞弊指控')}</button><button data-dossier="close" data-verdict="close">${t('Close as unproven','证据不足结案')}</button></div><small>${t('An audit can reduce corruption; an unsupported public allegation hurts reputation. Closing the case leaves possible corruption unresolved.','审计可能减少腐败；缺乏互证的公开指控会损害声望。结案可能让腐败疑点悬而未决。')}</small>`:
 `<p>${t('The case is sealed. Its evidence and ruling are preserved below.','案卷已封存。线索和裁决保存在下方。')}</p>`;
 const archive=dossier?.status==='closed'?`<article class="dossier-record"><strong>${t('Harbor seal dossier','港口封印密报')} · ${date(dossier.closedAt)}</strong><p>${t('Initial route','初始路线')}: ${esc(n(routeNames[dossier.route]||['unknown source','未知来源']))} · ${t('Independent cross-check','独立交叉核查')}: ${dossier.corroborated?t('yes','已做'):t('no','未做')}</p><ol class="dossier-evidence">${evidence}</ol><p>${t('Ruling','裁决')}: ${esc(n(verdictNames[dossier.verdict]||['unknown','未知']))} · ${t('Laurels claimed','已领取桂冠')} ${Number(dossier.coinsClaimed)||0}</p></article>`:`<p>${t('No sealed reports yet.','尚无封存密报。')}</p>`;
 return `<div class="panel-head"><span>OFFICIVM OCCVLTVM</span><h2>${t('Intelligence Office','情报局')}</h2></div><div class="feature-card"><h3>${t('Source discipline drill','消息来源训练')}</h3><p>${t('An old rumor and a fresh independent scout report disagree. Which deserves more confidence?','旧传闻与最新独立斥候报告矛盾。哪个更可信？')}</p><button data-intel="fresh">${t('Fresh independent report','最新独立报告')}</button><button data-intel="rumor">${t('Old rumor','旧传闻')}</button></div><div class="feature-card intelligence-dossier"><h3>${t('Side mission · harbor seal','支线调查 · 港口封印')}</h3>${active}</div>${sealed?'':courier}<div class="feature-card dossier-archive"><h3>${t('Secret reports archive','秘密报告档案')}</h3>${archive}${sealed?courier:''}</div>`;
}
function palaceHtml(){
 const council=palaceCouncil(profile),date=value=>typeof value==='string'?esc(value.slice(0,10)):'—';
 const hearing=!council?`<p>${t('A fictional succession dispute asks who should be heard before power changes hands. Convening the council costs 20 Laurels.','一场虚构的继承争议要求先决定听取谁的意见。召集议事会消耗20桂冠金币。')}</p><div class="petition-choices">${Object.entries(COUNCIL_AUDIENCES).map(([id,entry])=>`<button data-council="convene" data-audience="${id}" ${profile.coins<COUNCIL_COST?'disabled':''}>${esc(n(entry.name))} · ${COUNCIL_COST} ◉</button>`).join('')}</div>`:
 council.status==='consultation'?`<p>${t('Consulted','已听取')} ${esc(n(COUNCIL_AUDIENCES[council.audience].name))} · ${date(council.openedAt)}</p><p>${esc(n(COUNCIL_AUDIENCES[council.audience].view))}</p><p>${t('Their view is one interest, not proof of public consent. Choose a proposed charter.','他们的观点只代表一种利益，并不能证明全民同意。请选择拟议宪章。')}</p><div class="petition-choices">${Object.entries(COUNCIL_CHARTERS).map(([id,entry])=>`<button data-council="draft" data-charter="${id}">${esc(n(entry.name))}</button>`).join('')}</div>`:
 council.status==='objection'?`<p>${t('Drafted','已起草')} ${date(council.draftedAt)} · ${esc(n(COUNCIL_CHARTERS[council.charter].name))}</p><p>${t('Opponents question whether this arrangement will endure. Answer their objection before the charter takes effect.','反对者质疑这项安排能否持久。请在宪章生效前回应异议。')}</p><div class="petition-choices">${Object.entries(COUNCIL_RESPONSES).map(([id,entry])=>`<button data-council="settle" data-response="${id}">${esc(n(entry.name))}</button>`).join('')}</div><small>${t('Publishing favors public trust; a review clause strengthens oversight but slows acceptance.','公开有利于民众信任；复核条款加强监督，却会放缓接受过程。')}</small>`:
 `<p>${t('Council record sealed','议事记录已封存')} · ${date(council.settledAt)}</p><p>${t('Heard','听取')} ${esc(n(COUNCIL_AUDIENCES[council.audience]?.name))} · ${t('Charter','宪章')} ${esc(n(COUNCIL_CHARTERS[council.charter]?.name))} · ${t('Response','回应')} ${esc(n(COUNCIL_RESPONSES[council.response]?.name))}</p><p>${t('Permanent civic effects','永久城邦影响')}: ${Object.entries(council.effects||{}).map(([key,change])=>`${esc(n(politicsNames[key]||[key,key]))} ${change>=0?'+':''}${change}`).join(' · ')} · ${t('Laurels claimed','已领取桂冠')} ${council.coinsClaimed||0}</p>`;
 return `<div class="panel-head"><span>DOMVS PVBLICA</span><h2>${t('State Residence','国政官邸')}</h2></div><div class="feature-card"><h3>${t('Seat of memory','记忆之座')}</h3><p>${t('Choose an alternate-history challenge in the shop and prepare a new campaign.','在商店解锁架空历史挑战，筹备新战役。')}</p>${profile.purchases.includes('scenario-rubicon')?`<p>${t('Alternate opening: Caesar holds northern Italy. Your levies defend Arretium while Rome faces a shortage of money and grain. The result is unscripted.','架空开局：凯撒控制北意大利，你的征召军驻守阿雷提乌姆，罗马国库与粮食紧张。结果不预设。')}</p><button data-scenario="scenario-rubicon">${t('Begin Rubicon under siege','开始卢比孔河危局')}</button>`:''}</div><div class="feature-card palace-council"><h3>${t('Succession council · fictional civic scenario','继承议事会 · 虚构城邦情景')}</h3>${hearing}</div>`;
}
function scenarioButtons(){return profile.purchases.includes('scenario-pharsalus')?`<div class="feature-card"><h3>${t('Thessaly · 48 BCE','色萨利 · 前48年')}</h3><p>${t('A historically inspired Greek theater start with alternate deployment; the outcome is not scripted.','历史背景启发的希腊战区开局；部署为游戏改编，结果不预设。')}</p><button data-scenario="scenario-pharsalus">${t('Begin Thessaly campaign','开始色萨利战役')}</button></div>`:''}
function raceTrackSelect(){return profile.purchases.includes('race-tight')?`<label>${t('Circuit','赛道')} <select id="race-track"><option value="oval">${t('Circus of Mars','马尔斯赛马场')}</option><option value="tight">${t('Narrow circuit','狭窄赛道')}</option></select></label>`:''}
function chosenTrack(){return document.querySelector('#race-track')?.value||'oval'}
function raceButtons(){
 const actions=[
  ['ArrowLeft','↶',t('Turn left','左转')],
  ['ArrowRight','↷',t('Turn right','右转')],
  ['ArrowDown',t('BRAKE','制动'),t('Brake','制动')],
  ['ArrowUp',t('GO','加速'),t('Accelerate','加速')],
  ['Space',t('BURST','冲刺'),t('Burst','冲刺')]
 ];
 return actions.map(([key,text,label])=>`<button disabled data-key="${key}" aria-label="${label}" title="${label}">${text}</button>`).join('');
}
function raceInputs(){
 const pause=document.querySelector('#race-pause'),stage=document.querySelector('.race-stage');
 const buttons=[...document.querySelectorAll('.race-controls button')];
 const pointers=new Map();
 const reset=disabled=>{
  pointers.clear();
  for(const button of buttons){button.disabled=disabled;button.classList.remove('pressed')}
 };
 function paused(value){
  reset(value);
  stage.classList.toggle('paused',value);
  pause.textContent=value?t('Resume · P','继续 · P'):t('Pause · P','暂停 · P');
 }
 pause.hidden=false;
 if(window.innerHeight<=540)stage.closest(".race-console").scrollIntoView({block:"center"});
 pause.onclick=()=>race?.setPaused(!race.paused);
 paused(false);
 for(const button of buttons){
  const key=button.dataset.key;
  button.onpointerdown=e=>{
   if(!race||race.paused||e.button!==0)return;
   e.preventDefault();
   button.setPointerCapture(e.pointerId);
   pointers.set(e.pointerId,key);
   button.classList.add('pressed');
   race.control(key,true);
  };
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
   if(pointers.get(e.pointerId)!==key)return;
   pointers.delete(e.pointerId);
   if([...pointers.values()].includes(key))return;
   button.classList.remove('pressed');
   race?.control(key,false);
  };
  button.oncontextmenu=e=>e.preventDefault();
 }
 return {paused,finish(){reset(true);pause.hidden=true;stage.classList.remove('paused')}};
}
function rosterHonors(){
 return raceInvitations(profile.race).map(({name,earned,condition})=>{
  const retired=profile.race.eliminated.includes(name);
  const status=retired?t('Eliminated','已淘汰'):earned?t('Available','已加入'):condition[lang==='zh'?1:0];
  return `<span>${name} · ${status}</span>`;
 }).join('');
}
function circusHtml(){const available=selectableDrivers(profile.race.eliminated,profile.race),rivals=raceRivals(available[0],profile.race.eliminated),rivalText=rivals.join(' · ');return `<div class="panel-head"><span>CIRCVS MARTIS</span><h2>${t('Chariot racing','战车竞速')}</h2><p>${t('Three laps · five drivers. Stay on the marked track to count a lap; clean driving wins crowd favor, which improves stamina recovery and can add a podium bonus. Wheel damage can end the race. Last place is led away, never shown graphically.','三圈 · 五名车手。只有沿赛道连续行驶才计圈；干净驾驶可赢得观众支持，提高体力恢复并增加前三名奖励。车轮损坏可能导致退赛。末位者被带离场外，不展示血腥画面。')}</p></div><div class="race-card"><label>${t('Driver','车手')} <select id="race-driver">${available.map(x=>`<option value="${x}">${x}</option>`).join('')}</select></label><div id="race-invitations">${rosterHonors()}</div><p id="race-opponents">${t('Opponents','对手')}: ${rivalText}</p>${profile.purchases.includes('race-festival')?`<label class="festival-choice"><input id="festival-class" type="checkbox">${t('Festival challenge · faster rivals, +30 podium laurels','节庆挑战 · 对手更快，前三名额外得30桂冠')}</label>`:''}${raceTrackSelect()}<button id="race-start">${t('START RACE','开始比赛')}</button><div class="race-console"><div class="race-toolbar"><div id="race-hud">${t('Use arrows or touch controls.','使用方向键或触控按钮。')}</div><button hidden id="race-pause" aria-keyshortcuts="P"></button></div><div class="race-stage"><canvas id="race-canvas" width="760" height="430" aria-label="${t('Top-down chariot race','俯视战车竞速')}"></canvas><div class="race-curtain" role="status">${t("RACE PAUSED","比赛已暂停")}</div></div><div class="race-controls">${raceButtons()}</div></div><div id="race-result" role="status"></div><small>${t('Base rewards: first 100, second 60, third 35, fourth 15 Laurels. Strong crowd favor adds up to 15 to the podium; last earns none.','基础奖励：第一名100、第二名60、第三名35、第四名15桂冠金币。观众支持高时，前三名最多再得15；末位无奖励。')}</small></div>`}
function refreshRaceRoster(preferred){
 const input=document.querySelector('#race-driver');if(!input)return;
 const available=selectableDrivers(profile.race.eliminated,profile.race),choice=available.includes(preferred||input.value)?preferred||input.value:available[0];
 input.replaceChildren(...available.map(name=>{const option=document.createElement('option');option.value=name;option.textContent=name;return option}));
 input.value=choice;
 document.querySelector("#race-invitations").innerHTML=rosterHonors();
 document.querySelector('#race-opponents').textContent=`${t('Opponents','对手')}: ${raceRivals(choice,profile.race.eliminated).join(' · ')}`;
}
const districtUses={
 camp:['Inspect veterans, choose standards and run drills.','检阅老兵、选择军旗，组织演练。'],
 museum:['Build the Museum to open galleries and curate your collection. Earned achievements from completed campaigns are available below.','建造博物馆后可开放展厅、陈列藏品。已结算战役的成就可在下方查阅。'],
 temple:['Plan a civic festival and decide how to fund it.','筹办城邦节庆，决定经费来源。'],
 circus:['Race chariots in the Circus of Mars.','在战车赛马场参加竞速。'],
 library:['Explore the codex and investigate historical questions.','查阅典籍，探究历史问题。'],
 harbor:['Plan maritime trade from the harbor office.','在港务局规划海上贸易。'],
 court:['Hear a legal dispute and publish your judgment.','审理纠纷，公布裁决。'],
 intelligence:['Investigate discrepancies in the harbor records.','调查港口记录中的疑点。'],
 palace:['Convene a council to hear a succession dispute.','召集议事会，听取继承争议。']
};
function constructionHtml(id){
 const b=BUILDINGS[id],missing=b.requires&&!owned(b.requires),shortfall=Math.max(0,b.price-profile.coins);
 const prerequisite=missing?n(BUILDINGS[b.requires].name):'';
 return `<section class="city-plan">
  <div class="plan-art">${cityArchitecture(id)}</div>
  <div><small>${t('PERMANENT CITY BUILDING','永久城建')}</small>
  <h2>${esc(n(b.name))}</h2><p>${esc(n(districtUses[id]))}</p>
  <p class="plan-budget"><span>${t('Cost','造价')} ${b.price} ◉</span> <span>${shortfall?t('Still needed','还差'):t('Balance after purchase','购入后余额')} ${shortfall||profile.coins-b.price} ◉</span></p>
  ${missing?`<p>${t('Build this district first','请先建造')} · ${esc(prerequisite)}</p><button data-building="${b.requires}">${t('View','查看')} ${esc(prerequisite)}</button>`:''}
  <button data-buy="${id}" ${missing||shortfall?'disabled':''}>${t('BUILD','建造')} · ${b.price} ◉</button>
  <button data-shop="1">${t('OPEN SHOP','打开商店')}</button></div>
 </section>`;
}
function buildingHtml(){if(selected==='museum')return museumHtml();if(!owned(selected))return constructionHtml(selected);return (({curia:curiaHtml,archive:archiveHtml,arch:archHtml,camp:campHtml,museum:museumHtml,temple:templeHtml,circus:circusHtml,library:libraryHtml,harbor:harborHtml,court:courtHtml,intelligence:intelligenceHtml,palace:palaceHtml})[selected]?.()||'')+activityHtml(selected)+(selected==='palace'?scenarioButtons():'')}
function cityHtml(){
 const sites=Object.entries(BUILDINGS).map(([id,b])=>{
  const built=owned(id);
  return `<button class="city-building ${built?'built':'foundation'} ${id}" style="--x:${b.position[0]}%;--y:${b.position[1]}%" data-building="${id}" aria-label="${esc(n(b.name))}" aria-description="${built?t('Open','开放'):b.price+t(' Laurel Coins',' 桂冠金币')}"><span class="building-icon" aria-hidden="true">${built?cityArchitecture(id):cityFoundation(id)}</span><strong>${esc(n(b.name))}</strong><small>${built?t('OPEN','开放'):b.price+' ◉'}</small></button>`;
 }).join('');
 return `<div class="city-ground">${sites}<div class="city-watermark">SPQR · ${t('INTERPRETIVE CITY VIEW','罗马城想象图')}</div></div>`;
}
function render(){if(race){race.stop();race=null}document.documentElement.lang=lang==='zh'?'zh-CN':'en';const app=document.querySelector('#app');app.innerHTML=`<header class="hub-header"><a class="hub-brand" href="../">❧ SPQR <span>${t('LEGACY OF ROME','罗马遗产之城')}</span></a><div class="hub-metrics"><span>◉ ${profile.coins.toLocaleString()} <small>${t('LAUREL COINS','桂冠金币')}</small></span><span>⌂ ${profile.buildings.length} / ${Object.keys(BUILDINGS).length} <small>${t('SITES','建筑')}</small></span></div><nav><button id="nav-city" class="${panel==='city'?'active':''}">${t('CITY','城市')}</button><button id="nav-shop" class="${panel==='shop'?'active':''}">${t('SHOP','商店')}</button><button id="nav-archive">${t('ARCHIVE','档案')}</button><button id="nav-museum">${t('MUSEUM','博物馆')}</button><button id="nav-race">${t('RACE','竞速')}</button><button id="nav-lang">${lang==='zh'?'EN':'中文'}</button></nav></header><main class="hub-shell">${panel==='city'?`<div class="city-intro"><p>VRBS ÆTERNA</p><h1>${t('A city built by your choices.','一座因你的抉择而生长的城市。')}</h1><span>${t('Campaigns earn laurels. Rome remembers.','征战赢取桂冠，罗马铭记一切。')}</span></div>${cityHtml()}`:`<section class="hub-panel"><button id="back-city" class="back-city">← ${t('RETURN TO CITY','返回城市')}</button>${panel==='shop'?shopHtml():buildingHtml()}</section>`}</main><footer class="hub-footer"><span>${t('Historical descriptions are educational; campaign trophies and alternate scenarios are game fiction.','史实说明用于历史教育；战役纪念品与架空情景属于游戏虚构。')}</span><button id="new-campaign">${t('NEW 49 BCE CAMPAIGN','新建前49年战役')}</button>${profile.purchases.includes('scenario-rubicon')?`<button data-scenario="scenario-rubicon">${t('RUBICON CHALLENGE','卢比孔河挑战')}</button>`:''}</footer><div class="notice" role="status">${esc(notice)}</div>`;
 if(panel==='shop')document.querySelector('.shop-grid')?.insertAdjacentHTML('afterend',cosmeticHtml());
 document.querySelector('.hub-header nav').insertAdjacentHTML('beforeend',`<button id="profile-export">${t('EXPORT CITY','导出城邦')}</button><button id="profile-import">${t('IMPORT CITY','导入城邦')}</button><input id="profile-file" type="file" accept="application/json,.json" hidden>`);
 document.body.classList.toggle('senate-theme',profile.theme==='senate');document.body.classList.toggle('harbor-theme',profile.theme==='harbor');document.body.classList.toggle('gilded-chronicle',profile.purchases.includes('chronicle-gold'));
 document.querySelector('#nav-city').onclick=()=>navigateTo('city');document.querySelector('#nav-shop').onclick=()=>navigateTo('shop');document.querySelector('#nav-archive').onclick=()=>openBuilding('archive');document.querySelector('#nav-museum').onclick=()=>openBuilding('museum');document.querySelector('#nav-race').onclick=()=>openBuilding('circus');document.querySelector('#nav-lang').onclick=()=>{lang=lang==='zh'?'en':'zh';tryStore(localStorage,'spqr-lang',lang);notice='';render()};document.querySelector('#new-campaign').onclick=()=>beginScenario(null);document.querySelector('#back-city')?.addEventListener('click',()=>navigateTo('city'));
 const downloadCity=(text,filename)=>{
  const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),link=document.createElement('a');
  link.href=url;link.download=filename;document.body.append(link);link.click();
  setTimeout(()=>{link.remove();URL.revokeObjectURL(url)},30000);
 };
 if(cityProtected){
  const warning=document.createElement('section');
  warning.className='feature-card';warning.id='city-recovery';warning.setAttribute('role','alert');
  warning.textContent=t('This city could not be read. The original is protected. Changes here are temporary. Download the original before importing a city backup.','无法读取城邦资料。原记录已保护，当前改动仅临时有效。请先下载原记录，再导入城邦备份。');
  const original=document.createElement('button');
  original.id='city-original';original.textContent=t('Download original','下载原记录');
  original.onclick=()=>downloadCity(lastCity,'spqr-legacy-original.json');
  warning.append(original);document.querySelector('.hub-shell').prepend(warning);
 }
 document.querySelector('#profile-export').onclick=()=>downloadCity(exportProfile(profile),'spqr-legacy-city.json');
 document.querySelector('#profile-import').onclick=()=>document.querySelector('#profile-file').click();
 document.querySelector('#profile-file').onchange=async event=>{
  const file=event.target.files?.[0],expected=lastCity;
  if(!file)return;
  try{
   if(file.size>PROFILE_FILE_BYTES)throw Error('size');
   const imported=importProfile(await file.text());
   if(refreshCity())return;
   if(expected!==lastCity)return notify(t('City changed during import. Select the backup again.','导入期间城邦已更新，请重新选择备份。'));
   if(cityProtected&&!confirm(t('Replace the unreadable city with this backup?','确定要用此备份替换无法读取的城邦记录吗？')))return;
   const bonus=settleMuseumMilestones(imported);
   if(!saveProfile(imported,cityStorage,{replaceSnapshot:expected}))
    return notify(t('Import could not be saved. Your city has not been replaced.','无法保存导入资料，原城邦未被替换。'));
   profile=imported;cityProtected=false;storageFailure=false;
   pendingMuseumBonus=bonus.reduce((sum,item)=>sum+item.coins,0);
   panel='city';notify(t('City profile imported.','城邦资料已导入。'));window.scrollTo(0,0);
  }catch{notify(t('Invalid city profile file.','城邦资料文件无效。'))}
  finally{event.target.value=''}
 };
 document.querySelector('#arch-dedicate')?.addEventListener('click',()=>{const result=dedicateTriumph(profile,document.querySelector('#arch-memorial-choice')?.value);if(result.ok){persist();notify(t('Victory dedicated at the Arch.','胜利已铭刻于凯旋门。'))}else notify(t('Choose a different completed victory.','请选择另一场已完成的胜利。'))});
 document.querySelector('.city-ground')?.addEventListener('focusin',event=>{
  const site=event.target.closest('.city-building');
  if(!site?.matches(':focus-visible'))return;
  const head=document.querySelector('.hub-header').getBoundingClientRect();
  const box=site.getBoundingClientRect();
  if(box.top<head.bottom+8||box.bottom>innerHeight-8)site.scrollIntoView({block:'center'});
 });
 document.querySelectorAll('[data-building]').forEach(el=>el.onclick=()=>openBuilding(el.dataset.building));document.querySelectorAll('[data-shop]').forEach(el=>el.onclick=()=>navigateTo('shop'));
 document.querySelectorAll('[data-buy]').forEach(el=>el.onclick=()=>{
  const id=el.dataset.buy,result=purchase(profile,id);
  if(!result.ok)return notify(t('Unavailable: ','无法购买：')+result.reason);
  persist();
  const fromSite=panel==='building'&&BUILDINGS[id];
  if(fromSite)panel='city';
  notify(t('Purchased. The city has grown.','已购入，城市壮大了。'));
  if(fromSite){
   const site=document.querySelector('.city-building.'+id);
   site.focus({preventScroll:true});
   site.scrollIntoView({block:'center'});
  }
 });
 document.querySelectorAll('[data-apply]').forEach(el=>el.onclick=()=>{if(applyCosmetic(profile,el.dataset.apply)){persist();notify(t('Appearance applied.','外观已应用。'))}});document.querySelector('[data-apply-theme="default"]')?.addEventListener('click',()=>{profile.theme='default';persist();notify(t('Classic city applied.','已应用经典城邦外观。'))});
 document.querySelectorAll('[data-filter]').forEach(el=>el.onclick=()=>{filter=el.dataset.filter;render()});document.querySelectorAll('[data-select-petition]').forEach(el=>el.onclick=()=>{selectedPetitionId=el.dataset.selectPetition;render()});document.querySelectorAll('[data-grain-motion]').forEach(el=>el.onclick=()=>{const result=castGrainVote(profile,el.dataset.grainMotion);if(result.ok){persist();notify(result.passed?t(`Motion passed · +${result.coins} Laurels`,`议案通过 · +${result.coins}桂冠金币`):t('Motion rejected · the city record is updated.','议案未通过 · 城邦档案已更新。'))}});document.querySelectorAll('[data-petition]').forEach(el=>el.onclick=()=>{const result=decidePetition(profile,el.dataset.petition,Number(el.dataset.choice));if(result.ok){persist();notify(t(`Ruling recorded · +${result.gained} Laurels`,`裁决已记录 · +${result.gained}桂冠金币`))}});
 document.querySelectorAll('[data-inspect]').forEach(el=>el.onclick=()=>inspectArtifact(el.dataset.inspect));
 document.querySelectorAll('[data-feature]').forEach(el=>el.onclick=()=>{if(curateArtifact(profile,el.dataset.feature).ok){persist();notify(t('Object placed on display.','藏品已陈列。'))}});
 document.querySelectorAll('[data-unfeature]').forEach(el=>el.onclick=()=>{if(removeFeaturedArtifact(profile,el.dataset.unfeature).ok){persist();notify(t('Object returned to the collection.','藏品已归入馆藏。'))}});
 if(panel==='building'&&selected==='library')bindLibraryCodex(app,{onBranch:branch=>{libraryBranch=branch;librarySelection=branch==='material'?'roadmaking':'legion-training';render()},onSelect:id=>{librarySelection=id;render()}});
 document.querySelector('[data-library-start]')?.addEventListener('click',()=>{if(beginLibraryInquiry(profile).ok){persist();notify(t('Source inquiry opened.','史料审读已开始。'))}});
 document.querySelectorAll('[data-library-answer]').forEach(el=>el.onclick=()=>{const result=answerLibraryInquiry(profile,Number(el.dataset.libraryAnswer));if(!result.ok)return;persist();notify(result.complete?t(`Dossier recorded · ${result.score}/6 · +${result.coins} Laurels`,`卷宗已记录 · ${result.score}/6 · +${result.coins}桂冠金币`):t('Source note recorded.','史料判断已记录。'))});
 document.querySelectorAll('[data-activity]').forEach(el=>el.onclick=()=>{const result=resolveActivity(profile,el.dataset.activity,Number(el.dataset.activityChoice));if(result.ok){persist();notify(result.correct===false?t('Recorded · the poor judgment cost reputation.','已记录 · 判断失当损害了声望。'):t(`Recorded · +${result.coins} Laurels`,`已记录 · +${result.coins}桂冠金币`))}});
 document.querySelectorAll('[data-scenario]').forEach(el=>el.onclick=()=>beginScenario(el.dataset.scenario));
 document.querySelector('[data-drill-start]')?.addEventListener('click',()=>{if(beginCampDrill(profile).ok){persist();notify(t('Exercise opened.','演练已开始。'))}});
 document.querySelectorAll('[data-drill-choice]').forEach(el=>el.onclick=()=>{const result=answerCampDrill(profile,Number(el.dataset.drillChoice));if(!result.ok)return;persist();notify(result.complete?t(`Exercise recorded · ${result.score}/6 · +${result.coins} Laurels`,`演练已记录 · ${result.score}/6 · +${result.coins}桂冠金币`):t('Decision recorded.','决策已记录。'))});
 document.querySelectorAll('[data-veteran-debrief]').forEach(el=>el.onclick=()=>{const result=completeDebrief(profile,el.dataset.runId,Number(el.dataset.veteranDebrief));if(result.ok){persist();notify(t(`Review recorded · +${result.coins} Laurels`,`复盘已记录 · +${result.coins}桂冠金币`))}});
 document.querySelectorAll('[data-festival-step]').forEach(el=>el.onclick=()=>{const step=el.dataset.festivalStep,result=step==='begin'?beginTempleFestival(profile,el.dataset.festivalPlan):step==='counsel'?counselTempleFestival(profile,el.dataset.festivalCounsel):step==='settle'?settleTempleFestival(profile,el.dataset.festivalPriority):{ok:false};if(result.ok){persist();notify(step==='settle'?t(`Festival recorded · +${result.coins} Laurels`,`节庆已归档 · +${result.coins}桂冠金币`):t('Festival decision recorded.','节庆决定已记录。'))}else notify(t('That festival step is unavailable.','该节庆步骤暂不可用。'))});
 document.querySelectorAll('[data-merchant-report]').forEach(el=>el.onclick=()=>{const result=commissionMerchantReport(profile,el.dataset.merchantReport);if(result.ok){persist();notify(t('Dated merchant report filed.','商人快报已归档并标注日期。'))}});
 document.querySelector('[data-trade]')?.addEventListener('click',()=>{if(acquireTyrianCloth(profile).ok){persist();notify(t('Tyrian cloth acquired.','已购入推罗紫布。'))}});
 document.querySelectorAll('[data-harbor-event]').forEach(el=>el.onclick=()=>{if(settleHarborExchange(profile,el.dataset.harborEvent).ok){persist();notify(t('International exchange recorded.','国际往来已记录。'))}});
 document.querySelectorAll('[data-grain-contract]').forEach(el=>el.onclick=()=>{const result=settleGrainContractReview(profile,el.dataset.grainContract);if(result.ok){persist();notify(t(`Contract review recorded · +${result.coins} Laurels`,`承包商复核已归档 · +${result.coins}桂冠金币`))}else notify(t('That review is unavailable.','该复核暂不可用。'))});
 document.querySelector('[data-open-shop]')?.addEventListener('click',()=>navigateTo('shop'));
 document.querySelector('[data-review]')?.addEventListener('click',()=>{if(profile.decisions.length&&claimReward(profile,'court:review',40)){profile.politics.corruption=Math.max(0,profile.politics.corruption-4);persist();notify(t('Public record published · +40 Laurels','公开记录已发布 · +40桂冠金币'))}else notify(t('A new Curia ruling is required.','需要先由元老院作出裁决。'))});
 document.querySelectorAll('[data-boundary]').forEach(el=>el.onclick=()=>{const action=el.dataset.boundary,result=action==='begin'?beginBoundaryCase(profile,el.dataset.source):action==='corroborate'?corroborateBoundaryCase(profile):action==='close'?closeBoundaryCase(profile,el.dataset.verdict):{ok:false};if(result.ok){persist();notify(action==='close'?t(`Court ruling recorded · +${result.coins} Laurels`,`法庭裁决已归档 · +${result.coins}桂冠金币`):t('Evidence added to the court file.','证据已加入法庭案卷。'));const card=document.querySelector('.boundary-case'),header=document.querySelector('.hub-header');if(card&&header)window.scrollTo(0,Math.max(0,window.scrollY+card.getBoundingClientRect().top-header.getBoundingClientRect().height-12))}else notify(t('That court step is unavailable.','该法庭步骤暂不可用。'))});
 document.querySelectorAll('[data-intel]').forEach(el=>el.onclick=()=>{if(el.dataset.intel==='fresh'&&claimReward(profile,'intelligence:source',40)){persist();notify(t('Source discipline passed · +40 Laurels','消息来源训练通过 · +40桂冠金币'))}else notify(el.dataset.intel==='fresh'?t('Already passed.','已通过。'):t('Old rumor is weaker evidence.','旧传闻证据较弱。'))});
 document.querySelectorAll('[data-courier]').forEach(el=>el.onclick=()=>{
  if(!investigateCourier(profile,el.dataset.courier))return;
  persist();
  notify(courierFile(profile).status==='closed'?t('Courier inquiry archived.','信使调查已归档。'):t('Testimony recorded.','证词已记录。'));
 });
 document.querySelectorAll('[data-dossier]').forEach(el=>el.onclick=()=>{const action=el.dataset.dossier,result=action==='begin'?beginHarborDossier(profile,el.dataset.route):action==='corroborate'?corroborateHarborDossier(profile):action==='close'?closeHarborDossier(profile,el.dataset.verdict):{ok:false};if(result.ok){persist();notify(action==='close'?t(`Dossier sealed · +${result.coins} Laurels`,`案卷已封存 · +${result.coins}桂冠金币`):t('Report added to the dossier.','报告已加入案卷。'))}else notify(t('That investigation step is unavailable.','该调查步骤暂不可用。'))});
 document.querySelectorAll('[data-council]').forEach(el=>el.onclick=()=>{const action=el.dataset.council,result=action==='convene'?conveneCouncil(profile,el.dataset.audience):action==='draft'?draftCharter(profile,el.dataset.charter):action==='settle'?settleCouncil(profile,el.dataset.response):{ok:false};if(result.ok){persist();notify(action==='settle'?t(`Charter recorded · +${result.coins} Laurels`,`宪章已记录 · +${result.coins}桂冠金币`):t('Council decision recorded.','议事决定已记录。'));const card=document.querySelector('.palace-council'),header=document.querySelector('.hub-header');if(card&&header)window.scrollTo(0,Math.max(0,window.scrollY+card.getBoundingClientRect().top-header.getBoundingClientRect().height-12))}else notify(t('That council step is unavailable.','该议事步骤暂不可用。'))});
 document.querySelector('#race-driver')?.addEventListener('change',()=>refreshRaceRoster());
 document.querySelector('#race-start')?.addEventListener('click',()=>{if(race)return;const driver=document.querySelector('#race-driver').value,canvas=document.querySelector('#race-canvas'),hud=document.querySelector('#race-hud'),festival=!!document.querySelector('#festival-class')?.checked;const settings=document.querySelectorAll('#race-start,#race-track,#race-driver,#festival-class');
settings.forEach(el=>el.disabled=true);const inputs=raceInputs();
document.querySelector('#race-result').replaceChildren();race=startRace(canvas,hud,driver,result=>{race=null;adoptCity();const previous=selectableDrivers(profile.race.eliminated,profile.race);const earned=settleRace(profile,result);persist();refreshRaceRoster(driver);
const metrics=document.querySelectorAll('.hub-metrics span');
metrics[0].firstChild.nodeValue='◉ '+profile.coins.toLocaleString()+' ';
metrics[1].firstChild.nodeValue='⌂ '+profile.buildings.length+' / '+Object.keys(BUILDINGS).length+' ';
const message=result.retired?t(`Chariot retired after wheel failure · 5/5 · +0 Laurels · Favor ${result.favor}. ${result.lastDriver} is led away.`,`车轮毁坏，战车退赛 · 第5名 · +0桂冠金币 · 观众支持 ${result.favor}。${result.lastDriver} 被带离。`):t(`Place ${result.place}/5 · +${earned.payout} Laurels · Favor ${result.favor}. Last driver ${result.lastDriver} is condemned and led away.`,`排名 ${result.place}/5 · +${earned.payout}桂冠金币 · 观众支持 ${result.favor}。末位车手 ${result.lastDriver} 被判罚并带离。`);document.querySelector('#race-result').textContent=message;const table=document.createElement('ol');
for(const entry of result.standings){
 const row=document.createElement('li');
 const time=entry.time!=null?entry.time.toFixed(2)+'s':entry.retired?t('Retired','退赛'):t('Unfinished','未完赛');
 row.textContent=entry.name+(entry.name===driver?t(' (you)','（你）'):'')+' · '+time;
 table.append(row);
}
document.querySelector('#race-result').append(table);
for(const item of raceInvitations(profile.race)){
 if(!item.earned||previous.includes(item.name)||profile.race.eliminated.includes(item.name))continue;
 const notice=document.createElement('strong');
 notice.textContent=t('New driver · ','新车手加入 · ')+item.name;
 document.querySelector('#race-result').append(notice);
}
settings.forEach(el=>el.disabled=false);inputs.finish()},festival,profile.raceColor,chosenTrack(),lang,profile.race.eliminated,inputs.paused)});
}
window.addEventListener('storage',event=>{
 if(event.key===PROFILE_KEY||event.key===null)refreshCity();
});
window.addEventListener('pageshow',refreshCity);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshCity()});
document.addEventListener('click',event=>{
 if(race&&event.target.closest?.('.hub-header'))adoptCity();
 if(refreshCity()){event.preventDefault();event.stopImmediatePropagation()}
},true);
render();
// The city, recovery controls and campaign links must work while the
// optional display fonts are still in transit.
window.addEventListener('load',()=>{
 const sheet=document.createElement('link');
 sheet.rel='stylesheet';
 sheet.href='https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&family=Noto+Serif+SC:wght@400;600&display=swap';
 document.head.append(sheet);
},{once:true});
