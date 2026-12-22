const TERMS={
 mutual_food_and_goods_trade:['Mutual food and goods trade','互通粮食与货物'],
 shared_cultural_exchange:['Shared cultural exchange','共同文化交流'],
 mutual_market_access_and_quarterly_surplus_transfer:['Market access and finite quarterly cargo','市场互通与有限季度货运'],
 quarterly_local_patronage:['Quarterly local patronage','每季地方赞助'],
 unanimous_member_vote_and_invitee_consent:['Unanimous member vote and invitee consent','全体成员同意并获受邀者接受'],
 two_thirds_member_vote:['Two-thirds member vote','三分之二成员表决'],
 two_thirds_member_vote_or_term:['Two-thirds vote or term expiry','三分之二表决或期限届满'],
 member_majority:['Member-majority vote','成员过半表决'],
 any_member:['Any member may leave','任何成员可退出'],
 sovereign_members:['Members keep separate sovereignty','成员保持独立主权'],
 none:['None','无'],
 balance_member_food_supply:['Balance member food supply','平衡成员粮食供给'],
 support_shared_tradition:['Support the shared tradition','支持共同文化传统'],
 unpaid_dues:['Unpaid dues','欠缴会费'],withdrawal:['Withdrawal','退出'],expulsion:['Expulsion','逐出']
};

export function leagueDossierRows(league,viewer,language,name,date,termDate){
 if(!league||league.status!=='active'||!['commercial','cultural'].includes(league.type)||!league.parties?.includes(viewer))return null;
 const zh=language==='zh',unknown=zh?'未记载':'not recorded',label=key=>key===undefined||key===null||key===''?unknown:TERMS[key]?.[zh?1:0]||String(key).replaceAll('_',' '),rows=[];
 const add=(en,cn,value)=>rows.push({label:zh?cn:en,value});
 const court=id=>name(id)||id,when=point=>Number.isInteger(point?.month)&&Number.isInteger(point?.year)?date(point.month,point.year):'';
 add('Founded','成立于',when(league.start)||unknown);
 add('Founding courts','创始政权',Array.isArray(league.foundingMembers)&&league.foundingMembers.length?league.foundingMembers.map(court).join(zh?'、':', '):unknown);
 if(Number.isInteger(league.expiresAt))add('Charter expires','章程到期',termDate(league.expiresAt));
 add('Purpose','宗旨',label(league.charter?.purpose));
 add('Shared goals','共同目标',(league.goals||[]).map(label).join(zh?'、':', ')||unknown);
 const requirement=league.requirements||{};
 add('Membership requirements','入盟条件',[
  requirement.contact?(zh?'已有外交接触':'diplomatic contact'):'',
  requirement.peace?(zh?'成员之间和平':'peace among members'):'',
  Number.isInteger(requirement.sharedTraditionMinimum)?`${zh?'共同传统至少':'shared tradition at least'} ${requirement.sharedTraditionMinimum}%`:'',
  Number.isInteger(requirement.treasury)?`${zh?'入盟国库至少':'entry treasury at least'} ${requirement.treasury}¤`:''
 ].filter(Boolean).join(zh?'；':'; ')||unknown);
 for(const [en,cn,key] of [['Admission','增员规则','admission'],['Expulsion','逐出规则','expulsion'],['Withdrawal','退出规则','withdrawal'],['Dissolution','解散条件','dissolution'],['Leadership','召集者选举','leadership'],['Military obligation','军事义务','militaryObligations'],['Diplomatic obligation','外交义务','diplomaticObligations']])add(en,cn,label(league.charter?.[key]));
 if(league.type==='commercial')add('Trade obligation','贸易义务',label(league.charter?.trade));
 if(league.type==='cultural')add('Exchange obligation','交流义务',label(league.charter?.exchange));
 add('Member payments and arrears','成员缴费与欠费',league.parties.map(id=>`${court(id)} ${league.financialCommitments?.[id]??unknown}${league.financialCommitments?.[id]===undefined?'':'¤'} (${zh?'欠缴':'arrears'} ${league.duesArrears?.[id]??unknown}${league.duesArrears?.[id]===undefined?'':'¤'})`).join(zh?'；':'; '));
 const disagreements=(league.disagreements||[]).slice(-3).reverse().map(item=>{
  const point=item?.at||item,day=when(point),member=item?.member?court(item.member):'';
  return [label(item?.kind||item),member,day].filter(Boolean).join(' · ');
 });
 add('Recent disagreements','近期分歧',disagreements.join(zh?'；':'; ')||(zh?'无记录':'none recorded'));
 return rows;
}

const COALITION_TERMS={
 defend_against_threat:['Defend against a common threat','共同应对威胁'],
 coordinate_campaign:['Coordinate a campaign','协调战役'],
 coordinate_diplomacy:['Coordinate diplomacy','协调外交'],
 coordinate_autonomous_courts:['Coordinate sovereign courts','协调各自主权政权'],
 delegate_common_external_position:['Delegate a common external position','委托共同对外立场'],
 invitation_and_consent:['Invitation and consent','邀请并获同意'],
 member_majority:['Member-majority vote','成员过半表决'],
 two_thirds_member_vote:['Two-thirds member vote','三分之二成员表决'],
 contribution_policy:['Member contribution policy','成员分担政策'],
 quarterly_common_reserve:['Quarterly common reserve','季度共同储备'],
 quarterly_member_levy_and_council_grants:['Quarterly member levy and council grants','成员季度缴款与议会拨款'],
 binding_two_thirds_council_position:['Two-thirds council position binds members','议会三分之二通过的立场约束成员'],
 independent_members:['Members govern independently','成员独立治理'],
 campaign_request_requires_consent:['Campaign requests require consent','战役请求须经成员同意'],
 defense_request_requires_consent:['Defense requests require consent','防卫请求须经成员同意'],
 binding_two_thirds_position:['Two-thirds diplomatic position binds members','三分之二通过的外交立场约束成员'],
 member_majority_position_vote:['Diplomatic position by member majority','成员多数表决定外交立场'],
 none_beyond_charter:['No duty beyond the charter','无章程以外的义务'],
 request_and_consent:['Request and member consent','请求并获成员同意'],
 member_vote_only:['Member vote only','仅经成员表决'],
 permitted_with_notice:['Separate peace permitted with notice','通知成员后可单独议和'],
 not_applicable:['Not applicable','不适用'],
 none:['None','无'],
 consult_on_target_policy:['Consult on the shared diplomatic target','协商共同外交目标'],
 consider_campaign_call:['Consider a joint campaign request','审议联合战役请求'],
 defend_members:['Defend members under agreed terms','依约防卫成员'],
 fund_common_reserve:['Fund the common reserve','资助共同储备'],
 enact_council_external_position:['Follow the council external position','执行议会对外立场'],
 diplomacy:['Diplomatic pledge','外交承诺'],military:['Military pledge','军事承诺'],
 funding:['Financial pledge','财政承诺'],supplies:['Supply pledge','粮食承诺'],
 rival_members:['Rival members','成员竞争'],separate_peace:['Separate peace','单独议和']
};

export function coalitionDossierRows(coalition,viewer,language,name,date,termDate){
 if(!coalition||coalition.status!=='active'||!coalition.parties?.includes(viewer))return null;
 const zh=language==='zh',unknown=zh?'未记载':'not recorded',rows=[];
 const label=value=>value===undefined||value===null||value===''?unknown:COALITION_TERMS[value]?.[zh?1:0]||String(value).replaceAll('_',' ');
 const add=(en,cn,value)=>rows.push({label:zh?cn:en,value});
 const court=id=>name(id)||id,when=point=>Number.isInteger(point?.year)&&Number.isInteger(point?.month)?date(point.month,point.year):unknown;
 const list=items=>Array.isArray(items)&&items.length?items.map(label).join(zh?'、':', '):unknown;
 add('Founded','成立于',when(coalition.start));
 add('Founding courts','创始政权',!coalition.foundingMembersInferred&&Array.isArray(coalition.foundingMembers)&&coalition.foundingMembers.length?coalition.foundingMembers.map(court).join(zh?'、':', '):unknown);
 add('Charter expires','章程到期',Number.isInteger(coalition.expiresAt)?termDate(coalition.expiresAt):unknown);
 add('Coordinator','召集者',coalition.leader?court(coalition.leader):unknown);
 add('Purpose','宗旨',label(coalition.charter?.purpose));
 add('Shared goals','共同目标',list(coalition.goals));
 const requirement=coalition.requirements||{};
 add('Membership requirements','入盟条件',[
  Number.isInteger(requirement.minimumMembers)?`${zh?'至少':'at least'} ${requirement.minimumMembers} ${zh?'名成员':'members'}`:'',
  Number.isInteger(requirement.maximumMembers)?`${zh?'至多':'at most'} ${requirement.maximumMembers} ${zh?'名成员':'members'}`:'',
  Number.isInteger(requirement.entryTreasury)?`${zh?'入盟国库至少':'entry treasury at least'} ${requirement.entryTreasury}¤`:'',
  Number.isInteger(requirement.leaderRelation)?`${zh?'与召集者关系至少':'leader standing at least'} ${requirement.leaderRelation}`:'',
  requirement.consent===true?(zh?'须成员同意':'member consent required'):''
 ].filter(Boolean).join(zh?'；':'; ')||unknown);
 for(const [en,cn,key] of [['Admission','增员规则','admission'],['Expulsion','逐出规则','expulsion'],['Dissolution','解散条件','dissolution'],['Contribution changes','分担调整','contributionChanges'],['Decision rule','决策规则','decision'],['Military obligation','军事义务','militaryObligations'],['Diplomatic obligation','外交义务','diplomaticObligations'],['External policy','共同对外立场','externalPolicy'],['Participation','参与方式','participation'],['Separate peace','单独议和','separatePeace'],['Dues policy','会费政策','dues'],['Common fund','共同公库','commonFund']])if(key!=='externalPolicy'&&key!=='commonFund'||coalition.charter?.[key])add(en,cn,label(coalition.charter?.[key]));
 if(coalition.charter?.dues==='quarterly_common_reserve')add('Quarterly dues','季度会费',Number.isInteger(coalition.charter.quarterlyDues)?`${coalition.charter.quarterlyDues}¤ ${zh?'每成员每季度':'per member per quarter'}`:unknown);
 add('Current obligations','现行义务',list(coalition.obligations));
 add('Cohesion','凝聚度',Number.isInteger(coalition.cohesion)?`${coalition.cohesion}/100`:unknown);
 add('Member pledges and contributions','成员承诺与缴付',coalition.parties.map(id=>{
  const contribution=coalition.contributions?.[id];
  return `${court(id)}: ${contribution?`${label(contribution.policy)} · ${zh?'已缴':'paid'} ${contribution.paid??unknown}¤ · ${zh?'已交粮食':'supplies delivered'} ${contribution.supplies??unknown}`:unknown}`;
 }).join(zh?'；':'; ')||unknown);
 add('Recent disagreements','近期分歧',list((coalition.disagreements||[]).slice(-3)));
 return rows;
}

const DIPLOMACY_TYPES={
 war:['War','战争'],full:['Alliance','同盟'],defensive:['Defensive coalition','防御联盟'],offensive:['Offensive coalition','进攻联军'],
 political:['Political agreement','政治协议'],confederal:['Confederation','邦联'],federal:['Federation','联邦'],
 trade:['Trade agreement','贸易条约'],military_access:['Military access','军事通行'],non_aggression:['Non-aggression agreement','互不侵犯'],
 intelligence:['Intelligence agreement','情报共享'],commercial:['Commercial league','商业同盟'],cultural:['Cultural league','文化同盟']
};

// Both inputs are already scoped to the viewing court: active signed papers
// and delivered foreign reports. Never read live foreign treaties here.
export function organizationDiplomacyRows(organization,signed,reports,language,name,date){
 if(!organization?.parties?.length)return [];
 const zh=language==='zh',members=new Set(organization.parties),rows=[];
 for(const [source,documents] of [['signed',signed],['reported',reports]])for(const document of documents||[]){
  if(!document||document.id===organization.id||!Array.isArray(document.parties)||document.parties.length<2||!document.parties.some(id=>members.has(id))||!document.parties.every(id=>name(id)))continue;
  if(!['war','alliance','agreement','coalition','organization'].includes(document.kind))continue;
  if(source==='reported'&&(!['active','ended'].includes(document.status)||!Number.isInteger(document.month)||!Number.isInteger(document.year)))continue;
  const type=DIPLOMACY_TYPES[document.type]||DIPLOMACY_TYPES[document.kind]||[document.type||document.kind,document.type||document.kind];
  const status=source==='signed'?(zh?'本方持有有效签署副本':'active signed copy held'):(zh?`报告为${document.status==='active'?'有效':'结束'} · ${date(document.month,document.year)} · 可能过时`:`reported ${document.status} · ${date(document.month,document.year)} · may be stale`);
  rows.push({label:type[zh?1:0],value:`${document.parties.map(name).join(' ↔ ')} · ${status}`});
 }
 return rows;
}
