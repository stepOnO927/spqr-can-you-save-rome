// Site-level instruments. The existing overlord field remains the key for
// local access and defensive standing. No province or field army is conveyed.
const stamp=s=>s.year*12+s.month;
const clamp=n=>Math.min(100,Math.max(0,n));
const rules={
 ordinary:{tribute:1,grain:0},
 grain:{tribute:2,grain:2}
};
const bases=['city_petition','frontier_petition','protector_offer','legacy'];
const statuses=['paid','unfunded','suspended','undelivered'];

function instrument(s,site,protector,basis,plan){
 const trust=s.relations?.[[site.id,protector].sort().join(':')]??0;
 return {subject:site.id,protector,basis,plan,established:basis==='legacy'?null:stamp(s),
  loyalty:clamp(50+Math.round(trust/3)),independence:clamp(40+(site.strategy||2)*3-Math.round(trust/4)),
  lastSettlement:null};
}

export function signLocalProtection(s,site,protector,basis,plan='ordinary'){
 site.overlord=protector;
 site.protection=instrument(s,site,protector,basis,plan);
}

export function releaseLocalProtection(s,site,reason){
 if(site.overlord)site.lastProtectorateEnd={year:s.year,month:s.month,former:site.overlord,reason};
 site.overlord=null;
 delete site.protection;
}

// Old campaigns recorded no conclusion date. Do not backdate a treaty.
export function localProtection(s,site){
 if(!site?.overlord)return null;
 const pact=site.protection||instrument(s,site,site.overlord,'legacy','ordinary');
 return {...pact,...rules[pact.plan],internal:'self_governing',diplomacy:'independent',
  military:'no_levy',access:'site_only',commerce:'separate_agreement',
  ends:['release','incorporation','conquest','protector_dissolved','war']};
}

// Treat tribute and deliveries as a simultaneous annual exchange. A grain
// charter falls back to the one-unit base amount when the convoy fails.
export function settleLocalProtection(s,site,openRoute){
 const host=site.overlord,court=s.factions[host];
 if(!host||!court)return;
 if(s.wars.some(pair=>pair.includes(host)&&pair.includes(site.id))){
  releaseLocalProtection(s,site,'war');
  if(s.localCampaign?.id===site.id)s.localCampaign.independenceOffer=null;
  return;
 }
 const terms=site.protection??=instrument(s,site,host,'legacy','ordinary');
 if(s.month!==12||terms.lastSettlement?.year===s.year||terms.established===stamp(s))return;
 const suspended=!!site.siege||site.controller!==site.id||site.militaryOccupier;
 const grain=rules[terms.plan].grain;
 const capital=s.localCampaign?.id===host?s.regions.flatMap(r=>r.localEntities||[]).find(x=>x.id===host):null;
 const canDeliver=grain&&site.treasury>=2&&!suspended&&court.food>=grain+8&&(!capital||capital.food>=grain+8)&&openRoute(s,site,host);
 const food=canDeliver?grain:0;
 const paid=suspended||site.treasury<1?0:food?2:1;
 const status=suspended?'suspended':!paid?'unfunded':grain&&!food&&site.treasury>=2?'undelivered':'paid';
 site.treasury-=paid;court.treasury+=paid;
 if(food){site.food+=food;court.food-=food}
 // The playable city has a faction account. The site is authoritative
 // during the economic phase, including after its civic budget is posted.
 if(s.localCampaign?.id===site.id){
  s.factions[site.id].treasury=site.treasury;
  s.factions[site.id].food=site.food;
 }
 if(capital){capital.treasury+=paid;if(food)capital.food-=food}
 terms.lastSettlement={year:s.year,status,paid,food};
 const change=status==='suspended'?0:status==='undelivered'?-6:status==='unfunded'?-2:food?4:1;
 terms.loyalty=clamp(terms.loyalty+change);
 terms.independence=clamp(terms.independence-change);
}

// Administrative records are available to the two signatories. Only the
// subject can see its own internal loyalty and independence pressures.
export function protectionSummary(s,site,zh){
 if(!site?.overlord||![site.id,site.overlord].includes(s.player))return '';
 const p=localProtection(s,site),line=[];
 const source={city_petition:['City petition','城邦请愿'],frontier_petition:['Frontier appeal','边疆求援'],
  protector_offer:['Protection offer','宗主提案'],legacy:['Earlier agreement','旧有协定']}[p.basis];
 line.push(source[zh?1:0]);
 if(p.established!==null){
  const y=Math.floor((p.established-1)/12),m=p.established-y*12;
  line.push(zh?(y<0?'公元前':'公元')+Math.abs(y)+'年'+m+'月':m+'/'+Math.abs(y)+(y<0?' BCE':' CE'));
 }else line.push(zh?'签订时间未记载':'Date unrecorded');
 line.push(zh?'地方自治、自主外交，无征兵义务。宗主仅有据点通行权，贸易另议。':'Self-rule and independent diplomacy. No levy. Site access only. Trade requires separate terms.');
 line.push(p.grain?(zh?'每年十二月缴纳1国库，收到2粮后再付1国库。':'Each December pay 1 treasury plus 1 only on delivery of 2 food.'):
  (zh?'每年十二月缴纳1国库。':'Pay 1 treasury each December.'));
 if(p.lastSettlement){
  const {year,paid,food,status}=p.lastSettlement;
  const desc={paid:['Settled','已结算'],suspended:['Suspended','暂停'],unfunded:['Insufficient funds','无力缴纳'],undelivered:['Grain undelivered','援粮未到']}[status];
  line.push((zh?(year<0?'公元前':'公元')+Math.abs(year)+'年':Math.abs(year)+(year<0?' BCE':' CE'))+' · '+desc[zh?1:0]+
   (zh?' · 贡金 '+paid+' · 援粮 '+food:' · tribute '+paid+' · grain '+food));
 }
 if(p.lastSettlement?.status==='undelivered'&&site.id===s.player)line.push(zh?'可凭援粮失约请愿独立，所需关系降低5。':'An undelivered shipment lowers the relationship needed for release by 5.');
 if(site.id===s.player)line.push(zh?'本地忠诚 '+p.loyalty+' · 独立诉求 '+p.independence:'Local loyalty '+p.loyalty+' · independence pressure '+p.independence);
 line.push(zh?'获准独立、并入、陷落、双方交战或宗主灭亡时终止。':'Ends on release, incorporation, conquest, war between the parties or the protector’s dissolution.');
 return line.join(' ');
}

export function validLocalProtection(s){
 const pending=s.localCampaign?.protectionOffer;
 if(pending?.plan!==undefined&&(typeof pending.plan!=='string'||!Object.hasOwn(rules,pending.plan)))return false;
 for(const r of s.regions||[])for(const site of Array.isArray(r?.localEntities)?r.localEntities:[]){
  const p=site?.protection;
  if(p===undefined)continue;
  if(!p||p.subject!==site.id||typeof p.protector!=='string'||site.overlord!==p.protector||
   p.protector===site.id||!Object.hasOwn(s.factions||{},p.protector)||!bases.includes(p.basis)||
   typeof p.plan!=='string'||!Object.hasOwn(rules,p.plan)||p.plan==='grain'&&!['city_petition','frontier_petition'].includes(p.basis)||
   ![p.loyalty,p.independence].every(v=>Number.isInteger(v)&&v>=0&&v<=100)||
   (p.basis==='legacy'?p.established!==null:!Number.isInteger(p.established)||p.established>stamp(s)))return false;
  const row=p.lastSettlement;
  if(row===null)continue;
  if(!row||!Number.isInteger(row.year)||row.year*12+12>stamp(s)||p.established!==null&&row.year*12+12<=p.established||
   !statuses.includes(row.status)||![0,1,2].includes(row.paid)||![0,2].includes(row.food)||
   (row.paid===2)!==(row.food===2)||row.food>rules[p.plan].grain||
   (['unfunded','suspended'].includes(row.status))!==(row.paid===0)||
   row.status==='undelivered'&&(row.paid!==1||p.plan!=='grain'))return false;
 }
 return true;
}
