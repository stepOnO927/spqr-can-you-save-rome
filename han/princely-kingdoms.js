// Western Han kingdoms remain part of the imperial administration. Their
// princes hold a royal household; appointed chancellors govern public affairs.
// Money and loyalty below are game abstractions, not historical accounts.
import {clamp,log,roll} from './util.js?v=world-main-merge-1';
import {isLiuClan,recordBirth} from './dynasty.js?v=world-main-merge-1';
import {SURNAMES,GIVEN} from './people.js?v=world-main-merge-1';
import {ensureHanPortraitSeed} from './court-portrait.js';

const eligiblePrince=(s,id,region)=>{const person=s.persons[id];return !!(person?.alive&&person.faction==='han'&&person.fief===region&&person.role==='prince'&&isLiuClan(s,id))};
const courtPrince=(s,region)=>Object.values(s.persons).find(person=>eligiblePrince(s,person.id,region))?.id||null;
const monthNumber=s=>s.year*12+s.month;
const validDate=(s,date)=>!!(date&&Number.isInteger(date.year)&&Number.isInteger(date.month)&&date.month>=1&&date.month<=12&&date.year*12+date.month<=monthNumber(s));
const validPetitionCandidate=(s,id,region)=>{const p=s.persons[id];return !!(p?.alive&&p.sex==='m'&&p.faction==='han'&&p.role==='prince'&&isLiuClan(s,id)&&!p.fief&&!p.office&&!p.regionalOffice&&p.id!==s.throne.orthodox&&p.id!==s.throne.occupant&&p.id!==s.throne.heir&&s.year-p.birth>=15&&!Object.values(s.princelyKingdoms||{}).some(entry=>entry.region!==region&&(entry.princeId===id||entry.pendingSuccession?.candidateId===id)))};

export function princelySuccessionCandidates(s,regionId){
 const entry=princelyKingdom(s,regionId);if(!entry||entry.princeId)return [];
 const predecessor=entry.previousPrinceId;
 const kinRank=p=>predecessor?(p.father===predecessor?2:p.father&&p.father===s.persons[predecessor]?.father?1:0):0;
 return Object.values(s.persons).filter(p=>validPetitionCandidate(s,p.id,regionId))
  .sort((a,b)=>kinRank(b)-kinRank(a)||a.id.localeCompare(b.id));
}

function ensureHouseholdFactions(s,entry){
 if(!entry.princeId)return;
 const initial=key=>30+Math.floor(roll(s,`princely-household:${entry.region}:${key}`)*41);
 if(!entry.householdFactions||typeof entry.householdFactions!=='object'||Array.isArray(entry.householdFactions))entry.householdFactions={courtStewards:initial('court'),localRetainers:initial('retainers')};
 for(const key of ['courtStewards','localRetainers'])entry.householdFactions[key]=clamp(Number.isFinite(entry.householdFactions[key])?Math.round(entry.householdFactions[key]):initial(key));
}

const HOUSEHOLD_GROUPS=['courtStewards','localRetainers'];
function householdName(s,id){
 const seeded=key=>roll({seed:s.seed,year:0,month:1},`${id}:${key}`);
 const surname=SURNAMES[Math.floor(seeded('surname')*SURNAMES.length)%SURNAMES.length];
 const given=GIVEN[Math.floor(seeded('given')*GIVEN.length)%GIVEN.length];
 return [surname,given,[`${surname[0]} ${given[0]}`,`${surname[1]}${given[1]}`]];
}
function ensureHouseholdOfficers(s,entry,site){
 if(!entry.princeId)return;
 if(!entry.householdOfficerIds||typeof entry.householdOfficerIds!=='object'||Array.isArray(entry.householdOfficerIds))entry.householdOfficerIds={};
 if(!entry.householdOfficerSerials||typeof entry.householdOfficerSerials!=='object'||Array.isArray(entry.householdOfficerSerials))entry.householdOfficerSerials={};
 for(const group of HOUSEHOLD_GROUPS){
  let serial=Number.isSafeInteger(entry.householdOfficerSerials[group])?Math.min(10000,Math.max(0,entry.householdOfficerSerials[group])):0;
  const current=entry.householdOfficerIds[group],expected=`royal-household:${site.id}:${group}:${serial}`;
  const person=s.persons[expected];
  if(person?.alive&&person.faction==='han'&&person.role==='household_officer'&&person.householdRegion===site.id&&person.householdGroup===group&&person.record==='fictional'){
   const [surname,,name]=householdName(s,expected);person.name=name;person.surname=surname[0];person.birthSurname=surname[0];
   person.competence=clamp(Number.isFinite(person.competence)?Math.round(person.competence):50);
   person.loyalty=clamp(Number.isFinite(person.loyalty)?Math.round(person.loyalty):60);
   entry.householdOfficerIds[group]=expected;entry.householdOfficerSerials[group]=serial;
   ensureHanPortraitSeed(person);continue;
  }
  if(person||current||s.persons[expected]||s.genealogy?.[expected])serial++;
  let id=`royal-household:${site.id}:${group}:${serial}`;
  while((s.persons[id]||s.genealogy?.[id])&&serial<10000){serial++;id=`royal-household:${site.id}:${group}:${serial}`}
  if(s.persons[id]||s.genealogy?.[id]){entry.householdOfficerIds[group]=null;continue}
  const seeded=key=>roll({seed:s.seed,year:0,month:1},`${id}:${key}`);
  const [surname,,name]=householdName(s,id);
  const birth=s.year-28-Math.floor(seeded('age')*20);
  const created={id,name,surname:surname[0],birthSurname:surname[0],sex:'m',birth,death:null,alive:true,record:'fictional',culture:['Han Chinese','汉'],faction:'han',role:'household_officer',profession:group==='courtStewards'?'royal court steward':'local royal retainer',title:group==='courtStewards'?['Royal court steward','王室谒者']:['Local royal retainer','地方门客'],householdRegion:site.id,householdGroup:group,homeland:site.id,location:site.id,competence:45+Math.floor(seeded('competence')*36),loyalty:45+Math.floor(seeded('loyalty')*36),ambition:25+Math.floor(seeded('ambition')*46),spouse:[],career:[{year:s.year,month:s.month,kind:'royal_household_service',region:site.id,group}]};
  if(!recordBirth(s,{id,birthSurname:created.birthSurname,birth,sex:'m'}).ok)continue;
  s.persons[id]=created;ensureHanPortraitSeed(created);
  entry.householdOfficerSerials[group]=serial;entry.householdOfficerIds[group]=id;
 }
}

const COMMUNITY_NAMES=[['East-field Hamlet','东田里'],['Riverbank Hamlet','河滨里'],['Market-road Hamlet','市道里'],['South-field Hamlet','南田里'],['Hill-foot Hamlet','山麓里']];
const satelliteBands={travel:[0,0],beginner:[0,0],standard:[0,1],hard:[1,2],expert:[2,2]};
export function princelyCommunities(entry){
 return [entry?.dependentCommunity,entry?.dependentOutpost,...(Array.isArray(entry?.dependentSatellites)?entry.dependentSatellites:[])].filter(item=>item&&typeof item==='object'&&!Array.isArray(item));
}
function satelliteCount(s,region){
 const [low,high]=satelliteBands[s.difficulty]||satelliteBands.standard;
 return low+Math.floor(roll({seed:s.seed,year:0,month:1},`princely-community:${region}:count`)*(high-low+1));
}
function ensureSatellites(s,entry,site,created=false){
 if(created&&s.princelyCommunityVersion===1)entry.dependentSatellites=Array.from({length:satelliteCount(s,site.id)},()=>({}));
 if(!Array.isArray(entry.dependentSatellites))return;
 entry.dependentSatellites=entry.dependentSatellites.slice(0,2);
 const names=new Set([entry.dependentCommunity.name[0],entry.dependentOutpost.name[0]]);
 entry.dependentSatellites=entry.dependentSatellites.map((value,index)=>{
  const suffix=`:satellite-${index+1}`,id=`royal-community:${site.id}${suffix}`;
  const seeded=key=>roll({seed:s.seed,year:0,month:1},`princely-community:${site.id}${suffix}:${key}`);
  const choices=COMMUNITY_NAMES.filter(name=>!names.has(name[0]));
  const chosen=choices[Math.floor(seeded('name')*choices.length)%choices.length];names.add(chosen[0]);
  const initial={population:Math.min(850,Math.max(350,Math.round(site.pop*12+seeded('pop')*180))),foodStock:3+Math.floor(seeded('food')*6),satisfaction:50+Math.floor(seeded('satisfaction')*21),security:45+Math.floor(seeded('security')*26)};
  const community=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  community.id=id;community.parentRegion=site.id;community.affiliation='han';community.name=chosen;community.record='fictional';
  community.population=Math.min(850,Math.max(350,Number.isFinite(community.population)?Math.round(community.population):initial.population));
  community.foodStock=Math.min(12,Math.max(0,Number.isFinite(community.foodStock)?Math.round(community.foodStock):initial.foodStock));
  community.satisfaction=clamp(Number.isFinite(community.satisfaction)?Math.round(community.satisfaction):initial.satisfaction);
  community.security=clamp(Number.isFinite(community.security)?Math.round(community.security):initial.security);
  community.watchPost=community.watchPost===true;
  community.irrigation=community.irrigation===true;
  const work=community.irrigationWork;
  community.irrigationWork=!community.irrigation&&validDate(s,work?.started)&&validDate(s,work?.lastProgress)&&monthNumber(work.lastProgress)>=monthNumber(work.started)&&Number.isInteger(work.remaining)&&work.remaining>=1&&work.remaining<=2?{started:{year:work.started.year,month:work.started.month},lastProgress:{year:work.lastProgress.year,month:work.lastProgress.month},remaining:work.remaining}:null;
  community.poorHarvestMonths=Math.min(12,Math.max(0,Number.isFinite(community.poorHarvestMonths)?Math.round(community.poorHarvestMonths):0));
  const pending=community.pendingPetition;
  community.pendingPetition=['watch','food','irrigation'].includes(pending?.kind)&&(pending.kind!=='watch'||!community.watchPost)&&(pending.kind!=='irrigation'||!community.irrigation&&!community.irrigationWork)&&validDate(s,pending.requested)?{kind:pending.kind,requested:{year:pending.requested.year,month:pending.requested.month}}:null;
  const decided=community.lastPetitionDecision;
  community.lastPetitionDecision=['fund','decline'].includes(decided?.decision)&&validDate(s,decided)?{year:decided.year,month:decided.month,decision:decided.decision,...(['watch','food','irrigation'].includes(decided.kind)?{kind:decided.kind}:{})}:null;
  return community;
 });
}
function ensureDependentCommunity(s,entry,site,outer=false){
 const suffix=outer?':outer':'',field=outer?'dependentOutpost':'dependentCommunity';
 const seeded=key=>roll({seed:s.seed,year:0,month:1},`princely-community:${site.id}${suffix}:${key}`);
 const firstName=Math.floor(roll({seed:s.seed,year:0,month:1},`princely-community:${site.id}:name`)*COMMUNITY_NAMES.length)%COMMUNITY_NAMES.length;
 const nameIndex=outer?(firstName+1+Math.floor(seeded('name')*(COMMUNITY_NAMES.length-1)))%COMMUNITY_NAMES.length:firstName;
 const chosen=COMMUNITY_NAMES[nameIndex];
 const initial=()=>({id:`royal-community:${site.id}${suffix}`,parentRegion:site.id,affiliation:'han',name:chosen,record:'fictional',population:Math.min(outer?850:1200,Math.max(350,Math.round(site.pop*(outer?12:24)+seeded('pop')*180))),foodStock:3+Math.floor(seeded('food')*6),satisfaction:50+Math.floor(seeded('satisfaction')*21),security:45+Math.floor(seeded('security')*26)});
 const community=entry[field]&&typeof entry[field]==='object'&&!Array.isArray(entry[field])?entry[field]:initial();
 const fresh=initial();
 community.id=fresh.id;community.parentRegion=site.id;community.affiliation='han';community.name=chosen;community.record='fictional';
 community.population=Math.min(outer?850:1200,Math.max(350,Number.isFinite(community.population)?Math.round(community.population):fresh.population));
 community.foodStock=Math.min(12,Math.max(0,Number.isFinite(community.foodStock)?Math.round(community.foodStock):fresh.foodStock));
 community.satisfaction=clamp(Number.isFinite(community.satisfaction)?Math.round(community.satisfaction):fresh.satisfaction);
 community.security=clamp(Number.isFinite(community.security)?Math.round(community.security):fresh.security);
 community.watchPost=community.watchPost===true;
 const pending=community.pendingPetition;
 community.pendingPetition=['watch','food'].includes(pending?.kind)&&(pending.kind!=='watch'||!community.watchPost)&&validDate(s,pending.requested)?{kind:pending.kind,requested:{year:pending.requested.year,month:pending.requested.month}}:null;
 const decided=community.lastPetitionDecision;
 community.lastPetitionDecision=['fund','decline'].includes(decided?.decision)&&validDate(s,decided)?{year:decided.year,month:decided.month,decision:decided.decision,...(['watch','food'].includes(decided.kind)?{kind:decided.kind}:{})}:null;
 entry[field]=community;
 return community;
}

function ensureVillageElder(s,community,site){
 // Legacy saves retain their existing village economy and personnel roster.
 if(s.princelyCommunityVersion!==1)return;
 let serial=Number.isSafeInteger(community.elderSerial)?Math.min(10000,Math.max(0,community.elderSerial)):0;
 const elderId=n=>`royal-elder:${community.id}:${n}`;
 const current=s.persons[elderId(serial)];
 if(current?.alive&&current.record==='fictional'&&current.faction==='han'&&current.role==='village_elder'&&current.villageId===community.id&&current.homeland===site.id){
  const [surname,,name]=householdName(s,current.id);
  current.name=name;current.surname=surname[0];current.birthSurname=surname[0];
  current.competence=clamp(Number.isFinite(current.competence)?Math.round(current.competence):55);
  current.loyalty=clamp(Number.isFinite(current.loyalty)?Math.round(current.loyalty):60);
  community.elderSerial=serial;community.elderId=current.id;ensureHanPortraitSeed(current);return;
 }
 if(current||community.elderId||s.genealogy?.[elderId(serial)])serial++;
 while(serial<10000&&(s.persons[elderId(serial)]||s.genealogy?.[elderId(serial)]))serial++;
 if(serial>=10000){community.elderId=null;return}
 const id=elderId(serial),seeded=key=>roll({seed:s.seed,year:0,month:1},`${id}:${key}`);
 const [surname,,name]=householdName(s,id),sex=seeded('sex')<0.35?'f':'m';
 const birth=s.year-35-Math.floor(seeded('age')*26);
 const person={id,name,surname:surname[0],birthSurname:surname[0],sex,birth,death:null,alive:true,record:'fictional',culture:['Han Chinese','汉'],faction:'han',role:'village_elder',profession:'village elder',title:['Village elder','村社耆老'],villageId:community.id,homeland:site.id,location:site.id,competence:45+Math.floor(seeded('competence')*36),loyalty:45+Math.floor(seeded('loyalty')*36),ambition:20+Math.floor(seeded('ambition')*31),spouse:[],career:[{year:s.year,month:s.month,kind:'village_service',region:site.id,village:community.id}]};
 if(!recordBirth(s,{id,birthSurname:person.birthSurname,birth,sex}).ok){community.elderId=null;return}
 s.persons[id]=person;ensureHanPortraitSeed(person);
 community.elderSerial=serial;community.elderId=id;
}

export function ensurePrincelyKingdoms(s){
 s.princelyKingdoms||={};
 for(const entry of Object.values(s.princelyKingdoms)){
  const site=s.regions.find(region=>region.id===entry.region);
  if(!site||site.kind!=='kingdom'||site.owner!=='han'){
   entry.pendingSuccession=null;
   for(const community of princelyCommunities(entry))community.pendingPetition=null;
  }
  else if(entry.pendingSuccession){const date=entry.pendingSuccession.requested;
   if(!date||!Number.isInteger(date.year)||!Number.isInteger(date.month)||date.month<1||date.month>12||monthNumber(s)<date.year*12+date.month)entry.pendingSuccession=null;
  }
  if(entry.lastCommunityProvision){const date=entry.lastCommunityProvision;
   if(!Number.isInteger(date.year)||!Number.isInteger(date.month)||date.month<1||date.month>12||monthNumber(s)<date.year*12+date.month)entry.lastCommunityProvision=null;
  }
 }
 for(const site of s.regions.filter(region=>region.kind==='kingdom'&&region.owner==='han')){
  const known=courtPrince(s,site.id),entry=s.princelyKingdoms[site.id];
  if(!entry){const created={region:site.id,princeId:known,imperialCourt:'han',householdTreasury:0,loyalty:known?clamp(s.persons[known].loyalty??site.loyalty):null,recorded:{year:s.year,month:s.month},militaryCommand:'imperial',foreignRelations:'imperial'};s.princelyKingdoms[site.id]=created;ensureHouseholdFactions(s,created);ensureHouseholdOfficers(s,created,site);ensureDependentCommunity(s,created,site);ensureDependentCommunity(s,created,site,true);ensureSatellites(s,created,site,true);for(const village of princelyCommunities(created))ensureVillageElder(s,village,site);continue}
  if(entry.princeId&&!eligiblePrince(s,entry.princeId,site.id)){entry.previousPrinceId=entry.princeId;entry.princeId=null;entry.vacantSince||={year:s.year,month:s.month}}
  entry.princeId=entry.princeId||known;
  entry.imperialCourt='han';entry.militaryCommand='imperial';entry.foreignRelations='imperial';
  entry.householdTreasury=Math.max(0,Number.isFinite(Number(entry.householdTreasury))?Number(entry.householdTreasury):0);
  entry.loyalty=entry.princeId?clamp(Number.isFinite(entry.loyalty)?entry.loyalty:s.persons[entry.princeId].loyalty??site.loyalty):null;
  ensureHouseholdFactions(s,entry);
  ensureHouseholdOfficers(s,entry,site);
  ensureDependentCommunity(s,entry,site);
  ensureDependentCommunity(s,entry,site,true);
  ensureSatellites(s,entry,site);
  for(const village of princelyCommunities(entry))ensureVillageElder(s,village,site);
 }
 return s.princelyKingdoms;
}

export function princelyKingdom(s,regionId){
 const site=s.regions.find(region=>region.id===regionId);
 return site?.kind==='kingdom'&&site.owner==='han'?s.princelyKingdoms?.[regionId]||null:null;
}

export function advancePrincelyKingdoms(s){
 ensurePrincelyKingdoms(s);
 for(const site of s.regions.filter(region=>region.kind==='kingdom'&&region.owner==='han')){
  const entry=s.princelyKingdoms[site.id];
  if(entry.pendingSuccession){
   const petition=entry.pendingSuccession;
   if(monthNumber(s)-petition.requested.year*12-petition.requested.month>=3){
    entry.pendingSuccession=null;
    if(!entry.princeId&&validPetitionCandidate(s,petition.candidateId,site.id)){
     const p=s.persons[petition.candidateId];p.fief=site.id;entry.princeId=p.id;entry.loyalty=clamp(p.loyalty??site.loyalty);entry.invested={year:s.year,month:s.month};entry.vacantSince=null;ensureHouseholdFactions(s,entry);ensureHouseholdOfficers(s,entry,site);
     log(s,['The Han court invests %NAME% as prince of %REGION%.','汉廷册封%NAME%为%REGION%王。'],{who:p.id,region:site.id,kind:'court'});
    }else log(s,['The succession petition for %REGION% lapses; the throne remains vacant.','%REGION%的请封未成，王位继续空缺。'],{region:site.id,kind:'court'});
   }
  }
  for(const [index,community] of princelyCommunities(entry).entries()){
   const outer=index>0,need=community.population>=800?2:1;
   if(index>1&&community.irrigationWork&&!site.siege&&monthNumber(s)>monthNumber(community.irrigationWork.lastProgress)){
    community.irrigationWork.lastProgress={year:s.year,month:s.month};
    community.irrigationWork.remaining--;
    if(community.irrigationWork.remaining===0){community.irrigationWork=null;community.irrigation=true;community.poorHarvestMonths=0;if(s.player==='han')log(s,['Irrigation channels in %REGION% are complete and now support local harvests.','%REGION%的灌溉沟渠竣工，开始改善当地收成。'],{region:site.id,kind:'court'})}
   }
   community.security=clamp(community.security+(site.siege?-3:site.unrest>30?-1:site.loyalty>70?1:0)+(community.watchPost?1:0));
   // Each village retains its own subsistence; the imperial taxable share is
   // settled separately by economy() and cannot withdraw this food.
   const elder=s.persons[community.elderId];
   const harvest=Math.max(0,Math.min(3,Math.max(1,Math.floor(site.grain/(outer?4:3)))+(index>1&&elder?.alive&&elder.competence>=70?1:0)+(index>1&&community.irrigation?1:0))-(community.security<30?1:0));
   community.foodStock=Math.min(12,community.foodStock+harvest);
   const eaten=Math.min(need,community.foodStock);community.foodStock-=eaten;
   community.lastBalance={year:s.year,month:s.month,harvest,eaten,need};
   if(index>1)community.poorHarvestMonths=community.irrigation||harvest>need?0:Math.min(12,community.poorHarvestMonths+1);
   if(eaten<need){community.satisfaction=clamp(community.satisfaction-3);site.loyalty=clamp(site.loyalty-1)}
   else if(community.foodStock>=3)community.satisfaction=clamp(community.satisfaction+1);
   if(community.security<30)community.satisfaction=clamp(community.satisfaction-1);
   if(elder?.alive)elder.loyalty=clamp(elder.loyalty+(community.satisfaction>=75?1:community.satisfaction<35?-1:0));
   const petitionReady=!community.pendingPetition&&(!community.lastPetitionDecision||monthNumber(s)-community.lastPetitionDecision.year*12-community.lastPetitionDecision.month>=12);
   if(petitionReady&&(eaten<need||!community.watchPost&&community.security<=50||index>1&&!community.irrigation&&!community.irrigationWork&&community.poorHarvestMonths>=3)){
    const kind=eaten<need?'food':!community.watchPost&&community.security<=50?'watch':'irrigation';
    community.pendingPetition={kind,requested:{year:s.year,month:s.month}};
    if(s.player==='han')log(s,kind==='food'?['Hungry village elders in %REGION% petition the Han court for grain relief.','%REGION%村社缺粮，耆老奏请汉廷赈粮。']:kind==='watch'?['Village elders in %REGION% petition the Han court for a watch post.','%REGION%村社耆老奏请汉廷设置守望设施。']:['Village elders in %REGION% petition the Han court to build irrigation channels.','%REGION%村社耆老奏请汉廷修建灌溉沟渠。'],{region:site.id,kind:'court'});
   }
  }
  if(s.player!=='han'){
   const request=princelyCommunities(entry).find(community=>community.pendingPetition?.kind==='food')||princelyCommunities(entry).find(community=>community.pendingPetition?.kind==='watch'&&community.security<=45)||princelyCommunities(entry).find(community=>community.pendingPetition?.kind==='irrigation'&&community.poorHarvestMonths>=3);
   if(request)applyCommunityPetition(s,site.id,request.id,'fund');
  }
  if(!entry.princeId)continue;
  const grant=Math.min(2,Math.max(0,Math.round(site.tax*(0.4+site.loyalty/150)*0.12)));
  if(grant>0&&s.factions.han.treasury>=grant){s.factions.han.treasury-=grant;entry.householdTreasury+=grant}
  if(s.player!=='han'){
   const hungry=princelyCommunities(entry).find(community=>community.foodStock<(community.population>=800?2:1));
   if(hungry)applyCommunityProvision(s,site.id,hungry.id);
  }
  // Royal loyalty responds to the health of its own fief, independently of
  // the centrally appointed chancellor's competence.
  const factions=entry.householdFactions;
  const factionDrift=factions.courtStewards-factions.localRetainers>=20?1:factions.localRetainers-factions.courtStewards>=20&&(s.persons[entry.princeId]?.ambition??0)>=45?-1:0;
  const drift=(site.loyalty<45?-1:site.loyalty>75?1:0)+factionDrift;
  entry.loyalty=clamp(entry.loyalty+drift);
  factions.courtStewards=clamp(factions.courtStewards+(entry.loyalty>75?1:entry.loyalty<35?-1:0));
  factions.localRetainers=clamp(factions.localRetainers+(site.loyalty>75?1:site.loyalty<35?-1:0));
  for(const group of HOUSEHOLD_GROUPS){const officer=s.persons[entry.householdOfficerIds?.[group]];if(officer?.alive)factions[group]=clamp(factions[group]+(officer.loyalty<35?-1:officer.competence>=70&&officer.loyalty>=50?1:0))}
 }
}

export function supportPrincelyHousehold(s,regionId,faction){
 if(s.finalized||s.player!=='han')return {ok:false,reason:'authority'};
 const entry=princelyKingdom(s,regionId),site=s.regions.find(region=>region.id===regionId);
 if(!entry?.princeId||!s.persons[entry.princeId]?.alive)return {ok:false,reason:'vacant'};
 if(!['courtStewards','localRetainers'].includes(faction))return {ok:false,reason:'faction'};
 if(entry.lastHouseholdSupport&&monthNumber(s)-entry.lastHouseholdSupport.year*12-entry.lastHouseholdSupport.month<3)return {ok:false,reason:'recent'};
 const treasury=faction==='courtStewards'?s.factions.han:entry,cost=faction==='courtStewards'?8:3,key=faction==='courtStewards'?'treasury':'householdTreasury';
 if(treasury[key]<cost)return {ok:false,reason:key};
 treasury[key]-=cost;const groups=entry.householdFactions,other=faction==='courtStewards'?'localRetainers':'courtStewards';
 groups[faction]=clamp(groups[faction]+12);groups[other]=clamp(groups[other]-4);
 const supported=s.persons[entry.householdOfficerIds?.[faction]],opposed=s.persons[entry.householdOfficerIds?.[other]];
 if(supported?.alive)supported.loyalty=clamp(supported.loyalty+4);
 if(opposed?.alive)opposed.loyalty=clamp(opposed.loyalty-2);
 if(faction==='courtStewards')entry.loyalty=clamp(entry.loyalty+2);
 else{site.loyalty=clamp(site.loyalty+5);entry.loyalty=clamp(entry.loyalty-2)}
 entry.lastHouseholdSupport={year:s.year,month:s.month,faction};
 log(s,faction==='courtStewards'?['The court strengthens its stewards in %REGION%; the prince turns toward the capital.','朝廷扶持%REGION%的王室谒者，诸侯王更亲近京师。']:['%NAME% funds local retainers in %REGION%; local support rises as court influence recedes.','%NAME%在%REGION%资助地方门客；地方拥戴提高，朝廷影响减弱。'],{who:entry.princeId,region:regionId,kind:'court'});
 return {ok:true,cost,faction};
}

function applyCommunityProvision(s,regionId,communityId){
 if(s.finalized)return {ok:false,reason:'authority'};
 const entry=princelyKingdom(s,regionId),site=s.regions.find(region=>region.id===regionId);
 if(!entry?.princeId||!s.persons[entry.princeId]?.alive)return {ok:false,reason:'vacant'};
 const community=princelyCommunities(entry).find(item=>item.id===(communityId||`royal-community:${regionId}`));
 if(!community)return {ok:false,reason:'community'};
 if(entry.lastCommunityProvision&&monthNumber(s)-entry.lastCommunityProvision.year*12-entry.lastCommunityProvision.month<3)return {ok:false,reason:'recent'};
 if(community.foodStock>10)return {ok:false,reason:'capacity'};
 if(entry.householdTreasury<3||s.factions.han.grain<2)return {ok:false,reason:'resources'};
 entry.householdTreasury-=3;s.factions.han.grain-=2;community.foodStock+=2;community.satisfaction=clamp(community.satisfaction+4);site.loyalty=clamp(site.loyalty+2);
 entry.lastCommunityProvision={year:s.year,month:s.month};
 if(s.player==='han')log(s,['The royal household sends two real grain batches to a dependent community in %REGION%.','王室向%REGION%的附属村社送达两批实粮。'],{region:regionId,kind:'court'});
 return {ok:true,householdCost:3,grainCost:2};
}

export function provisionPrincelyCommunity(s,regionId,communityId){
 if(s.player!=='han')return {ok:false,reason:'authority'};
 return applyCommunityProvision(s,regionId,communityId);
}

function applyCommunityPetition(s,regionId,communityId,decision){
 if(s.finalized)return {ok:false,reason:'authority'};
 const entry=princelyKingdom(s,regionId),site=s.regions.find(region=>region.id===regionId);
 if(!entry)return {ok:false,reason:'kingdom'};
 const community=princelyCommunities(entry).find(item=>item.id===communityId);
 if(!community?.pendingPetition||!['watch','food','irrigation'].includes(community.pendingPetition.kind)||community.pendingPetition.kind==='irrigation'&&!entry.dependentSatellites?.includes(community))return {ok:false,reason:'petition'};
 if(!['fund','decline'].includes(decision))return {ok:false,reason:'decision'};
 const kind=community.pendingPetition.kind;
 if(decision==='fund'){
  if(site.siege)return {ok:false,reason:'siege'};
  if(kind==='food'){
   if(community.foodStock>10)return {ok:false,reason:'capacity'};
   if(s.factions.han.treasury<4)return {ok:false,reason:'treasury'};
   if(s.factions.han.grain<2)return {ok:false,reason:'grain'};
   s.factions.han.treasury-=4;s.factions.han.grain-=2;community.foodStock+=2;community.satisfaction=clamp(community.satisfaction+5);site.loyalty=clamp(site.loyalty+1);
  }else if(kind==='irrigation'){
   if(community.irrigation||community.irrigationWork)return {ok:false,reason:'already_built'};
   if(s.factions.han.treasury<10)return {ok:false,reason:'treasury'};
   if(s.factions.han.grain<2)return {ok:false,reason:'grain'};
   s.factions.han.treasury-=10;s.factions.han.grain-=2;community.irrigationWork={started:{year:s.year,month:s.month},lastProgress:{year:s.year,month:s.month},remaining:2};community.satisfaction=clamp(community.satisfaction+3);site.loyalty=clamp(site.loyalty+1);
  }else{
   if(s.factions.han.treasury<8)return {ok:false,reason:'treasury'};
   s.factions.han.treasury-=8;community.watchPost=true;community.security=clamp(community.security+12);community.satisfaction=clamp(community.satisfaction+3);site.loyalty=clamp(site.loyalty+1);
  }
 }else{community.satisfaction=clamp(community.satisfaction-(kind==='food'?4:3));if(kind==='food')site.loyalty=clamp(site.loyalty-1)}
 community.pendingPetition=null;community.lastPetitionDecision={year:s.year,month:s.month,decision,kind};
 if(s.player==='han')log(s,kind==='food'?(decision==='fund'?['The Han court sends two grain batches from its own stores to a hungry village in %REGION%.','汉廷从实有粮仓拨两批粮，赈济%REGION%的缺粮村社。']:['The Han court declines a grain-relief petition in %REGION%.','汉廷驳回%REGION%村社的赈粮奏请。']):kind==='irrigation'?(decision==='fund'?['The Han court starts two months of irrigation work in %REGION% using its real treasury and grain.','汉廷动用实有国库与粮食，在%REGION%启动为期两个月的灌溉工程。']:['The Han court declines an irrigation petition in %REGION%.','汉廷驳回%REGION%村社的灌溉奏请。']):(decision==='fund'?['The Han court funds a local watch post in %REGION% from its treasury.','汉廷拨国库为%REGION%村社设置守望设施。']:['The Han court declines a village watch-post petition in %REGION%.','汉廷驳回%REGION%村社守望设施奏请。']),{region:regionId,kind:'court'});
 return {ok:true,decision,kind,cost:decision==='fund'?(kind==='food'?4:kind==='irrigation'?10:8):0,grainCost:decision==='fund'&&['food','irrigation'].includes(kind)?2:0,communityId};
}

export function respondPrincelyCommunityPetition(s,regionId,communityId,decision){
 if(s.player!=='han')return {ok:false,reason:'authority'};
 return applyCommunityPetition(s,regionId,communityId,decision);
}

export function petitionPrincelySuccession(s,regionId,candidateId){
 if(s.finalized||s.player!=='han')return {ok:false,reason:'authority'};
 const entry=princelyKingdom(s,regionId);
 if(!entry)return {ok:false,reason:'kingdom'};
 if(entry.princeId||entry.pendingSuccession)return {ok:false,reason:'occupied_or_pending'};
 if(!validPetitionCandidate(s,candidateId,regionId))return {ok:false,reason:'candidate'};
 if(s.factions.han.treasury<8)return {ok:false,reason:'treasury'};
 s.factions.han.treasury-=8;
 entry.pendingSuccession={candidateId,requested:{year:s.year,month:s.month}};
 log(s,['The court receives a petition to invest %NAME% in %REGION%; deliberation will take three months.','朝廷受理请封%NAME%为%REGION%王的奏请；三个月后议定。'],{who:candidateId,region:regionId,kind:'court'});
 return {ok:true,cost:8,months:3,candidateId};
}

export function grantPrincelyPatronage(s,regionId){
 if(s.finalized||s.player!=='han')return {ok:false,reason:'authority'};
 const entry=princelyKingdom(s,regionId),site=s.regions.find(region=>region.id===regionId);
 if(!entry?.princeId||!s.persons[entry.princeId]?.alive)return {ok:false,reason:'vacant'};
 if(entry.lastPatronage&&s.year*12+s.month-entry.lastPatronage.year*12-entry.lastPatronage.month<3)return {ok:false,reason:'recent'};
 if(s.factions.han.treasury<12)return {ok:false,reason:'treasury'};
 s.factions.han.treasury-=12;entry.householdTreasury+=6;entry.loyalty=clamp(entry.loyalty+7);site.loyalty=clamp(site.loyalty+3);
 entry.lastPatronage={year:s.year,month:s.month};
 log(s,['The court grants support to %NAME% in %REGION%; the royal household and local confidence improve.','朝廷赐予%REGION%的%NAME%；王室经费及地方拥戴上升。'],{who:entry.princeId,region:regionId,kind:'court'});
 return {ok:true,cost:12,princeId:entry.princeId};
}

export function fundPrincelyRelief(s,regionId){
 if(s.finalized||s.player!=='han')return {ok:false,reason:'authority'};
 const entry=princelyKingdom(s,regionId),site=s.regions.find(region=>region.id===regionId);
 if(!entry?.princeId||!s.persons[entry.princeId]?.alive)return {ok:false,reason:'vacant'};
 if(entry.lastRelief&&s.year*12+s.month-entry.lastRelief.year*12-entry.lastRelief.month<3)return {ok:false,reason:'recent'};
 if(entry.householdTreasury<3)return {ok:false,reason:'household_treasury'};
 entry.householdTreasury-=3;site.loyalty=clamp(site.loyalty+6);entry.loyalty=clamp(entry.loyalty+2);
 entry.lastRelief={year:s.year,month:s.month};
 log(s,['%NAME% funds local relief from the royal household in %REGION%.','%NAME%在%REGION%以王室经费赈济乡里。'],{who:entry.princeId,region:regionId,kind:'court'});
 return {ok:true,cost:3,princeId:entry.princeId};
}
