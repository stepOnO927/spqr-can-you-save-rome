import {LAND_CASES,landDocket} from './land-docket.js?v=20261227a';
import {claimReward} from './legacy-core.js?v=20261213';
import {EMERGENCY_CASES,emergencyDocket,GRAIN_CASES,grainDocket,docketCheckpoint} from './grain-docket.js?v=20261227a';
export const PETITIONS=[
 {id:'doorway',title:['The offended doorway','受辱的门口'],text:['Atlas Catinius claims his neighbor relieved himself at his doorway. His sandals are ruined.','阿特拉斯·卡提尼乌斯控诉邻居在他门前小便，毁了他的凉鞋。'],choices:[['Order restitution','命令赔偿'],['Dismiss the complaint','驳回诉状'],['Fine both men for wasting the Senate’s time','两人皆罚：浪费元老院时间']],effects:[{people:6,reputation:4},{people:-5,aristocrats:2},{senate:4,people:-7,corruption:2}],relic:'catinius-scroll'},
 {id:'grain',title:['A hungry district','饥饿的街区'],text:['The Aventine asks for emergency grain while a wealthy contractor offers a costly private delivery.','阿文提诺山居民请求紧急粮食，富商提出高价私人运输。'],choices:[['Open public stores','开放公粮仓'],['Accept the contractor','接受富商提议'],['Delay for an audit','先审计再决定']],effects:[{people:9,senate:-3},{people:3,corruption:8,aristocrats:5},{people:-5,senate:4,corruption:-3}],relic:'grain-tablet'},
 {id:'villa',title:['The seized villa','被查封的庄园'],text:['A noble is accused of hiding grain on his estate. The allegation comes from a rival, and the stores have not been counted.','一位贵族被指在庄园私藏谷物。告发者是他的政敌，粮仓尚未清点。'],choices:[['Hear witnesses and audit the stores','传唤证人并清点粮仓'],['Confiscate the villa without a hearing','未经审理便没收庄园'],['Sell the claim to a favored contractor','将追索权卖给受宠的承包商']],effects:[{people:2,aristocrats:2,reputation:5},{people:3,aristocrats:-8,corruption:5,reputation:-4},{aristocrats:4,corruption:10,people:-5}],relic:'villa-seal'},
 {id:'inheritance',title:['The disputed will','争议遗嘱'],text:['A noble widow’s will leaves a villa to her freedwoman. Her nephew says a seal was forged.','贵族遗孀把庄园留给获释女奴；外甥声称封印伪造。'],choices:[['Hear the witnesses','传唤证人'],['Favor the nephew','支持外甥'],['Honor the will','尊重遗嘱']],effects:[{reputation:7,senate:2},{aristocrats:7,people:-6,corruption:4},{people:6,aristocrats:-8,reputation:2}],relic:'will-wax'},
 {id:'bridge',title:['A bridge too convenient','过于便利的桥'],text:['A magistrate proposes a bridge on land belonging to his cousin. The route is useful, the contract suspicious.','官员提议在表亲土地上建桥。道路有用，合同可疑。'],choices:[['Tender the work publicly','公开招标'],['Approve the family contract','批准家族合同'],['Cancel the bridge','取消建桥']],effects:[{people:4,reputation:5,corruption:-4},{people:3,aristocrats:5,corruption:10},{people:-4,senate:2}],relic:'bridge-plan'},
 {id:'festival',title:['The omen at the games','赛会异兆'],text:['A priest reports a doubtful omen before the festival. The crowd has already gathered.','祭司在节庆前报告可疑征兆，群众已经聚集。'],choices:[['Postpone the games','推迟赛会'],['Proceed after rites','举行补祭后继续'],['Ignore the priest','无视祭司']],effects:[{senate:4,people:-6},{people:5,reputation:3},{people:3,senate:-7,reputation:-4}],relic:'festival-mask'},
 {id:'veteran',title:['The veteran’s allotment','退伍军人的分地'],text:['A veteran asks for the land promised to his cohort. Local farmers say their families have held it for generations.','退伍军人要求兑现分地承诺；当地农民称祖辈世代耕种。'],choices:[['Broker a shared settlement','调解并共同安置'],['Award the veteran the land','将土地交给军人'],['Protect existing farms','保护原有农户']],effects:[{people:4,senate:3,reputation:4},{senate:6,people:-5},{people:6,senate:-4}],relic:'allotment'},
 {id:'aqueduct',title:['The engineer’s invoice','工程师的账单'],text:['An aqueduct engineer claims the treasury owes him for stone already delivered. The quarry owner says nothing arrived.','引水渠工程师要求支付已交付石料的费用，采石场主却说货物根本未送达。'],choices:[['Inspect the route','巡查运输路线'],['Pay at once','立即付款'],['Accuse the engineer','指控工程师']],effects:[{reputation:5,corruption:-4},{people:2,corruption:6},{senate:2,reputation:-4}],relic:'aqueduct-plan'},
 {id:'gossip',title:['A senator’s peacock','元老的孔雀'],text:['A senator demands that the city guard recover his escaped peacock. Two neighborhoods have already argued over its feathers.','一位元老要求城卫寻找逃走的孔雀，两个街区已经为羽毛争吵起来。'],choices:[['Offer a modest reward','悬赏寻回'],['Charge the senator for the search','由元老支付搜寻费'],['Refer the matter to the augurs','移交占卜祭司']],effects:[{people:3,aristocrats:3},{people:6,aristocrats:-4},{senate:4,reputation:-2}],relic:'peacock-feather'},
 {id:'doorway-appeal',requires:{id:'doorway',choice:1},title:['Catinius returns','卡提尼乌斯再来'],text:['You dismissed Catinius. He returns with a witness and asks the Curia to hear the doorway complaint again.','你曾驳回卡提尼乌斯。他带着证人回来，请元老院重新审理门口的诉状。'],choices:[['Hear the witness and order restitution','听取证人并命令赔偿'],['Dismiss him again','再次驳回'],['Punish him for persisting','因坚持申诉而处罚他']],effects:[{people:8,reputation:5,senate:-2},{people:-5,aristocrats:2,reputation:-3},{people:-10,senate:3,corruption:4}],relic:'catinius-appeal-tablet'},
 {id:'villa-reprisal',requires:{id:'villa',choice:1,afterDecisions:3},title:['A noble demands a reckoning','贵族要求清算'],text:['The noble whose villa you seized has gathered allies. He now challenges the Curia to justify the confiscation.','庄园遭没收的贵族已召集盟友。他如今要求元老院解释当初的查封。'],choices:[['Hear the appeal and return unproved property','审理申诉并归还未经证实的财产'],['Suppress the appeal','压下申诉'],['Offer a private settlement','私下和解']],effects:[{aristocrats:6,reputation:6,senate:-2,corruption:-3},{senate:3,aristocrats:-9,reputation:-6},{aristocrats:3,corruption:5,reputation:-2}],relic:'villa-reprisal-letter'},
 {id:'villa-relief',requires:{id:'villa',choice:0,afterDecisions:3},title:['The villa sends grain','庄园送来粮食'],text:['After your hearing, the noble offers grain for a struggling district. His ledger names the families who will receive it.','经过你的审理，那位贵族向困顿街区捐粮，账簿列明了受助家庭。'],choices:[['Publish the ledger and distribute the grain','公开账簿并分发粮食'],['Accept the grain without a public account','收下粮食但不公开账目'],['Reject the gift as political theater','视作政治表演而拒绝']],effects:[{people:7,aristocrats:3,reputation:4,corruption:-2},{people:3,aristocrats:3,corruption:3},{senate:2,people:-5,reputation:-2}],relic:'villa-relief-ledger'},
 {id:'villa-contract',requires:{id:'villa',choice:2,afterDecisions:3},title:['The price of a seal','一枚印章的价钱'],
  text:['Your contractor presents two copies of the same claim. One charges the tenant for grain, the other for the privilege of disputing the charge. Both carry the city seal. The clerk asks which fee he should collect first.','承包商拿来同一笔追索权的两份副本。一份向佃户收粮款，另一份收取质疑粮款的费用。两份都盖着城邦印章。书记员请示该先收哪一笔。'],
  choices:[['Void the second fee and publish both tablets','撤销申诉费，公开两份账牍'],['Suspend collection until the clerks testify','暂停征收，传唤书记员作证'],['Confirm both fees and renew the contract','认可两笔费用并续约']],
  effects:[{people:6,reputation:4,aristocrats:-6},{senate:4,corruption:-5,people:-2},{aristocrats:6,corruption:6,people:-8}]},
 ...GRAIN_CASES,...EMERGENCY_CASES,...LAND_CASES
];
const clamp=x=>Math.max(0,Math.min(100,x));
function prerequisiteMet(decisions,requires){if(!requires)return true;const index=decisions.findIndex(d=>d.id===requires.id&&d.choice===requires.choice);return index>=0&&decisions.length-index-1>=(requires.afterDecisions||0)}
export function villaDocket(profile){
 const index=profile.decisions.findIndex(d=>d.id==='villa');
 if(index<0)return null;
 const ruling=profile.decisions[index];
 const next=PETITIONS.find(p=>p.requires?.id==='villa'&&p.requires.choice===ruling.choice);
 if(!next||profile.decisions.some(d=>d.id===next.id))return null;
 // A legacy ruling has no archive checkpoint. Its position still dates it
 // relative to other decisions, and newly completed campaigns count from now.
 const elapsed=profile.decisions.length-index-1;
 const passed=(profile.civicTerms||0)>(ruling.civicTerms||0);
 return {next,remaining:passed?0:Math.max(0,next.requires.afterDecisions-elapsed)};
}
export function availablePetitions(profile){
 const land=landDocket(profile),docket=grainDocket(profile),emergency=emergencyDocket(profile),villa=villaDocket(profile);
 return PETITIONS.filter(p=>{
  if(LAND_CASES.includes(p))return land?.next===p&&!land.remaining;
  if(p.requires?.id==='villa')return villa?.next===p&&!villa.remaining;
  if(EMERGENCY_CASES.includes(p))return emergency?.next===p&&!emergency.remaining;
  if(GRAIN_CASES.includes(p))return docket?.next===p&&!docket.remaining;
  return (profile.purchases.includes('curia-cases')||!['aqueduct','gossip'].includes(p.id))&&prerequisiteMet(profile.decisions,p.requires);
 });
}
export function decidePetition(profile,id,choice){
 const caseFile=availablePetitions(profile).find(x=>x.id===id);
 if(!caseFile||!Number.isInteger(choice)||choice<0||choice>=caseFile.choices.length||profile.decisions.some(x=>x.id===id))return {ok:false};
 const effects={};
 for(const [key,value] of Object.entries(caseFile.effects[choice])){
  const before=profile.politics[key]??50;
  profile.politics[key]=clamp(before+value);
  effects[key]=profile.politics[key]-before;
 }
 const gained=claimReward(profile,`petition:${id}`,70)?70:0;
 const ruling={id,choice,at:new Date().toISOString(),effects,coinsClaimed:gained};
 if(LAND_CASES.includes(caseFile))ruling.runId=landDocket(profile).runId;
 if(EMERGENCY_CASES.includes(caseFile))ruling.runId=emergencyDocket(profile).runId;
 profile.decisions.push(ruling);
 if(caseFile.allotment!=null||id==='villa'||caseFile.emergency||caseFile.requires?.motion)Object.assign(ruling,docketCheckpoint(profile));
 if(gained&&caseFile.relic&&!profile.collectibles.includes(caseFile.relic))profile.collectibles.push(caseFile.relic);
 return {ok:true,gained,effects};
}
