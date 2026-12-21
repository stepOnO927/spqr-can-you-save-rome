import {appoint} from './han/court.js';
import {deriveGovernment,appointDeputy} from './governance.js?v=world-main-merge-1';
import {initializeCursus,supportCandidate,resolveElection,advanceCursus} from './cursus-honorum.js?v=world-main-merge-1';
import {startConstruction,startResearch,buildingModifiers} from './inventions.js?v=world-main-merge-1';
import {proposeAgreement} from './agreements.js?v=world-main-merge-1';
import {placeTradeOrder,advanceMarkets} from './trade-markets.js?v=world-main-merge-1';
import {localEntity,besiegeLocalEntity,advanceLocalEntities} from './local-polities.js';
import {advanceRomanVictory,newGame,upgradeSave,tick,recruit,moveArmy,previewMarch,setTax,projectTaxPath} from './engine.js?v=world-main-merge-1';
import {newHanGame,tick as hanTick,serialize as hanSerialize,loadHanSave} from './han/engine.js';
import {isLiuClan} from './han/dynasty.js';
import {REGIONS,ROUTES,FACTIONS} from './data.js?v=world-main-merge-1';
import {FEATURES} from './feature-registry.js';
import {inspectState} from './inspector-diagnostics.js';

const categories=[
 ['core','Core diagnostics','核心诊断'],['data','Data integrity','数据完整性'],['military','Military actions','军事操作'],['government','Government state','政府状态'],['economy','Economy','经济'],['han','Han dynasty','汉朝正统'],['save','Save/load','存档往返'],['localization','Localization','中英文文本'],['ai','36-month simulation','36个月模拟'],['performance','Performance sample','性能采样'],['poki','Poki package','Poki构建']
];
const links={core:['economy','characters'],data:['map','central-asia'],military:['military'],government:['government','elections','dynasties'],economy:['economy','construction','research','trade'],han:['han','central-asia'],save:['achievements','chronicle'],localization:['tutorial'],ai:['espionage','diplomacy','trade'],performance:['map'],poki:['poki']};
const failureContext={core:['Core state','P0','Both Roman campaigns initialize with valid IDs and references','engine.js / inspector-diagnostics.js','Start fresh Caesar and Senate states','Inspect the reported state path'],data:['Static map data','P1','Every route and initial owner resolves','data.js','Run Data integrity','Repair the named region, route or faction ID'],military:['Military','P1','Recruitment cost and legal movement persist','engine.js','Run Military actions on an isolated Caesar start','Check the failed action and state transition'],government:['Government','P1','Government and tax actions are valid','governance.js / engine.js','Run Government state','Check office and tax state'],economy:['Economy','P1','Forecast and turn resources remain valid','engine.js','Run Economy on an isolated Caesar start','Check treasury and forecast calculations'],han:['Han succession','P0','An orthodox Han emperor belongs to eligible Liu lineage','han/engine.js / han/dynasty.js','Run Han dynasty with the controlled forged ruler','Check dynastic eligibility validation'],save:['Save integrity','P0','Roman and Han roundtrips preserve valid state','engine.js / han/engine.js','Run Save/load with isolated fixtures','Inspect the roundtrip state path'],localization:['Localization','P2','Static territory names exist in both languages','data.js','Run Localization','Add the missing translation'],ai:['AI simulation','P1','36 monthly turns preserve valid state','engine.js / han/engine.js','Run 36-month simulation','Reproduce with the indicated month and seed'],performance:['Performance','P2','A 12-turn sample completes and reports timing','engine.js','Run Performance sample','Inspect the performance timing'],poki:['Poki readiness','P0','The source audit identifies package-only external dependencies','scripts/build-poki.mjs','Run Poki package and source check','Check the dedicated package workflow and Inspector']};
let zh=false,results=[],running=false;
const $=id=>document.getElementById(id),label=(en,cn)=>zh?cn:en,escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pause=()=>new Promise(r=>setTimeout(r,0));
const summariesZh={
 military:'已检查征募、行军、卡尔基斯占领和两派的胜利信使。未覆盖战斗界面。',
 government:'已检查调税、代理执政与执政官选举交接。其他官职规则仍需检查。',
 economy:'已检查税收预测、研发、粮仓产粮和马匹交付。长期平衡仍需验证。',
 han:'已检查汉朝官员任命存档、宗室限制和非刘氏正统继承异常。'
};
function assert(condition,message){if(!condition)throw Error(message)}
function summary(state,mode='roman'){const findings=inspectState(state,{mode,isLiuClan});return {fatal:findings.filter(x=>x.severity==='fatal'),warnings:findings.filter(x=>x.severity==='warning')}}
function draw(){
 document.documentElement.lang=zh?'zh-CN':'en';$('language').textContent=zh?'English':'中文';
 $('categories-title').textContent=label('Select diagnostics','选择诊断项目');$('results-title').textContent=label('Results','检测结果');$('features-title').textContent=label('Feature registry','功能清单');
 $('run').textContent=label('Run selected','运行选中项目');document.querySelectorAll('#shortcuts button').forEach(button=>button.textContent=zh?button.dataset.cn:button.dataset.en);$('all').textContent=label('Select all','全选');$('export').textContent=label('Export JSON report','导出 JSON 报告');
 const checked=new Set([...document.querySelectorAll('#categories input:checked')].map(x=>x.value));
 $('categories').innerHTML=categories.map(([id,en,cn])=>`<label><input type="checkbox" value="${id}" ${checked.size?checked.has(id)?'checked':'':''}>${escape(label(en,cn))}</label>`).join('');
 $('results').innerHTML=results.map(r=>`<article class="result"><h3><span class="status ${r.status.replaceAll(' ','-')}">${r.status}</span>${escape(label(categories.find(c=>c[0]===r.id)?.[1],categories.find(c=>c[0]===r.id)?.[2]))}</h3><p>${escape(zh&&['PASS','PARTIAL'].includes(r.status)&&summariesZh[r.id]||r.message)}</p><details><summary>${label('Evidence','证据')} · ${r.durationMs.toFixed(1)} ms</summary><pre class="evidence">${escape(JSON.stringify(r.evidence,null,2))}</pre></details></article>`).join('')||`<p>${label('No tests run.','尚未运行检测。')}</p>`;
 const featureStatus=id=>{const related=results.filter(r=>(links[r.id]||[]).includes(id));return related.some(r=>r.status==='FAIL')?'FAIL':related.some(r=>r.status==='PASS'||r.status==='PARTIAL')?'PARTIAL':'NOT TESTED'};
 $('registry-note').textContent=label('PARTIAL means only this dashboard’s checks ran; full feature verification requires the linked browser and CI tests.','PARTIAL 仅代表此面板的部分检查已运行；完整验证仍须通过关联的浏览器与云端测试。');
 $('features').innerHTML=FEATURES.map(f=>`<article class="feature"><h3><span class="status ${featureStatus(f.id).replaceAll(' ','-')}">${featureStatus(f.id)}</span>${escape(f.name)}</h3><p>${escape(f.owner)} · ${escape(f.ui)}</p><details><summary>${label('Required evidence and limitations','所需证据与限制')}</summary><p>${escape(f.tests.join(' · '))}</p><p>${escape(f.limitations.join('; ')||label('No declared limitation; still requires testing.','未记录限制；仍需测试。'))}</p></details></article>`).join('');
}
const restore=s=>upgradeSave(JSON.parse(JSON.stringify(s)));

function checkWarOutcomes(){
 const siege=newGame('senate'),army=siege.armies.find(a=>a.owner==='senate');
 army.region='syria';army.move=null;
 assert(besiegeLocalEntity(siege,'chalcis',army.id,'senate').ok,'Chalcis siege rejected');
 for(let i=0;i<4&&localEntity(siege,'chalcis').controller==='chalcis';i++){
  siege.month++;advanceLocalEntities(siege);
 }
 const restored=restore(siege),court=localEntity(restored,'chalcis');
 assert(court.controller==='senate'&&court.legalSovereign==='chalcis'&&restored.regions.find(r=>r.id==='syria').owner==='senate','Chalcis occupation or sovereignty lost');
 const dispatches=[];
 for(const player of ['caesar','senate']){
  let s=newGame(player);
  const rival=player==='caesar'?'senate':'caesar';
  for(const r of s.regions)if(r.owner===rival)r.owner=player;
  advanceRomanVictory(s);
  assert(!s.victory&&!s.world.romanVictoryNotice,'A surviving field army must block victory');
  s.armies=s.armies.filter(a=>a.owner!==rival);s.log=[];
  advanceRomanVictory(s);
  const delay=s.world.romanVictoryNotice?.remaining;
  assert(delay===3&&!s.victory,'Victory dispatch delay missing');
  advanceRomanVictory(s);s=restore(s);advanceRomanVictory(s);
  assert(!s.victory,'Premature victory after reload');
  advanceRomanVictory(s);advanceRomanVictory(s);
  assert(s.victor===player&&s.victory&&s.log.length===1,'Victory missing or announced twice');
  dispatches.push({player,delay,victor:s.victor,reports:s.log.length});
 }
 return {occupation:{controller:court.controller,sovereign:court.legalSovereign},dispatches};
}

function checkOfficeTransitions(){
 const s=newGame('caesar'),before=s.factions.caesar.treasury;
 s.world.characters.caesar.health='seriously_ill';
 assert(appointDeputy(s,'lepidus').ok&&s.factions.caesar.treasury===before-5,'Deputy appointment cost mismatch');
 const loaded=restore(s),acting=deriveGovernment(loaded,'caesar').acting;
 assert(acting.includes('lepidus')&&loaded.world.leadership.caesar[0]==='caesar','Acting deputy replaced formal leadership');
 const senate=newGame('senate'),c=initializeCursus(senate);
 assert(supportCandidate(senate,c.varroId,'support').ok,'Candidate support unavailable');
 senate.month=10;
 const vote=resolveElection(senate,'consul');
 assert(vote.ok&&vote.result.body==='centuriate'&&vote.result.elected.length===2&&!c.magistrates.consul.length,'Invalid consular election or premature accession');
 senate.year++;senate.month=1;advanceCursus(senate);
 const consuls=initializeCursus(restore(senate)).magistrates.consul;
 assert(consuls.length===2,'January consuls lost after reload');
 return {acting,assembly:vote.result.body,consuls};
}

function checkProduction(){
 const s=newGame('egypt');
 assert(startConstruction(s,'egypt','egyptUpper','granaries').reason==='knowledge','Granaries available before discovery');
 assert(startResearch(s,'egypt','granaries').ok,'Granary research rejected');
 for(let i=0;i<4;i++)tick(s);
 const r=s.regions.find(x=>x.id==='egyptUpper');
 assert(s.inventions.egypt.knownMaterial.includes('granaries')&&!r.buildings.includes('granaries'),'Discovery must unlock rather than build');
 s.factions.egypt.treasury=100;
 assert(startConstruction(s,'egypt',r.id,'granaries').ok&&!r.buildings.includes('granaries'),'Granary queue failed');
 for(let i=0;i<3;i++)tick(s);
 const site=restore(s).regions.find(x=>x.id===r.id);
 assert(site.buildings.includes('granaries')&&buildingModifiers(site).food===2,'Granary food effect lost on reload');
 const market=newGame('han');market.relations['han:parthia']=45;
 assert(proposeAgreement(market,'han','parthia','trade').ok,'Trade agreement failed');
 const order=placeTradeOrder(market,{seller:'parthia',buyer:'han',origin:'parthia',destination:'hanHexi',commodity:'horses',quantity:1});
 assert(order.ok&&order.shipment.status!=='delivered','Expected a shipment in transit');
 for(let i=0;i<order.quote.months*2;i++){
  if(++market.month>12){market.month=1;market.year++}
  advanceMarkets(market);
 }
 const merchant=restore(market).world.characters[order.shipment.merchantId];
 assert(order.shipment.status==='delivered'&&merchant.marketRoutes['parthia:hanHexi']===1,'Delivery or merchant experience missing');
 return {region:site.id,food:buildingModifiers(site).food,shipment:order.shipment.status,route:'parthia:hanHexi'};
}

function checkHanAppointment(){
 const s=newHanGame('han',{seed:101});
 const candidate=Object.values(s.persons).find(p=>p.alive&&p.faction==='han'&&p.role==='official'&&!p.office&&!p.eunuch&&!isLiuClan(s,p.id));
 assert(candidate&&appoint(s,'dasinong',candidate.id).ok,'Han appointment failed');
 assert(appoint(s,'zongzheng',candidate.id).reason==='requires_liu_clan','Clan office restriction missing');
 const loaded=loadHanSave(hanSerialize(s));
 assert(loaded.court.offices.dasinong===candidate.id&&loaded.throne.orthodox===s.throne.orthodox,'Han office or ruler changed on reload');
 return {office:'dasinong',holder:candidate.id,blocked:'zongzheng'};
}

async function execute(id){
 if(id==='core'){const cases=[];for(const player of ['caesar','senate']){const s=newGame(player),before=JSON.stringify(s),report=summary(s);assert(!report.fatal.length,JSON.stringify(report.fatal));assert(JSON.stringify(s)===before,'Diagnostic mutated state');cases.push({player,regions:s.regions.length,armies:s.armies.length,warnings:report.warnings})}return {status:'PASS',message:'Both Roman starts initialized without fatal state errors.',evidence:cases}}
 if(id==='data'){const ids=new Set(REGIONS.map(r=>r.id)),bad=ROUTES.filter(([a,b])=>!ids.has(a)||!ids.has(b)),missing=REGIONS.filter(r=>!FACTIONS[r.owner]);assert(!bad.length&&!missing.length,'Invalid route or owner');return {status:'PASS',message:'All static Roman routes and initial territory owners resolve.',evidence:{regions:REGIONS.length,routes:ROUTES.length,bad,missing}}}
 if(id==='military'){const s=newGame('caesar'),f=s.factions.caesar,before={treasury:f.treasury,food:f.food,manpower:f.manpower,count:s.armies.length},ok=recruit(s,'cisalpine');assert(ok,'Recruitment rejected valid start');assert(f.treasury===before.treasury-24&&f.food===before.food-6&&f.manpower===before.manpower-3000&&s.armies.length===before.count+1,'Recruitment did not change resources and army');const preview=previewMarch(s,'xiii','italiaN');assert(preview.ok,'Adjacent wartime movement rejected: '+preview.reason);const order=moveArmy(s,'xiii','italiaN');assert(order.ok&&s.armies.find(a=>a.id==='xiii').move?.to==='italiaN','Order did not persist');const roundtrip=JSON.parse(JSON.stringify(s));assert(roundtrip.armies.find(a=>a.id==='xiii').move.to==='italiaN','Order lost on JSON roundtrip');return {status:'PARTIAL',message:'Recruitment, movement, Chalcis occupation and delayed victory checked for isolated campaigns. Battle UI remains outside this check.',evidence:{before,after:{treasury:f.treasury,food:f.food,manpower:f.manpower,count:s.armies.length},preview,order,outcomes:checkWarOutcomes()}}}
 if(id==='government'){const s=newGame(),world=s.world;assert(world?.governments||s.governments,'Government state missing');const before=s.factions.caesar.tax;assert(setTax(s,'caesar','high')&&s.factions.caesar.tax==='high','Tax decision did not persist');return {status:'PARTIAL',message:'Tax, acting deputy and consular transition verified. Other office rules remain outside this check.',evidence:{transitions:checkOfficeTransitions(),governmentKeys:Object.keys(world.governments||s.governments||{}),tax:[before,s.factions.caesar.tax]}}}
 if(id==='economy'){const s=newGame('caesar'),before=JSON.stringify(s),normal=projectTaxPath(s,'caesar','normal',3),high=projectTaxPath(s,'caesar','high',3);assert(normal.length===3&&high.length===3&&normal.every(r=>Number.isFinite(r.treasury)&&Number.isFinite(r.food)&&Number.isFinite(r.manpower)),'Invalid three-month forecast');assert(JSON.stringify(s)===before,'Forecast mutated the campaign');assert(setTax(s,'caesar','high'),'High tax rejected');const treasuryBefore=s.factions.caesar.treasury;tick(s);assert(Number.isFinite(s.factions.caesar.treasury),'Turn left invalid treasury');return {status:'PARTIAL',message:'Checked tax projections, research, granary production and horse delivery. Long-term balance remains unverified.',evidence:{production:checkProduction(),normal,high,treasuryBefore,treasuryAfter:s.factions.caesar.treasury}}}
 if(id==='han'){const s=newHanGame('han',{seed:49049}),report=summary(s,'han');assert(!report.fatal.length,JSON.stringify(report.fatal));const forged=structuredClone(s);forged.throne.orthodox='shi-gao';assert(summary(forged,'han').fatal.some(x=>x.code==='non-liu-orthodox'),'Non-Liu ruler was not rejected');return {status:'PASS',message:'Checked Han appointment persistence, clan restrictions and a forged non-Liu ruler.',evidence:{appointment:checkHanAppointment(),orthodox:s.throne.orthodox,forged:'shi-gao',warnings:report.warnings}}}
 if(id==='save'){const roman=upgradeSave(JSON.parse(JSON.stringify(newGame()))),han=loadHanSave(hanSerialize(newHanGame('han',{seed:49049})));const a=summary(roman),b=summary(han,'han');assert(!a.fatal.length&&!b.fatal.length,'Roundtrip failed diagnostics');return {status:'PASS',message:'Roman and Han save roundtrips preserve essential state.',evidence:{roman:{regions:roman.regions.length,armies:roman.armies.length},han:{regions:han.regions.length,armies:han.armies.length}}}}
 if(id==='localization'){const missing=REGIONS.filter(r=>!r.name?.[0]||!r.name?.[1]);assert(!missing.length,'Territory names missing translations');return {status:'PARTIAL',message:'Territory names are bilingual; all dynamic tooltips and reports need browser review.',evidence:{checked:REGIONS.length,missing}}}
 if(id==='ai'){const reports=[];for(const [mode,create,advance] of [['roman',()=>newGame('caesar'),tick],['han',()=>newHanGame('han',{seed:49049}),hanTick]]){const s=create();for(let month=1;month<=36;month++){advance(s);const report=summary(s,mode);assert(!report.fatal.length,`${mode} month ${month}: ${JSON.stringify(report.fatal)}`);if(month%6===0){reports.push({mode,month,year:s.year,calendarMonth:s.month,armies:s.armies.length,regions:s.regions.length,warnings:report.warnings.length});await pause()}}}return {status:'PARTIAL',message:'Isolated Roman and Han campaigns advanced 36 months with no fatal state diagnostic; strategic quality needs deeper scenarios.',evidence:reports}}
 if(id==='performance'){const s=newGame(),start=performance.now();for(let i=0;i<12;i++)tick(s);const elapsed=performance.now()-start;return {status:'PARTIAL',message:'Sampled 12 isolated monthly turns. Timing varies by device.',evidence:{months:12,elapsedMs:elapsed,perMonthMs:elapsed/12}}}
 if(id==='poki'){const checked=[];for(const path of ['./index.html','./map-lab/index.html','./map-lab/lab.css']){const response=await fetch(path);assert(response.ok,'Cannot inspect '+path);const body=await response.text();checked.push({path,external:[...body.matchAll(/https?:[/][/][^"'\s)<>]+/g)].map(x=>x[0]).filter(x=>/cloudflare|unpkg|fonts[.]googleapis|arcgisonline|amazonaws/.test(x))})}return {status:'PARTIAL',message:'Public development pages still reference external services; only the separately validated Poki package may be submitted.',evidence:{checked,packageWorkflow:'.github/workflows/poki-release.yml',packageResult:'Check the latest GitHub Actions run'}}}
 throw Error('Unknown category '+id)
}
$('language').onclick=()=>{zh=!zh;draw()};
$('all').onclick=()=>{document.querySelectorAll('#categories input').forEach(x=>x.checked=true)};
$('run').onclick=async()=>{if(running)return;running=true;results=[];$('run').disabled=true;$('export').disabled=true;const selected=[...document.querySelectorAll('#categories input:checked')].map(x=>x.value);for(const [index,id] of selected.entries()){$('progress').textContent=label(`Running ${index+1}/${selected.length}: ${id}`,`正在运行 ${index+1}/${selected.length}：${id}`);await pause();const start=performance.now();try{results.push({id,...await execute(id),durationMs:performance.now()-start})}catch(error){results.push({id,status:'FAIL',message:error.message,evidence:{testId:id,feature:failureContext[id]?.[0],severity:failureContext[id]?.[1],expected:failureContext[id]?.[2],actual:error.message,module:failureContext[id]?.[3],reproduce:failureContext[id]?.[4],seed:id==='han'?49049:id==='ai'?{roman:'default opening',han:49049}:null,nextAction:failureContext[id]?.[5],stack:error.stack},durationMs:performance.now()-start})}draw()}$('progress').textContent=label(`Completed ${results.length} categories.`,`已完成 ${results.length} 类检测。`);$('run').disabled=false;$('export').disabled=!results.length;running=false};
document.querySelectorAll('#shortcuts button').forEach(button=>button.onclick=()=>{if(running)return;const selected=button.dataset.select==='all'?categories.map(c=>c[0]):button.dataset.select.split(' ');document.querySelectorAll('#categories input').forEach(input=>input.checked=selected.includes(input.value));$('run').click()});
$('export').onclick=()=>{const report={schema:'spqr-inspector-v1',createdAt:new Date().toISOString(),source:location.href,results,features:FEATURES.map(f=>({id:f.id,status:results.some(r=>(links[r.id]||[]).includes(f.id)&&r.status==='FAIL')?'FAIL':results.some(r=>(links[r.id]||[]).includes(f.id)&&(r.status==='PASS'||r.status==='PARTIAL'))?'PARTIAL':'NOT TESTED',tests:f.tests}))};const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='spqr-inspector-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)};
draw();
