import {REGIONS,ROUTES,FACTIONS} from '../data.js?v=world-main-merge-1';
import {reportedControl} from '../control-intelligence.js?v=world-main-merge-1';
import {reportedDiplomacy} from '../diplomatic-knowledge.js?v=world-main-merge-1';
import {localDiscoveryLevel,LOCAL_DISCOVERY_LEVELS} from '../local-discovery.js?v=world-main-merge-1';
import {SUBJECT_TYPES,subjectRelation} from '../suzerainty.js?v=world-main-merge-1';
import {campaignDate} from '../campaign-date.js?v=world-main-merge-1';
import {accessMapStatus} from './access-map.js?v=world-main-merge-1';
import {knownSuzeraintyDepth} from './suzerainty-map.js?v=world-main-merge-1';
import {knownOrganizations} from './organization-map.js?v=world-main-merge-1';

const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const name=(id,zh)=>FACTIONS[id]?.short?.[zh?1:0]||id;

// The controller is a dated report, not a peek at the current foreign owner.
// Every route status uses that same report and the player's own treaty rights.
export function theaterContext(state,viewer,theaterId){
 const theater=state.regions.find(row=>row.id===theaterId);
 if(!theater)return null;
 const control=reportedControl(state,viewer,theaterId),owner=control?.owner&&control.owner!=='shared'?control.owner:null;
 const routes=ROUTES.filter(([a,b])=>a===theaterId||b===theaterId).map(([a,b,kind])=>{
  const id=a===theaterId?b:a,neighbor=state.regions.find(row=>row.id===id),report=reportedControl(state,viewer,id);
  return {id,name:neighbor?.name||REGIONS.find(row=>row.id===id)?.name,kind:kind||'land',report:report?{owner:report.owner,year:report.year,month:report.month,own:!!report.own}:null,access:accessMapStatus(state,viewer,id,report?.owner)};
 });
 const directSubject=owner&&owner!==viewer&&knownSuzeraintyDepth(state,viewer,owner,viewer)===1;
 const directOverlord=owner&&owner!==viewer&&knownSuzeraintyDepth(state,viewer,viewer,owner)===1;
 const ownSuzerain=owner===viewer?subjectRelation(state,viewer)?.terms?.subject?.suzerain:null;
 const subjectReports=owner?reportedDiplomacy(state,viewer).filter(row=>row.kind==='agreement'&&row.status==='active'&&SUBJECT_TYPES.includes(row.type)&&row.parties?.[1]===owner):[];
 const reportedSuzerains=new Set(subjectReports.map(row=>row.parties[0]));
 const subject=ownSuzerain?{kind:'own_suzerain',parties:[ownSuzerain,viewer]}:owner===viewer?null:directSubject?{kind:'your_subject',parties:[viewer,owner]}:directOverlord?{kind:'your_suzerain',parties:[owner,viewer]}:reportedSuzerains.size>1?{kind:'disputed'}:subjectReports.sort((a,b)=>(b.year*12+b.month)-(a.year*12+a.month))[0]||null;
 const organizations=owner?knownOrganizations(state,viewer).filter(row=>row.status==='active'&&row.parties?.includes(owner)).map(row=>({id:row.id,name:row.name||row.id,own:!!row.own,year:row.year,month:row.month})):[];
 const sites=(theater.localEntities||[]).filter(entity=>entity.controller===viewer||localDiscoveryLevel(state,viewer,entity.id)>=LOCAL_DISCOVERY_LEVELS.identified).filter(entity=>entity.type!=='nomadic'||state.localDiscovery?.[viewer]?.[entity.id]?.seenTheater===theaterId).filter(entity=>Array.isArray(entity.name)).map(entity=>({id:entity.id,name:entity.name,type:entity.type}));
 return {theaterId,control:control?{owner:control.owner,year:control.year,month:control.month,own:!!control.own}:null,subject,organizations,sites,routes};
}

export function renderTheaterContext({state,viewer,theaterId,language='en'}){
 const context=theaterContext(state,viewer,theaterId);if(!context)return '';
 const zh=language==='zh',i=zh?1:0,unknown=zh?'尚无可靠报告':'No reliable report',list=items=>items.join(zh?'；':'; ');
 const subject=context.subject?.kind==='your_subject'?(zh?'本方附属政权（现行条约）':'Your subject (current treaty)')
  :context.subject?.kind==='your_suzerain'?(zh?'本方宗主政权（现行条约）':'Your suzerain (current treaty)')
  :context.subject?.kind==='own_suzerain'?(zh?`本方宗主：${esc(name(context.subject.parties[0],zh))}（现行条约）`:`Your suzerain: ${esc(name(context.subject.parties[0],zh))} (current treaty)`)
  :context.subject?.kind==='disputed'?(zh?'宗属报告相互矛盾':'Conflicting suzerainty reports')
  :context.subject?`${zh?'据报为':'Reported subject of '}${esc(name(context.subject.parties[0],zh))}${zh?'的附属政权':''} · ${esc(campaignDate(context.subject.month,context.subject.year,language))}`:context.control?.owner===viewer?(zh?'本方无现行宗属条约':'No current subject treaty'):unknown;
 const organizations=context.organizations.length?list(context.organizations.map(row=>`${esc(row.name)}${row.own?'':` (${zh?'报告于':'reported'} ${esc(campaignDate(row.month,row.year,language))})`}`)):context.control?.owner===viewer?(zh?'本方无现存组织成员关系':'No current organization membership'):unknown;
 const sites=context.sites.length?list(context.sites.map(row=>esc(row.name[i]||row.name[0]))):(zh?'尚无已识别地点；不代表此处无人居住':'No identified site; this does not mean the area is empty');
 const access={own:['Own control','本方控制'],military:['Military passage granted','有军事通行权'],limited:['Theater-scoped passage','限定战区通行权'],war:['War entry; hostile risk','交战入口，存在敌对风险'],commercial:['Known trade access only','仅已知商业通行'],closed:['No military passage granted','未获军事通行权'],unknown:['Control or access unconfirmed','控制或通行权未确认']};
 const routes=context.routes.map(row=>`<li data-adjacent-theater="${esc(row.id)}">${esc(row.name?.[i]||row.id)} · ${row.kind==='sea'?(zh?'海路，需运输':'sea route; transport required'):row.kind==='frontier'?(zh?'边疆陆路':'frontier land route'):(zh?'陆路':'land route')} · ${esc(access[row.access.kind]?.[i]||access.unknown[i])}${row.access.basis==='outpost_charter'||row.access.basis==='local_home'?(zh?'（仅限本地据点，不授予穿越权）':' (site only; no through passage)'):''}${row.report&&!row.report.own?` · ${zh?'控制报告于':'control reported'} ${esc(campaignDate(row.report.month,row.report.year,language))}`:''}</li>`).join('');
 return `<section class="theater-facts" data-theater-context="${esc(theaterId)}"><h3>${zh?'政治与通路情报':'POLITICS & ROUTES'}</h3><div class="detail-grid"><span>${zh?'宗属关系':'Suzerainty'}</span><b>${subject}</b><span>${zh?'已知组织关系':'Known organizations'}</span><b>${organizations}</b><span>${zh?'已识别地方地点':'Identified local sites'}</span><b>${sites}</b></div><h4>${zh?'相邻战区与军事通行':'Adjacent theaters & military passage'}</h4><ul>${routes}</ul><p class="battle-note">${zh?'路线是游戏移动图；海路另需运输。外国控制与组织关系来自可能过时的报告，未知不等于无人或开放。':'These links are the game movement graph; sea routes also need transport. Foreign control and organization membership may come from stale reports. Unknown does not mean empty or open.'}</p></section>`;
}
