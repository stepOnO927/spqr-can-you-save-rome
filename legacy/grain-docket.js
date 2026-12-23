// Fictional civic cases. A vote opens one implementation dispute. Its
// resolution selects the witnesses for a second, final hearing.
export const GRAIN_CASES=[
 {id:'grain-public',requires:{motion:'public'},title:['The last cart on the Aventine','阿文提诺山的末班粮车'],
  text:['The public reserve has opened. Porters say the last cart leaves before the dock workers finish their shift. Who should keep the evening list?','公粮仓已经开仓。搬运工说，码头工人收工前，最后一辆粮车就走了。晚间领粮名单该由谁掌管？'],
  choices:[['Let the porters elect two witnesses','让搬运工推选两名见证人'],['Entrust the list to a magistrate','把名单交给官员']],
  effects:[{people:6,senate:-3},{senate:5,people:-2}]},
 {id:'grain-contract',requires:{motion:'contract'},title:['Two measures at the quay','码头上的两把量斗'],
  text:['The private contract passed. Bakers find the contractor’s scoop smaller than the one used at the warehouse. Both bear seals. Who will check the next delivery?','私人粮食合同已经通过。面包师发现承包商用的量斗比仓库的小，两把却都有封印。下一批粮食由谁验收？'],
  choices:[['Invite the bakers to witness each weighing','请面包师逐次见证称量'],['Appoint a senator to certify the measures','委托一名元老核验量斗']],
  effects:[{reputation:4,aristocrats:-4,corruption:-2},{senate:4,aristocrats:3,corruption:2}]},
 {id:'grain-audit',requires:{motion:'audit'},title:['Seven names in the margin','账簿边上的七个名字'],
  text:['The audit found seven families written in the margin, outside the ration total. They say a clerk promised to enter them before winter. Who should hear them?','审计发现七户人家写在账簿边上，没有计入配粮总数。他们说书记员曾答应入冬前补录。该由谁听取证词？'],
  choices:[['Hear neighbors in an open assembly','公开听取邻里证词'],['Order the magistrate to examine the rolls','命官员复核名册']],
  effects:[{people:4,reputation:3,senate:-2},{corruption:-4,senate:3,people:-3}]},
 {id:'grain-rejected',requires:{motion:'rejected'},title:['Bread on credit','赊来的面包'],
  text:['The grain motion failed. Three bakers have been extending credit to the poorest households. The debts now fill a wax tablet. Who will oversee repayment?','粮食议案遭到否决。三家面包铺一直向最贫困的家庭赊账，欠款已写满一块蜡板。由谁监督偿还？'],
  choices:[['Let households and bakers choose witnesses','让居民与面包师共同推选见证人'],['Send the accounts to a magistrate','把账目送交官员']],
  effects:[{people:5,aristocrats:-3},{senate:4,reputation:2,people:-3}]},
 {id:'grain-witnesses',requires:{review:0},title:['The witnesses return','见证人归来'],
  text:['The citizen witnesses bring a corrected roll. One witness added a relative. Publishing the entire list would expose every household that asked for help.','民间见证人带回修订的名册，其中一人加上了自己的亲属。公开整份名单也会暴露所有求助家庭。'],
  choices:[['Publish totals and hear the disputed entry privately','公布总数，单独审理争议条目'],['Read every name in the Forum','在广场逐一宣读姓名']],
  effects:[{people:5,senate:-2,reputation:2},{corruption:-5,people:-4,senate:3}]},
 {id:'grain-magistrate',requires:{review:1},title:['A seal without a signature','有印无名'],
  text:['The official review ends with a sealed tablet. The clerk who counted the grain refuses to sign until the magistrate explains a missing cart.','官员复核后交来一块封好的蜡板。清点粮食的书记员拒绝签名，要求官员先解释一辆失踪的粮车。'],
  choices:[['Protect the clerk and reopen the count','保护书记员，重新清点'],['Accept the seal and close the inquiry','接受封印，结束调查']],
  effects:[{reputation:5,senate:-4,corruption:-4},{senate:5,corruption:4,people:-3}]}
];

export function docketCheckpoint(profile){
 return {rulingCount:profile.decisions.length,civicTerms:profile.civicTerms||0};
}
export function hearingDelay(profile,start,required){
 // Legacy votes predate checkpoints. Let those players open the first hearing.
 if(!Number.isInteger(start.rulingCount))return 0;
 const elapsed=profile.decisions.length-start.rulingCount;
 const later=Number.isInteger(start.civicTerms)?(profile.civicTerms||0)>start.civicTerms:Array.isArray(start.archivedIds)&&profile.archive?.some(entry=>
  entry.summary?.duration>=12&&!start.archivedIds.includes(entry.id));
 return later?0:Math.max(0,required-elapsed);
}
export function grainDocket(profile){
 const vote=profile.senateVotes?.find(v=>v.id==='grain');
 if(!vote)return null;
 const motion=vote.passed?vote.motion:'rejected';
 const first=GRAIN_CASES.find(c=>c.requires.motion===motion);
 if(!first)return null;
 const ruling=profile.decisions.find(d=>d.id===first.id);
 const next=ruling?GRAIN_CASES.find(c=>c.requires.review===ruling.choice):first;
 if(!next||profile.decisions.some(d=>d.id===next.id))return null;
 return {next,remaining:hearingDelay(profile,ruling||vote,ruling?1:2)};
}

export const EMERGENCY_CASES=[
 {id:'routed-levies',emergency:true,title:['Emergency decree · Soldiers at the gates','紧急法令 · 城门外的溃兵'],
  text:['After the defeat, exhausted troops ask for shelter before nightfall. The granary needs its carts for morning deliveries. The innkeepers offer beds if the city will guarantee their bills.','败讯传来，疲惫的溃兵请求在日落前入城安置。粮仓的车队明早还要运粮，旅店主则要求城邦为房钱担保。'],
  choices:[['Requisition the grain carts to move tents','征用粮车运送营帐'],['Guarantee lodging on credit','担保赊住旅店']],
  effects:[{senate:5,people:-5,reputation:2},{people:5,aristocrats:3,corruption:4}]},
 {id:'cart-claims',requires:{decree:0},title:['One axle, three invoices','一根车轴，三张账单'],
  text:['The tents arrived. Three men now claim payment for the same broken axle. One of them is the mule driver. Another owns the mule. The third says he owns the road.','营帐如期送到。如今有三个人来索赔同一根断轴。一个是车夫，一个是骡子的主人，第三个声称路是他的。'],
  choices:[['Pay the cartwright against a single receipt','凭一张收据向修车匠付款'],['Make the requisitioning official answer for it','追究征车官员的责任']],
  effects:[{reputation:3,people:4,aristocrats:-3},{corruption:-5,senate:-4}]},
 {id:'inn-claims',requires:{decree:1},title:['The guest who slept in six beds','睡过六张床的客人'],
  text:['Six inns billed the city for the same wounded veteran on the same night. The veteran remembers sleeping on a bench.','六家旅店为同一名伤兵同一晚的住宿向城邦请款。伤兵却记得自己睡在长凳上。'],
  choices:[['Publish the duplicate bills','公布重复账单'],['Settle with the innkeepers privately','与旅店主私下和解']],
  effects:[{corruption:-6,reputation:4,aristocrats:-5},{aristocrats:5,corruption:3,people:-3}]}
];
export function emergencyDocket(profile){
 const decree=profile.decisions.find(d=>d.id==='routed-levies');
 if(!decree){
  const defeat=profile.archive?.find(entry=>entry.result==='defeat'&&entry.id);
  const runId=defeat?.id||profile.lastDefeatId;
  return runId?{next:EMERGENCY_CASES[0],remaining:0,runId}:null;
 }
 const next=EMERGENCY_CASES.find(c=>c.requires?.decree===decree.choice);
 if(!next||profile.decisions.some(d=>d.id===next.id))return null;
 return {next,remaining:hearingDelay(profile,decree,1),runId:decree.runId};
}
