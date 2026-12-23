import {hearingDelay} from './grain-docket.js?v=20261227a';

// Fictional appeals tied to a completed Roman campaign, never a live milestone.
export const LAND_CASES=[
 {id:'allotment-well',allotment:0,title:['One well for two farms','两户一井'],
  text:['The families who shared the land now share a well. Returning soldiers offer to dig a second one. The surveyor wants a fee for measuring the first.','调解后两家共用一口井。归来的士兵愿意再挖一口，测量员却要先收一笔丈量旧井的费用。'],
  choices:[['Let both households keep the water roster','由两家共同保管取水名册'],['Pay the surveyor to mark two plots','付费请测量员划定两块田界']],
  effects:[{people:6,reputation:3,senate:-2},{senate:4,aristocrats:3,corruption:3}]},
 {id:'allotment-harvest',allotment:1,title:['Whose barley is it?','大麦归谁？'],
  text:['The veteran holds your grant. The old tenants planted the barley before you signed it. Both parties have arrived with sickles.','老兵手里有你签发的地契。原佃户说，签字以前他们就已种下大麦。双方都带着镰刀来了。'],
  choices:[['Reserve this harvest for the tenants','本季收成归原佃户'],['Let the new owner take the crop','收成随田地交给老兵']],
  effects:[{people:5,reputation:2,senate:-4},{senate:5,people:-6,aristocrats:3}]},
 {id:'allotment-pay',allotment:2,title:['Paid in promises','以承诺抵饷'],
  text:['You protected the farms. The veteran has brought his cohort to collect on the promise of land. The pay clerk offers another promise, this time in ink.','你保住了农户的田地。老兵带着同袍来讨当初许下的土地。军需书记员愿意再许一次诺，这回写在纸上。'],
  choices:[['Give each claimant a public hearing','逐人公开核验军功'],['Let patrons settle the claims privately','交给权贵私下安置']],
  effects:[{reputation:5,people:3,aristocrats:-4},{aristocrats:6,corruption:5,senate:-3}]},
 {id:'allotment-roll',review:0,title:['The names on the boundary stone','界石上的姓名'],
  text:['The farmers and soldiers bring a list of households that agreed to your ruling. They offer to settle the next dispute themselves if the Curia will recognize their witnesses.','农户和士兵送来认可裁决的住户名册。只要元老院承认他们推举的见证人，下次纠纷他们愿意自行调解。'],
  choices:[['Recognize the elected witnesses','承认推举的见证人'],['Keep appeals before the Curia','保留元老院复审权']],
  effects:[{people:7,senate:-3,reputation:3},{senate:5,people:-2,corruption:-2}]},
 {id:'allotment-fee',review:1,title:['A fee for standing still','站着也要交钱'],
  text:['A clerk collected a boundary fee from every family. Even a man whose house never moved paid twice, once for each foot he stood on.','书记员向每户征收划界费。有个人的房子从未挪过，却因双脚各占一处地面，付了两次钱。'],
  choices:[['Refund the fees and dismiss the clerk','退还费用并罢免书记员'],['Keep the fees and protect his patron','保留收费并庇护他的靠山']],
  effects:[{corruption:-6,people:4,aristocrats:-4},{aristocrats:5,people:-5,corruption:4}]}
];

export function landDocket(profile){
 const original=profile.decisions.find(d=>d.id==='veteran');
 if(!original)return null;
 const first=LAND_CASES.find(c=>c.allotment===original.choice&&c.allotment!=null);
 if(!first)return null;
 const ruling=profile.decisions.find(d=>d.id===first.id);
 const victory=profile.triumphs?.find(r=>['caesar','senate'].includes(r.faction)&&r.id);
 const runId=ruling?.runId||victory?.id;
 if(!runId)return null;
 const next=ruling?LAND_CASES.find(c=>c.review!=null&&c.review===ruling.choice):first;
 if(!next||profile.decisions.some(d=>d.id===next.id))return null;
 return {next,runId,remaining:ruling?hearingDelay(profile,ruling,2):0};
}
