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
