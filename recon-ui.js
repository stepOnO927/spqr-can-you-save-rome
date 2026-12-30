import {observationIndex as reportedAt,intelligenceAge} from './campaign-calendar.js';
import {arrearsNotice} from './morale.js';
import {conflictingPair,reconReports} from './reconnaissance.js?v=20261228k';

const safe=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=(y,m,z)=>y==null?'—':z?`${y<0?'公元前':'公元'}${Math.abs(y)}年${m}月`:`${m}/${Math.abs(y)} ${y<0?'BCE':'CE'}`;
const duration=(months,z)=>months==null?'—':`${months} ${z?'月':Number(months)===1?'month':'months'}`;
const labels={
 'highly credible':['Highly Credible','高度可信'],confirmed:['Confirmed','已确认'],unverified:['Unverified','未经核实'],rumor:['Rumor','传闻'],disputed:['Disputed','存在争议'],outdated:['Outdated','已过时'],unknown:['Unknown','未知'],
 scouts:['Scouts','斥候'],probe:['Military probe','接敌试探'],battle:['Battle contact','战场接触'],low:['Low','低'],medium:['Medium','中'],high:['High','高'],moderate:['Moderate','中'],possible:['Possible','可能'],
 plain:['Plain','平原'],hills:['Hills','丘陵'],forest:['Forest','森林'],urban:['Urban','城市'],desert:['Desert','沙漠'],
 'high uncertainty':['High uncertainty','高度不确定'],uncertain:['Uncertain','不确定'],
 'enemy formations suspected in theater':['Enemy formations suspected','疑似敌军在战区内'],
 'no formation found on observed route':['No formation found on observed route','观察路线未发现敌军'],
 'no stationary formation sighted':['No stationary formation sighted','未发现驻守部队'],
 'positions unconfirmed':['Positions unconfirmed','部署未确认']
 ,'opposing march':['Opposing march','\u8fce\u9762\u906d\u9047\u654c\u519b']
 ,'battlefield contact':['Battlefield contact','战场接触']
};
const local=(x,z)=>labels[x]?.[z?1:0]??x;
export const reconLabel=(x,lang)=>local(x,lang==='zh');
export const reconDate=(year,month,lang)=>date(year,month,lang==='zh');
const actionCosts={scouts:{treasury:4,food:2},probe:{food:3},reinforce:{treasury:24,food:6,manpower:3000}};
const actionNames={scouts:['Scouts','斥候'],probe:['Probe','试探敌阵'],reinforce:['Reinforcements','增援']};
const resourceNames={treasury:['treasury','国库'],food:['food','粮食'],manpower:['manpower','兵源']};
export function reconResourceNotice(f,action,lang){
 const z=lang==='zh',costs=actionCosts[action];
 if(!f||!costs)return '';
 const missing=Object.entries(costs).filter(([key,cost])=>Number(f[key])<cost).map(([key,cost])=>`${resourceNames[key][z?1:0]} ${cost.toLocaleString()}`);
 if(!missing.length)return '';
 return z?`${actionNames[action][1]}目前无法执行：需要${missing.join('、')}。可等待资源恢复或改选其他行动。`:`${actionNames[action][0]} unavailable now: requires ${missing.join(', ')}. Wait for resources or choose another operation.`;
}
export function reconFailureText(reason,action,f,lang){
 if(reason==='resources')return reconResourceNotice(f,action,lang)||(lang==='zh'?'资源不足，行动未执行。':'Insufficient resources; no action was taken.');
 return lang==='zh'?'这支军队目前无法执行该命令；检查位置、行军、围城或正在进行的行动。':'This army cannot take that order now; check its position, march, siege or current action.';
}
const range=(r,z)=>Number.isFinite(r?.min)&&Number.isFinite(r?.max)&&r.max>=r.min?r.min.toLocaleString()+'–'+r.max.toLocaleString():(z?'未知':'Unknown');
const signed=n=>`${n>=0?'+':''}${Math.round(n)}`;
const runway=(stock,monthly)=>monthly<0&&stock>=0?Math.floor(stock/-monthly)+1:null;
function campaignPressure(b,z){
 if(!b)return null;
 const food=runway(b.food,b.foodNet),cash=runway(b.treasury,b.treasuryNet),notes=[];
 if(b.food<0)notes.push(z?'全国存粮已低于零，缺粮惩罚正在生效。':'National food is already below zero; shortage penalties are active.');
 else if(food!==null&&food<=6)notes.push(z?`按当前收支，存粮约${food}个月后跌破零。`:`At the current rate, food may fall below zero in about ${food} month${food===1?'':'s'}.`);
 if(b.treasury<0)notes.push(arrearsNotice(z,b.unpaidMonths));
 else if(cash!==null&&cash<=6)notes.push(z?`按当前收支，国库约${cash}个月后跌破零。`:`At the current rate, treasury may fall below zero in about ${cash} month${cash===1?'':'s'}.`);
 return notes.length?notes.join(' ')+(z?' 侦察、等待、增援和行军都要花时间；战事与季节可能改变预测。':' Scouting, waiting, reinforcements and marching take time; war and seasons can change this forecast.'):null;
}
function roadWarning(report,z){
 const name=report?.roadWarning?.name?.[z?1:0];
 if(!name)return '';
 return safe(z?'斥候在通往'+name+'的道路上发现疑似行军迹象。驻军估计不含行军队伍，人数和抵达时间未知。':'Scouts saw signs of a possible column moving toward '+name+'. The garrison estimate excludes marching troops. Strength and arrival time unknown.');
}
export function reconSummaryHtml(report,lang){
 const z=lang==='zh';
 if(!report)return `<p>${z?'没有该战区的军事侦察报告。':'No military reconnaissance report for this theater.'}</p>`;
 const positions=report.positions??'positions unconfirmed';
 const observed=date(report.observationYear??report.year,report.observationMonth??report.month,z);
 const arrived=date(report.arrivalYear??report.year,report.arrivalMonth??report.month,z);
 return `<p>${z?'观察':'Observed'} ${safe(observed)} · ${z?'送达':'Arrived'} ${safe(arrived)} · ${safe(local(report.source,z))}</p>`+
  `<p>${z?'敌军估计':'Enemy estimate'} ${range(report,z)} · ${z?'可信度':'Confidence'} ${safe(local(report.confidence,z))} · ${z?'时效':'Age'} ${duration(Math.max(0,Number(report.age)||0),z)}</p>`+
  `<p>${positions==='positions unconfirmed'?'':z?'\u90e8\u7f72 ':'Positions '}${safe(local(positions,z))} · ${z?'误报风险':'Misinformation risk'} ${safe(local(report.misinformationRisk??'high',z))} ${roadWarning(report,z)}</p>`;
}
export function fortificationText(s,observer,regionId,lang){
 const site=s.regions.find(r=>r.id===regionId),z=lang==='zh';
 if(!site)return z?'未知':'Unknown';
 if(site.owner===observer)return Number.isFinite(Number(site.fort))?String(Math.max(0,Math.round(Number(site.fort)))):(z?'未知':'Unknown');
 const report=reconReports(s,observer,regionId).find(r=>r.defensive?.fort!=null);
 if(!report)return z?'未知':'Unknown';
 const fort=Number(report.defensive.fort);
 if(!Number.isFinite(fort)||fort<0)return z?'未知':'Unknown';
 const observed=safe(date(report.observationYear,report.observationMonth,z));
 return `≈${Math.round(fort)} · ${observed}${report.age>2?(z?' · 可能过时':' · may be outdated'):''}`;
}
export function adviserAssessment(a,lang){
 const zh=lang==='zh',r=a.report,notes=[];
 if(r?.disputed)notes.push(zh?'同月报告互相矛盾。比较各方估计，勿把较低数字当成定论。':'Reports from the same month conflict. Compare estimates before relying on the lower figure.');
 if(!Number.isFinite(r?.min)||!Number.isFinite(r?.max))notes.push(zh?'敌军兵力未明。可在相邻陆地派斥候，或暂缓进攻。':'Enemy strength is unknown. Consider scouting from adjacent land or delaying the attack.');
 else if(r.max>a.friendly)notes.push(zh?'估计上限超过己方兵力，可考虑增援。':'The upper estimate exceeds this army’s strength. Consider reinforcements.');
 else if(!r.disputed)notes.push(zh?'估计上限未超过己方兵力，仍须考虑地形和敌方增援。':'The upper estimate is within your strength. Terrain and enemy reinforcements still matter.');
 if(r?.age>6)notes.push(zh?'情报已过时，建议重新侦察。':'The report is outdated. Consider scouting again.');
 else if(r&&a.travelMonths>0&&r.age+a.travelMonths>6)notes.push(zh?'按预计行程，抵达时这份情报将过时。':'At the planned pace this report will be outdated on arrival.');
 return notes.join(' ');
}

export function intelligenceHtml(a,r,lang){
 if(!a)return '';
 const z=lang==='zh',report=a.report;
 const presence=(a.reports||[]).find(item=>item.source==='battle'||item.positions==='enemy formations suspected in theater');
 const reportTurn=presence?reportedAt(presence):-Infinity;
 const sightingTurn=a.sighting?reportedAt(a.sighting):-Infinity;
 const lastSeen=reportTurn>=sightingTurn&&presence?date(presence.observationYear??presence.year,presence.observationMonth??presence.month,z):a.sighting?date(a.sighting.year,a.sighting.month,z):null;
 const lastPresence=lastSeen?`${safe(r.name?.[z?1:0]??a.regionId)} · ${safe(lastSeen)}`:(z?'未知':'Unknown');
 const pressure=campaignPressure(a.campaignBudget,z);
 const reinforcementRisk=a.reinforcementProjectedLoss?(z?`这支军队的补给仅 ${a.supply}%；增援不会恢复补给。若条件不变，增援抵达后的当月可能额外损失约 ${a.reinforcementProjectedLoss.toLocaleString()} 名士兵、至多 ${a.reinforcementMoraleLoss} 点士气。`:`This army has only ${a.supply}% supply. Reinforcements do not restore it. If conditions stay the same, the month they arrive may cost about ${a.reinforcementProjectedLoss.toLocaleString()} soldiers and up to ${a.reinforcementMoraleLoss} morale.`):'';
 const rows=[
  [z?'己方兵力／士气':'Friendly strength / morale',a.friendly.toLocaleString()+' / '+a.morale],
  [a.landing?(z?'指挥官／出发地补给':'Commander / departure supply'):(z?'指挥官／当地补给':'Commander / local supply'),safe(a.commander[z?1:0])+' / '+a.supply+'%'],
  ...(Number.isFinite(a.probeAlertPercent)?[[z?'试探暴露风险':'Probe exposure',z?`若有敌军驻守，试探被察觉的概率为 ${a.probeAlertPercent}%。仍可能伤亡。`:`If troops are present, a probe has a ${a.probeAlertPercent}% chance of alerting them. Casualties remain possible.`]]:[]),
  ...(a.doctrineAttack?[[z?'己方进攻学说':'Friendly offensive doctrine',`${signed(a.doctrineAttack*100)}% ${z?'进攻战力；已采用的国家战法':'attack power from adopted national policies'}`]]:[]),
  ...(a.campaignBudget?.food<20?[[z?'全国粮食战力系数':'National food combat factor',`${Math.round(Math.min(1,Math.max(.65,a.campaignBudget.food/20))*100)}% · ${z?'另乘交战时的部队补给系数；缺粮仍会削弱战力。':'multiplies the army supply factor at battle; food shortage still weakens combat.'}`]]:[]),
  ...(a.campaignBudget?[[z?'当前国库／粮食与月度收支':'Treasury / food and monthly balance',z?`国库 ${a.campaignBudget.treasury}（约 ${signed(a.campaignBudget.treasuryNet)}/月）；粮食 ${a.campaignBudget.food}（约 ${signed(a.campaignBudget.foodNet)}/月）`:`Treasury ${a.campaignBudget.treasury} (about ${signed(a.campaignBudget.treasuryNet)}/month); food ${a.campaignBudget.food} (about ${signed(a.campaignBudget.foodNet)}/month)`]]:[]),
  ...(pressure?[[z?'战役供给预警':'Campaign supply warning',pressure,'pressure']]:[]),
  ...(a.supplyExposure?[[z?'单线补给风险':'Single supply corridor',z?`只有经过${safe(a.supplyExposure.approachName[1])}的一条己方陆路；邻近敌占区可能切断它。可先确保后路或开辟第二条通道。`:`The only friendly land approach runs through ${safe(a.supplyExposure.approachName[0])}. Neighboring enemy-held land could cut it; secure the rear or another approach first.`,'corridor']]:[]),
  ...(a.reinforcementLocalLoyalty!=null?[[z?'本地征募代价':'Local reinforcement tradeoff',z?`请求增援将消耗 24 国库、6 粮食、3,000 兵源及 1 个月；当地忠诚 ${a.reinforcementLocalLoyalty} → ${Math.max(0,a.reinforcementLocalLoyalty-3)}（−${Math.min(3,a.reinforcementLocalLoyalty)}）。${reinforcementRisk}`:`Reinforcements cost 24 treasury, 6 food, 3,000 manpower and 1 month; local loyalty ${a.reinforcementLocalLoyalty} → ${Math.max(0,a.reinforcementLocalLoyalty-3)} (−${Math.min(3,a.reinforcementLocalLoyalty)}). ${reinforcementRisk}`]]:[]),
  [z?'已知地形／敌方工事':'Known terrain / enemy works',safe(local(a.terrain,z))+' / '+(a.fort==null?(z?'未知':'Unknown'):`≈${safe(a.fort)} (${safe(date(a.fortReport?.observationYear,a.fortReport?.observationMonth,z))})`)],
  [z?'敌军估计':'Enemy estimate',range(report,z)],
  [z?'军议建议':'War Council advice',safe(adviserAssessment(a,lang))],
  [z?'最后目击地点':'Last reported presence',lastPresence],
  [z?'最新报告来源':'Latest report source',report?safe(local(report.source,z)):a.sighting?(z?'边境目击':'Frontier sighting'):(z?'无':'None')],
  [z?'最新报告观察／送达日期':'Latest report observed / arrived',report?date(report.observationYear??report.year,report.observationMonth??report.month,z)+' / '+date(report.arrivalYear??report.year,report.arrivalMonth??report.month,z):a.sighting?date(a.sighting.year,a.sighting.month,z):(z?'无':'None')],
  [z?'可信度／时效':'Confidence / age',safe(local(report?.confidence??(a.sighting?'rumor':'unknown'),z))+' / '+(report?duration(report.age,z):a.sighting?.age!=null?duration(a.sighting.age,z):(z?'未知':'unknown'))],
  [z?'来源可靠度／互证':'Reliability / corroboration',report?safe(local(report.reliability,z))+' / '+(report.disputed?(z?'互相矛盾':'Conflicting'):report.corroborated?(z?'有':'Yes'):(z?'无':'No')):(z?'未知':'Unknown')],
  [z?'部署／误报风险':'Positions / misinformation',safe(local(report?.positions??'positions unconfirmed',z))+' / '+safe(local(report?.misinformationRisk??'high',z))+' '+roadWarning(report,z)],
  [z?'行军时间／敌方增援':'Travel / enemy reinforcement',duration(a.travelMonths,z)+' / '+safe(local(a.reinforcementRisk,z))],
  [z?'登陆风险':'Landing risk',a.landing?(z?'海上登陆会削弱进攻准备；沿岸防御未知。航行期间使用舰队存粮，登陆时的存粮可能与上方出发地补给不同。':'Seaborne landing reduces attack readiness; coastal defenses may be unknown. The army uses convoy stores at sea, which may differ from departure supply when it lands.'):(z?'无海上登陆':'No seaborne landing')]
 ];
 const comparisons=(a.reports||[]).length>1?'<details class="intel-comparison"'+(a.reports.some(item=>item.disputed)?' open':'')+'><summary>'+(z?'比较情报报告':'Compare intelligence reports')+' ('+a.reports.length+')</summary><p>'+(z?'只有同月观察、来源不同的报告才能相互印证或构成冲突；不同时期的差异可能来自敌军移动。':'Only separate sources observing the same month can corroborate or conflict; differences across months may reflect enemy movement.')+'</p>'+a.reports.map(x=>'<p>'+safe(local(x.source,z))+' · '+date(x.observationYear,x.observationMonth,z)+' · '+range(x,z)+' · '+safe(local(x.confidence,z))+'</p>').join('')+'</details>':'';
 return '<section class="prebattle-intel"><h3>'+(z?'战前情报评估':'PRE-BATTLE INTELLIGENCE')+'</h3><dl>'+rows.map(([key,value,kind])=>'<dt'+(kind==='corridor'?' class="corridor-label"':'')+'>'+key+'</dt><dd'+(kind==='corridor'?' class="corridor-detail"':'')+'>'+value+'</dd>').join('')+'</dl>'+comparisons+'<p class="risk-warning">'+(z?'风险：':'Risk: ')+safe(local(a.risk,z))+' · '+(a.campaignBudget?(z?'当前月度收支只是现有局面的估算；战斗、领土和季节会改变它。':'Monthly balances estimate current conditions; battles, territory and seasons may change them. '):'')+(z?'敌军可能移动、增援或伪装。斥候回报至少要等一个月；延迟进攻会推进一个月。时间推进时其他势力也会行动，侦察仍不能保证胜利。同月抵达同一战区的己方进攻部队会合战；驻守的敌军也会共同防守。':'Enemy forces may move, reinforce or deceive. A scout report takes at least one month; waiting advances one month. Other factions act as time advances, and reconnaissance cannot guarantee victory. Friendly attackers arriving in the same theater in the same month fight together; stationed enemy armies defend together.')+'</p></section>';
}
export function afterActionHtml(b,player,lang){
 if(b?.attacker?.owner!==player&&b?.defender?.owner!==player)return '';
 const z=lang==='zh',own=b.attacker.owner===player?'attacker':'defender',loss=own==='attacker'?b.lossA:b.lossD,intel=own==='attacker'?b.preBattleIntel:b.meeting?b.defenderPreBattleIntel:null;
 const known=intel?(intel.report?range(intel.report,z)+' · '+local(intel.report.confidence,z)+' · '+date(intel.report.observationYear??intel.report.year,intel.report.observationMonth??intel.report.month,z):intel.sighting?(z?'仅有目击，敌军兵力未知':'sighting only, enemy strength unknown')+' · '+date(intel.sighting.year,intel.sighting.month,z):(z?'敌军兵力未知':'enemy strength unknown')):(b.meeting?(z?'遭遇敌军反向行军':'opposing march encountered'):own==='defender'?(z?'防御作战':'defensive battle'):(z?'己方进攻，未记录战前评估':'Friendly attack, no prebattle assessment recorded'));
 const conflict=intel?.report?.disputed?conflictingPair(intel.report,[intel.report,...(intel.reports||[])]):[];
 const reportText=r=>safe(local(r.source,z))+' '+range(r,z)+' ('+safe(date(r.observationYear??r.year,r.observationMonth??r.month,z))+')';
 const conflictNote=conflict.length?(z?' 出发时已有互相矛盾的同月报告：':' At departure, same-month reports conflicted: ')+conflict.map(reportText).join(z?'；':'; ')+(z?'。这些估计都未经核实。':'. None of these estimates was verified.') : '';
 const incompleteIntel=intel&&(intel.report?.disputed||!intel.report||!Number.isFinite(intel.report.min)||!Number.isFinite(intel.report.max)||['rumor','unverified','disputed','outdated','unknown'].includes(intel.report.confidence));
 const estimate=b.combatEstimate?.[own==='attacker'?'defender':'attacker'];
 const age=intel?.report?intelligenceAge(b,intel.report):null;
 const lessons=[];
 if(own==='attacker'&&b.landingSupport){
  const {covered,total}=b.landingSupport;
  lessons.push(z?`登陆部队中有 ${covered}/${total} 支得到战舰掩护。获得掩护的部队登陆系数提高 5 个百分点，护航不叠加。战舰须随船到场，且有足够船员、补给和船体耐久。`:`Operational warships covered ${covered} of ${total} landing formations. Each covered force gained five percentage points of landing strength once. Warships must arrive with the convoy and have sufficient crew, stores and hull integrity.`);
 }
 if(own==='attacker'&&['hills','forest','urban'].includes(b.terrain))lessons.push(z?'进攻受地形制约。':'The attack was constrained by terrain.');if(own==='attacker'&&b.fort>0)lessons.push(z?'敌方工事增加了防御优势。':'Enemy fortifications aided the defense.');if(b[own].supply/Math.min(1,Math.max(.65,b[own].food/20))<.6)lessons.push(intel?.landing&&own==='attacker'?(z?'登陆时舰队存粮不足削弱了作战准备。':'Low convoy stores weakened landing readiness.'):(z?'己方当地补给不足削弱了作战准备。':'Poor local supply weakened friendly readiness.'));if(b[own].food<20)lessons.push(z?'全国粮食不足削弱了作战准备。':'National food shortage weakened friendly readiness.');if(b[own].commandFactor<.85)lessons.push(z?'指挥效率偏低。':'Command effectiveness was low.');if(age!=null&&age>=3)lessons.push(z?'战前情报已过时，应降低判断把握。':'Prebattle intelligence was old and warranted caution.');if(b.arrowTrainFactor>0)lessons.push(own==='defender'?(z?'己方箭矢补给队在有补给的帕提亚平原增强了防御。':'Friendly arrow supply trains aided defense on a supplied Parthian plain.'):(z?'敌方箭矢补给队在有补给的帕提亚平原增强了防御。':'Enemy arrow supply trains aided defense on a supplied Parthian plain.'));if(b.fieldReserveFactor>0){const bonus=Math.round(b.fieldReserveFactor*100);lessons.push(own==='defender'?(z?`己方预备队在足够补给下加强了两军合防（防御战力 +${bonus}%）。`:`Friendly reserves strengthened the supplied joint defense (+${bonus}% defensive power).`):(z?`敌方预备队在足够补给下加强了两军合防（防御战力 +${bonus}%）。`:`Enemy reserves strengthened the supplied joint defense (+${bonus}% defensive power).`));}
 const ownSide=b[own],terrain=local(b.terrain,z),variation=!Number.isFinite(b.roll)?'—':b.roll>=.95&&b.roll<=1.05?(z?'接近中性':'near neutral'):(b.roll>1.05)===(own==='attacker')?(z?'有利':'favorable'):(z?'不利':'unfavorable');
 if(Number.isFinite(ownSide.doctrineModifier)&&ownSide.doctrineModifier!==0){const modifier=signed(ownSide.doctrineModifier*100);lessons.push(z?`己方已采用的国家战法使${own==='attacker'?'进攻':'防御'}战力 ${modifier}%。`:`Adopted national policies changed friendly ${own==='attacker'?'attack':'defensive'} power by ${modifier}%.`);}
 if(own==='defender'&&ownSide.cutOffInRout)lessons.push(z?'守军溃败时没有通往己方领土的陆路撤退通道，余部也在溃退中损失。下次可提前保住一条退路。':'No friendly land route remained during the rout. The remaining defenders were lost. Consider securing a line of retreat before committing.');
 if(own==='defender'&&!b.meeting&&Array.isArray(ownSide.preparationPercent)){
  const bonuses=ownSide.preparationPercent.map(value=>'+'+value+'%').join(' / ');
  if(z)lessons.push('阵地准备为守军提供的防御加成为 '+bonuses+'。撤退后须重新准备。');
  else lessons.push((ownSide.preparationPercent.length===1?'Prepared positions gave the defenders a '+bonuses+' defense bonus.':'Defense bonuses by formation were '+bonuses+'.')+' Retreating troops must prepare new positions.');
 }
 const formations=ownSide.formations?.length>1?` · ${z?'共同参战部队':'Formations engaged together'} ${ownSide.formations.length}`:'';
 const corridor=intel?.supplyExposure?(z?` 出发时，经过${safe(intel.supplyExposure.approachName[1])}的唯一己方陆路存在被切断的风险。`:` At departure, the only friendly land approach through ${safe(intel.supplyExposure.approachName[0])} could be cut.`):'';
 const order=intel?.orderDate;
 const heading=intel?.automaticLeg?(z?'自动续行时的情报':'Intelligence at automatic departure'):z?'战前已知':'Known before battle';
 const ordered=order?(z?'下令日期 ':'Order issued ')+safe(date(order.year,order.month,z))+' · ':'';
 const update=intel?.enRouteReport;
 const dispatch=update?'<h4>'+(z?'行军途中收到':'Received on the march')+'</h4><p>'+
  (z?'送达 ':'Delivered ')+safe(date(update.arrivalYear,update.arrivalMonth,z))+' · '+
  (z?'观察记录 ':'Observation ')+reportText(update)+' · '+safe(local(update.confidence,z))+'</p>':'';
 const warning=!incompleteIntel?'':intel.automaticLeg?
  (z?' 自动续行时情报不足，原始命令的评估未记录。':' Intelligence was incomplete on this leg. The original order assessment is unavailable.'):
  (z?' 本次选择在情报不足时进攻。':' The attack was ordered with incomplete intelligence.');
 return '<section class="after-action"><h3>'+(z?'战后复盘':'AFTER-ACTION REVIEW')+'</h3><h4>'+heading+'</h4><p>'+ordered+safe(known)+(age!=null?' · '+(z?'情报距今 ':'Intelligence age ')+duration(age,z):'')+' · '+(z?'地形':'terrain')+' '+safe(terrain)+' · '+(z?'预计行军':'planned travel')+' '+(z&&intel?.travelMonths!=null?safe(intel.travelMonths)+' 个月。':duration(intel?.travelMonths,z)+'.')+conflictNote+warning+(intel?.landing?(z?' 已知需海上登陆。':' A seaborne landing was planned.'):'')+corridor+'</p>'+dispatch+'<h4>'+(z?'接战中观察':'Observed during battle')+'</h4><p>'+(estimate?(z?'敌军接战规模估计 ':'Opposing force estimated at ')+estimate[0].toLocaleString()+'–'+estimate[1].toLocaleString():(z?'遭遇有组织抵抗；确切敌军兵力未知':'Organized opposition; exact enemy strength remains unknown'))+' · '+(z?'己方初始兵力':'Friendly initial strength')+' '+ownSide.men.toLocaleString()+formations+' · '+(z?'己方伤亡':'Friendly casualties')+' '+loss.toLocaleString()+' · '+(z?'地形':'terrain')+' '+safe(terrain)+' · '+(z?'工事':'fortifications')+' '+b.fort+(z?'。':'.')+'</p><h4>'+(z?'战后所得判断':'Learned afterward')+'</h4><p>'+(z?'己方士气':'Friendly morale')+' '+ownSide.morale+' · '+(z?'补给与粮食综合系数':'combined supply and food factor')+' '+Math.round(ownSide.supply*100)+'% · '+(z?'指挥效率':'command effectiveness')+' '+(ownSide.commandFactor==null?'—':Math.round(ownSide.commandFactor*100)+'%')+' · '+(z?'战场变数':'battlefield variation')+' '+variation+(own==='attacker'&&b.landingFactor<1?' · '+(z?'登陆战力系数':'landing factor')+' '+Math.round(b.landingFactor*100)+'%':'')+'. '+(z?'兵力、经验、战法和防御条件共同影响结果。':'Strength, experience, tactics and defensive conditions all affected the result.')+'</p><p>'+(lessons.length?lessons.join(' '):'')+'</p><p>'+(z?'本战结果：':'Outcome: ')+(b.attackerWins=== (own==='attacker')?(z?'己方获胜。':'Friendly victory.'):(z?'己方战败。':'Friendly defeat.'))+' '+(z?'下次可比较独立报告、派斥候、试探、增援或等待；任何方案都不能保证胜利。':'Next time compare independent reports, scout, probe, reinforce or wait; none guarantees victory.')+'</p></section>';
}

export function pendingReconText(order,lang){
 if(!order)return '';
 const zh=lang==='zh',wait=zh?order.remaining+'个月':duration(order.remaining,false);
 if(order.kind==='reinforce')return zh?'增援集结中；预计'+wait+'后到达。':'Reinforcements assembling; expected in '+wait+'.';
 if(order.kind==='scouts')return zh?'斥候侦察中；预计'+wait+'后回报。':'Scouts in the field; report expected in '+wait+'.';
 if(order.kind!=='probe')return '';
 const losses=Number.isInteger(order.loss)?(zh?'己方伤亡 '+order.loss+'，敌方可能察觉。':order.loss+' friendly casualties. The enemy may have noticed. '):'';
 return losses+(zh?'接敌试探后休整中；'+wait+'后可再行动。':'Recovering after probe; orders resume in '+wait+'.');
}
