// Title, predicate, cost, effect if funded, effect if deferred.
// Costs apply immediately, the council receives a receipt two months later.
// g treasury, f food, m manpower, s stability, l legitimacy, r morale, p loyalty.
export const dispatches=`粮商囤积|Grain hoarding|short|g6|f5|s-2
粮船误期|Late convoy|short|g3|f3|r-3
压缩口粮|Short rations|short|r4|f6|f-2
军营疫病|Camp fever|short|g5|r5|m-60
市集骚动|Market riot|short|m90|s2|p-3
饥民入城|Refugees|short|g4|m150|l-2
商人借款|Merchant credit|poor|l3|g12|s-1
铸币争议|Debasement|poor|s3|g10|r-2
征用车队|Cart requisition|poor|p4|f6|f-2
贵族捐赠|Patrician gift|poor|l2|g7|p-1
欠饷哗变|Pay revolt|poor|f4|r6|r-5
军需拍卖|Stores auction|poor|f6|g8|l-1
逃兵请降|Deserters|weak|g4|m170|p-2
失散旗队|Lost standard|weak|m60|r8|l-2
军官问责|Court martial|weak|l2|r7|s-2
伤员安置|Field hospital|weak|f3|s3|r-3
老兵分田|Land grants|weak|p3|r9|m-80
贵族私信|Secret correspondence|weak|g4|p4|l-2
港口走私|Port smuggling|coast|m80|g9|g-4
海盗劫粮|Pirates|coast|g5|p4|f-5
海员应征|Sailor levy|coast|f5|m230|s-2
码头罢工|Dock strike|coast|g4|s3|g-3
盐商特许|Salt charter|coast|p2|g8|l-1
灯塔维修|Beacon repair|coast|g4|f4|f-3
祭司请愿|Priestly petition|capital|g5|l3|p-2
元老质询|Senate inquiry|capital|s2|l5|l-2
群众集会|Forum assembly|capital|f6|s4|s-2
近卫换防|Guard rotation|capital|m120|l3|r-2
凯旋争议|Triumph debate|capital|g7|r6|l-1
法庭积案|Court backlog|capital|g3|p3|s-2
行省抗税|Tax protest|restive|g5|p6|g-5
部族迁徙|Tribal migration|restive|f4|p5|m-90
总督贪腐|Governor audit|restive|l2|g9|p-3
贵族结社|Patrician faction|restive|g6|s4|l-3
农奴逃亡|Rural flight|restive|p2|m90|f-3
乡勇拒征|Levy refusal|restive|s2|p6|m-130
敌军降书|Surrender terms|prison|f3|l3|s-1
战俘劳役|Prison labor|prison|l3|f7|g-2
战俘逃亡|Prison break|prison|m90|s3|p-2
失踪者家属|Families of the lost|prison|g4|p5|l-2
敌军赎金|Ransom brokers|prison|s2|g6|f-2
交换使团|Parley escorts|prison|g3|l2|r-2
帐篷短缺|Winter tents|winter|g5|r6|r-4
山道积雪|Snowbound pass|winter|m70|f5|f-3
冻伤救治|Frostbite|winter|f3|r4|m-65
柴薪征集|Winter fuel|winter|p2|s3|g-3
冬营操练|Winter drill|winter|f4|r7|r-2
狼群侵扰|Wolves|winter|m30|p3|f-2
丰收祭典|Harvest feast|summer|f5|p4|l-1
麦田火警|Field fire|summer|m70|s2|f-5
旱季掘井|Dig wells|summer|g6|f6|p-3
收获季休假|Harvest leave|summer|m80|f7|r-2
夏季疫热|Summer fever|summer|g4|r4|m-60
牲畜交易|Cattle market|summer|g5|f6|g-1
军属抚恤|Widow relief|war|g5|p4|r-3
征兵辩论|Levy debate|war|s2|m160|l-1
前线信使|Front courier|war|g2|r3|r-1
运输队护卫|Convoy escort|war|m60|f4|f-3
盟友索款|Allied levies|war|g6|l3|l-2
边境筑垒|Frontier labor|war|m100|p4|p-3
退伍军人修复水渠|Veterans repair canals|rebuild|m120|f8|p-2
开放战时粮仓|Open the war granaries|rebuild|f6|s5|p-2
恢复地方议事会|Restore local councils|rebuild|g5|l4|p-2
返还征用耕地|Return requisitioned farms|rebuild|m100|s4|p-2
复核战时税契|Audit wartime tax contracts|rebuild|g5|s5|l-1
安置流离家属|Resettle displaced families|rebuild|f5|l4|s-1
军团抵押银器|Pledge the legion silver|exile|l3|g10|r-2
随军商贩赊粮|Provisions on credit|exile|g4|f6|r-2
合并辎重车队|Pool baggage trains|exile|m80|f5|s-1
军旗前宣誓|Renew the standards oath|exile|f3|r6|l-1
随营马厩变卖驮马|Sell pack animals|exile|r4|g6|s-1
随营军属转移|Evacuate camp dependants|exile|f4|s3|r-2`.split('\n').map(x=>x.split('|'));
const attrs={g:'treasury',m:'manpower',f:'food',s:'stability',l:'legitimacy',r:'morale',p:'loyalty'};
const names={g:'国库',m:'兵源',f:'粮食',s:'稳定',l:'合法性',r:'士气',p:'忠诚'};
export function describe(code,z){return (z?names[code[0]]:attrs[code[0]])+' '+code.slice(1)}
function apply(s,id,d,code,commit,cost=false){
 const key=attrs[code[0]],target=key==='morale'?s.armies.find(a=>a.id===d.unit&&a.owner===id&&a.men>0):
 key==='loyalty'?s.regions.find(r=>r.id===d.region&&r.owner===id):s.factions[id];
 if(!target||!Number.isFinite(target[key]))return false;
 const n=Number(code.slice(1))*(cost?-1:1);
 if(cost&&target[key]+n<0)return false;
 if(commit)target[key]=Math.max(['treasury','food'].includes(key)?-100:0,Math.min('slrp'.includes(code[0])?100:Infinity,target[key]+n));
 return true;
}
export function decide(s,id,fund){
 const w=s.front?.politics?.[id],d=w?.open;if(!d)return false;
 const row=dispatches[d.index];
 if(fund&&(!apply(s,id,d,row[4],false)||!apply(s,id,d,row[3],true,true)))return false;
 w.pending={...d,fund,due:s.year*12+s.month+2};w.open=null;
 return true;
}
export function politics(s,id,auto,adjacent,log){
 const t=s.year*12+s.month;const w=((s.front.politics??={})[id]??={cool:{},next:s.front.opened+8});
 const f=s.factions[id];
 if(w.pending&&t>=w.pending.due){
  const d=w.pending,row=dispatches[d.index],effect=row[d.fund?4:5];
  const ok=apply(s,id,d,effect,true);
  if(id===s.player)log(s,row[1]+' · '+(ok?describe(effect,false):'Target gone'),row[0]+' · '+(ok?describe(effect,true):'对象已失去'));
  w.pending=null;
 }
 if(w.open&&w.open.expiry<=t)decide(s,id,false);
 const civilian=!s.wars.some(pair=>pair.includes('senate')&&pair.includes('caesar'));
 if(civilian){
  w.armistice??=t;
  if(t-w.armistice<12)return;
 }else delete w.armistice;
 if(w.pending||w.open||t<w.next||s.defeat)return;
 const units=s.armies.filter(a=>a.owner===id&&a.men>0).sort((x,y)=>x.morale-y.morale);
 const places=s.regions.filter(r=>r.owner===id).sort((a,b)=>a.loyalty-b.loyalty);
 if(!units.length&&(!places.length||!civilian))return;
 const port=places.find(r=>adjacent(r.id).some(e=>e.sea)),rome=places.find(r=>r.id==='roma');
 const ok={short:f.food<24,poor:f.treasury<35,weak:units[0]?.morale<55,coast:port,capital:rome,restive:places[0]?.loyalty<50,prison:s.front.captives.some(p=>p.owner===id||p.captor===id),winter:[12,1,2].includes(s.month),summer:[6,7,8].includes(s.month),war:s.wars.some(a=>a.includes(id))};
 const priorities=!places.length?'exile':civilian&&!s.wars.some(w=>w.includes(id))&&(f.stability<55||f.legitimacy<40)?'rebuild':null;
 const pool=dispatches.map((row,i)=>i).filter(i=>(priorities?dispatches[i][2]===priorities:ok[dispatches[i][2]])&&
  (priorities||!civilian||!['war','weak','prison'].includes(dispatches[i][2])&&!dispatches[i].slice(3).some(x=>x.startsWith('r')))&&
  (w.cool[i]??-Infinity)<=t);
 if(!pool.length)return;
 const index=pool[Math.abs(s.seed+t)%pool.length],k=dispatches[index][2];
 w.open={index,unit:units[0]?.id??null,region:(k==='coast'?port:k==='capital'?rome:places[0])?.id??units[0].region,expiry:t+3};
 w.cool[index]=t+36;w.next=t+6;
 if(auto){if(!decide(s,id,true))decide(s,id,false)}
 else if(id===s.player)log(s,dispatches[index][1]+' · Field council decision due in three months.',dispatches[index][0]+' · 请于三个月内在军务面板答复。');
}
