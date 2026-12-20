import {grandAdjacent} from './grand-operations.js';
import {localBuildingEffects} from './development.js?v=20261213';

export const HOME_CULTURE={caesar:'roman-local',senate:'roman-local',egypt:'egypt',galatia:'galatia',bosporus:'bosporus',parthia:'parthia',armenia:'armenia',numidia:'north-african',mauretania:'north-african'};

const traditionFor=owner=>({caesar:'roman-cults',senate:'roman-cults',egypt:'egyptian-cults',galatia:'local-cults',bosporus:'hellenic-cults',parthia:'local-cults',armenia:'local-cults',numidia:'local-cults',mauretania:'local-cults'})[owner]||'local-cults';
export const productiveEstateRegion=region=>['plain','hills'].includes(region.terrain)&&region.food>=2;
export const estateLaborActive=(state,owner)=>state.development?.[owner]?.slots?.economy?.includes('estate-labor-control')||false;
export const tenantSharesActive=(state,owner)=>state.development?.[owner]?.slots?.economy?.includes('negotiated-crop-shares')||false;
export const seasonalLaborActive=(state,owner)=>state.development?.[owner]?.slots?.economy?.includes('seasonal-labor-contracts')||false;
export function provinceFaith(region){
 const dominant=({egypt:'egyptian-cults',achaia:'hellenic-cults',epirus:'hellenic-cults',anatolia:'hellenic-cults',bosporus:'hellenic-cults'})[region.macro]||(['parthia','armenia','galatia','africa','numidia','mauretania'].includes(region.macro)?'local-cults':'roman-cults');
 const minority=dominant==='roman-cults'?'local-cults':dominant==='egyptian-cults'?'hellenic-cults':'roman-cults';
 return [{id:dominant,share:70},{id:minority,share:30}];
}
export function initializeLocalSociety(state){if(!state.grandMap)return state;state.religion ||= {};for(const owner of Object.keys(state.factions))state.religion[owner] ||= {policy:'customary',transition:null};for(const r of state.regions){r.faiths ||= provinceFaith(r);r.initialPopulation ||= r.population;r.civicSatisfaction ??= r.loyalty;r.integration ??= 55;r.priesthood ||= {tradition:r.faiths[0].id,influence:40}}return state}
export function setReligiousPolicy(state,owner,policy){
 initializeLocalSociety(state);const record=state.religion?.[owner],f=state.factions[owner];
 if(!record||!['customary','local-rites','civic-patronage'].includes(policy)||record.policy===policy||record.transition)return {ok:false,reason:'policy'};
 if(f.treasury<18)return {ok:false,reason:'treasury'};
 f.treasury-=18;f.stability=Math.max(0,f.stability-2);record.transition={policy,remaining:3};return {ok:true,months:3,cost:18};
}
export function advanceReligion(state){
 if(!state.grandMap)return;initializeLocalSociety(state);
 for(const [owner,record] of Object.entries(state.religion)){
  if(record.transition&&--record.transition.remaining<=0){record.policy=record.transition.policy;record.transition=null}
  if(record.policy==='civic-patronage'&&state.factions[owner]?.treasury>0){state.factions[owner].treasury-=1;state.factions[owner].legitimacy=Math.min(100,state.factions[owner].legitimacy+1)}
 }
 if(state.month%3!==0)return;
 for(const r of state.regions){if(!r.priesthood)continue;const policy=state.religion[r.owner]?.policy||'customary',aligned=r.priesthood.tradition===traditionFor(r.owner);
  const templeGuarantee=state.development?.[r.owner]?.slots?.culture?.includes('egyptian-temple-revenues')&&r.culture==='egypt'&&r.faiths?.[0]?.id==='egyptian-cults'&&r.priesthood.tradition==='egyptian-cults';
  r.priesthood.influence=Math.max(15,Math.min(80,r.priesthood.influence+(policy==='civic-patronage'?(aligned?2:-2):policy==='local-rites'?1:0)+(templeGuarantee?1:0)));
 }
}
export function faithSatisfaction(state,region){
 if(!state.grandMap||state.month%3!==0)return 0;
 const ideas=state.development?.[region.owner]?.slots?.culture||[],policy=state.religion?.[region.owner]?.policy||'customary',dominant=region.faiths?.[0]?.id,aligned=dominant===traditionFor(region.owner);
 const attendedRites=region.priesthood?.tradition===dominant&&region.priesthood.influence>=35;
 const protectedSanctuary=ideas.includes('sanctuary-protection')&&!aligned&&attendedRites;
 const ancestralPatronage=ideas.includes('ancestral-rites')&&attendedRites?(aligned?1:-1):0;
 const baseline=policy==='local-rites'?(!aligned?1:0):policy==='civic-patronage'?(aligned?1:-2):region.integration<65&&!aligned?-1:0;
 const ritesAccord=policy==='local-rites'&&ideas.includes('provincial-rites-charter')&&!aligned&&region.faiths?.some(faith=>faith.id!==dominant&&faith.share>=25);
 const templeGuarantee=ideas.includes('egyptian-temple-revenues')&&region.culture==='egypt'&&dominant==='egyptian-cults'&&attendedRites;
 return baseline+(protectedSanctuary?1:0)+ancestralPatronage+(ritesAccord?1:0)+(templeGuarantee?1:0);
}
// A neighboring court can weigh the treatment of an influential border cult
// that it shares. Cicero describes allies protesting damage to Sicilian rites
// (In Verrem 2.4.113–115); this five-point alliance credit is a game value,
// not an attested decision by any court in 49 BCE.
export function provincialRitesCredit(state,actor,target){
 if(!state.grandMap||!state.factions?.[actor]||!state.factions?.[target]||actor===target||target==='rebels')return 0;
 const policy=state.religion?.[actor]?.policy;
 if(!['local-rites','civic-patronage'].includes(policy))return 0;
 const tradition=traditionFor(target);
 if(tradition===traditionFor(actor))return 0;
 const ownerBySite=new Map(state.regions.map(site=>[site.id,site.owner]));
 const sharedBorderCult=state.regions.some(site=>site.owner===actor&&site.faiths?.[0]?.id===tradition&&site.priesthood?.tradition===tradition&&site.priesthood.influence>=35&&grandAdjacent(site.id).some(edge=>!edge.sea&&ownerBySite.get(edge.to)===target));
 return sharedBorderCult?(policy==='local-rites'?5:-5):0;
}
export function religionPanel(state,lang){
 if(!state.grandMap)return '';
 initializeLocalSociety(state);
 const zh=lang==='zh',record=state.religion[state.player],f=state.factions[state.player];
 const label={'customary':zh?'沿用地方旧制':'Customary balance','local-rites':zh?'承认地方祭仪':'Recognize local rites','civic-patronage':zh?'资助城邦祭仪':'Civic patronage'};
 const effects={
  customary:zh?'无月度费用；异于本国习俗且融合度低于65的领土，每季度公共满意度−1。':'No monthly charge. Territories outside the court tradition with integration below 65 lose 1 civic satisfaction each quarter.',
  'local-rites':zh?'无月度费用；异于本国习俗的领土，每季度公共满意度+1；各地祭司团影响每季度+1。与共享边境祭仪的王廷结盟时，信用+5。':'No monthly charge. Outside-tradition territories gain 1 civic satisfaction each quarter; local priesthood influence gains 1 each quarter. Alliance credit +5 when a neighboring court shares the border cult.',
  'civic-patronage':zh?'国库有钱时每月−1¤、正统性+1（上限100）；每季度本国习俗领土满意度+1、异俗领土−2。祭司团影响每季度在本国习俗领土+2、异俗领土−2。共享边境祭仪的结盟信用−5。':'While treasury is positive: −1¤ and +1 legitimacy each month (cap 100). Each quarter, home-tradition territories gain 1 civic satisfaction and outside-tradition territories lose 2. Priesthood influence changes each quarter by +2 or −2 respectively. Shared-border-cult alliance credit −5.'
 };
 const policy=['customary','local-rites','civic-patronage'].map(id=>'<div class="religion-choice"><button data-religion-policy="'+id+'" '+(record.policy===id||record.transition||f.treasury<18?'disabled':'')+'>'+label[id]+'</button><small>'+effects[id]+'</small></div>').join('');
 const mismatched=state.regions.filter(r=>r.owner===state.player&&r.faiths?.[0]?.id!==traditionFor(state.player)).length;
 return '<section class="dev-category religion-panel"><h3>'+(zh?'地方宗教与祭司团':'PROVINCIAL RITES & PRIESTHOODS')+'</h3><p>'+(zh?'这是公元前49年的地方祭仪政策，不是后世的国教制度。政策与各省主要信仰、祭司团影响、人口迁移及有共同边境祭仪的王廷结盟互动。':'These are local rites in 49 BCE, not a later state religion. Policy interacts with provincial traditions, priesthood influence, migration and alliances with neighboring courts that share an influential border cult.')+'</p><p>'+(zh?'当前政策':'Current policy')+': '+label[record.policy]+' · '+(zh?'主要信仰与本国习俗不同的领土':'territories with a different dominant tradition')+' '+mismatched+'</p><p class="religion-terms">'+(zh?'更改政策：支付18¤、稳定度−2，经过3个月生效。':'Changing policy: pay 18¤, lose 2 stability, and wait 3 months for it to take effect.')+'</p>'+(record.transition?'<p class="dev-status">'+(zh?'政策过渡中':'Transition underway')+' · '+record.transition.remaining+(zh?'月':'m')+'</p>':'')+policy+'</section>';
}
export function foodShortageTier(food){return food<=-20?3:food<=-8?2:food<0?1:0}
// A city can absorb only bounded growth and distressed arrivals. The opening
// capacity is a game abstraction; a completed sewer adds room for 20% of the
// city's starting population without displacing existing residents on old saves.
export function urbanCapacity(region){
 if(region.terrain!=='urban')return Infinity;
 const starting=Math.max(1000,Number(region.initialPopulation)||Number(region.population)||1000);
 return Math.round(starting*(1.1+(localBuildingEffects(region).urbanCapacity||0)));
}
export function advanceDemography(state){
 if(!state.grandMap)return;
 const changes=[];
 for(const r of state.regions){const faction=state.factions[r.owner];if(!faction||r.owner==='rebels')continue;const population=r.population||0;const shortage=foodShortageTier(faction.food);if(shortage){r.population=Math.max(1000,Math.round(population*([1,.9995,.999,.998][shortage])));if(shortage===3)r.civicSatisfaction=Math.max(0,r.civicSatisfaction-1)}else if(r.civicSatisfaction>65)r.population=Math.max(population,Math.min(urbanCapacity(r),Math.round(population*1.0003)));
  if(r.civicSatisfaction>=35)continue;
  const destination=grandAdjacent(r.id).map(e=>state.regions.find(x=>x.id===e.to)).filter(x=>x?.owner===r.owner&&x.civicSatisfaction>r.civicSatisfaction+20&&x.population<urbanCapacity(x)).sort((a,b)=>b.civicSatisfaction-a.civicSatisfaction)[0];
  if(destination){
   const rural=productiveEstateRegion(r);
   const seasonal=rural&&seasonalLaborActive(state,r.owner);
   const limit=seasonal?300:rural&&tenantSharesActive(state,r.owner)?225:150;
   const leaving=Math.min(limit,Math.floor(population*(seasonal?.003:.002)));
   // Restrict the actual departing group, including villages below the ordinary cap.
   const people=rural&&estateLaborActive(state,r.owner)?Math.floor(leaving/2):leaving;
   changes.push({from:r,to:destination,people});
  }
 }
 for(const {from,to,people:planned} of changes){const previous=to.population,people=Math.min(planned,Math.max(0,urbanCapacity(to)-previous));if(!people||from.population-people<1000)continue;const total=previous+people,faiths=new Map();for(const item of to.faiths||[])faiths.set(item.id,(faiths.get(item.id)||0)+previous*item.share/100);for(const item of from.faiths||[])faiths.set(item.id,(faiths.get(item.id)||0)+people*item.share/100);to.faiths=[...faiths].map(([id,count])=>({id,share:Math.round(count/total*100)})).filter(x=>x.share>0).sort((a,b)=>b.share-a.share);from.population-=people;to.population=total}
}
