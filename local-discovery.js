import {ROUTES} from './data.js?v=world-main-merge-1';

export const LOCAL_DISCOVERY_LEVELS=Object.freeze({unknown:0,geographic:1,contacted:2,identified:3,surveyed:4,documented:5});

export const autonomousCourtCanPlan=entity=>['city_state','microstate','tribe'].includes(entity?.type)&&
 (entity.procedural||entity.historical)&&Number.isInteger(entity.population)&&Number.isInteger(entity.strategy);

export function localDiscoveryLevel(state,viewer,id){
 return state.localDiscovery?.[viewer]?.[id]?.level??LOCAL_DISCOVERY_LEVELS.unknown;
}

// A court can approach a co-located neighbor or an attested court across a
// neighboring land theater. Random foreign courts require an actual report.
// This is identity/contact knowledge, not a current census or garrison report.
export function localCourtKnowsPeer(state,viewer,peer){
 const own=state.regions.flatMap(region=>region.localEntities||[]).find(site=>site.id===viewer);
 if(!own||!peer?.id||peer.id===viewer)return false;
 if(localDiscoveryLevel(state,viewer,peer.id)>=LOCAL_DISCOVERY_LEVELS.identified)return true;
 if(own.theater===peer.theater)return true;
 return !!peer.historical&&ROUTES.some(([a,b,kind])=>kind!=='sea'&&(a===own.theater&&b===peer.theater||b===own.theater&&a===peer.theater));
}

export function localRulerKnown(state,viewer,entity){
 if(localDiscoveryLevel(state,viewer,entity.id)<LOCAL_DISCOVERY_LEVELS.identified)return false;
 if(!entity.lastSuccession)return true;
 return state.regions.some(region=>region.id===entity.theater&&region.owner===viewer)||
  state.localDiscovery?.[viewer]?.[entity.id]?.seenRulerId===entity.ruler?.id;
}

export function recordLocalDiscovery(state,viewer,id,level,source){
 const localViewer=state.regions.flatMap(region=>region.localEntities||[]).find(site=>site.id===viewer);
 const independentCourt=autonomousCourtCanPlan(localViewer);
 if(!state.factions?.[viewer]&&!independentCourt||!Number.isInteger(level)||level<1||level>5)return false;
 const entity=state.regions.flatMap(region=>region.localEntities||[]).find(item=>item.id===id);
 if(!entity)return false;
 state.localDiscovery||={};state.localDiscovery[viewer]||={};
 if(entity.type==='nomadic'){
  const prior=state.localDiscovery[viewer][id];
  if(prior?.seenTheater===entity.theater&&prior.level>=level)return false;
  state.localDiscovery[viewer][id]={level:Math.max(level,prior?.level||0),year:state.year,month:state.month,source,seenTheater:entity.theater};
  return true;
 }
 const prior=state.localDiscovery[viewer][id];
 const rulerId=entity.type==='strongman'&&level>=LOCAL_DISCOVERY_LEVELS.identified?entity.ruler?.id:null;
 if((prior?.level||0)>=level&&(!rulerId||prior.seenRulerId===rulerId))return false;
 state.localDiscovery[viewer][id]={...prior,level:Math.max(level,prior?.level||0),year:state.year,month:state.month,source,...(rulerId?{seenRulerId:rulerId}:{})};
 return true;
}

export function discoverLocalEntitiesInTheater(state,viewer,theaterId,level,source){
 const theater=state.regions.find(region=>region.id===theaterId);
 if(!theater)return 0;
 return (theater.localEntities||[]).filter(entity=>recordLocalDiscovery(state,viewer,entity.id,level,source)).length;
}

// A person who actually reached a host court can describe one place in the
// theater they left. A rejected offer or an undelivered letter has no witness.
export function discoverPoliticalRefugeeLead(state,viewer,theaterId){
 const theater=state.regions.find(region=>region.id===theaterId);
 if(!theater||!state.factions?.[viewer])return null;
 const candidates=(theater.localEntities||[]).map(entity=>({entity,level:entity.type==='wilderness'?1:2}))
  .filter(({entity,level})=>localDiscoveryLevel(state,viewer,entity.id)<level);
 if(!candidates.length)return null;
 state.world.intelSeed=(Math.imul(state.world.intelSeed,1664525)+1013904223)>>>0;
 const chosen=candidates[Math.floor(state.world.intelSeed/4294967296*candidates.length)];
 return recordLocalDiscovery(state,viewer,chosen.entity.id,chosen.level,'political_refugee')?chosen.entity.id:null;
}

// A delivered buyer-funded caravan can bring home one limited observation
// from the theaters it actually traversed. Its route is saved on the cargo;
// selecting from that route leaves unseen places elsewhere untouched.
export function discoverMerchantRouteLead(state,viewer,route,shipmentId){
 if(!state.factions?.[viewer]||!Array.isArray(route)||typeof shipmentId!=='string')return null;
 const candidates=[...new Set(route)].flatMap(id=>state.regions.find(region=>region.id===id)?.localEntities||[])
  .filter(entity=>entity.type!=='nomadic')
  .map(entity=>({entity,level:entity.type==='wilderness'?1:2}))
  .filter(({entity,level})=>localDiscoveryLevel(state,viewer,entity.id)<level);
 if(!candidates.length)return null;
 let hash=2166136261;
 for(const character of `${viewer}:${shipmentId}`)hash=Math.imul(hash^character.charCodeAt(0),16777619)>>>0;
 const {entity,level}=candidates[hash%candidates.length];
 return recordLocalDiscovery(state,viewer,entity.id,level,'merchant_route')?entity.id:null;
}

// Only the viewer's own or directly adjacent theater establishes opening
// local knowledge. A distant theater control assumption is not local contact.
export function discoverFrontierLocalities(state,viewer){
 const owned=new Set(state.regions.filter(region=>region.owner===viewer).map(region=>region.id));
 const adjacent=new Set(),adjacentLand=new Set();
 for(const [a,b,kind] of ROUTES){if(owned.has(a)){adjacent.add(b);if(kind!=='sea')adjacentLand.add(b)}if(owned.has(b)){adjacent.add(a);if(kind!=='sea')adjacentLand.add(a)}}
 for(const theater of state.regions)for(const entity of theater.localEntities||[]){
  if(entity.type==='nomadic'){
   if(owned.has(theater.id))recordLocalDiscovery(state,viewer,entity.id,5,'own_control');
   else if(state.armies.some(army=>army.owner===viewer&&army.region===theater.id&&army.men>0))recordLocalDiscovery(state,viewer,entity.id,4,'army_sighting');
   else if(adjacentLand.has(theater.id))recordLocalDiscovery(state,viewer,entity.id,3,'frontier');
   continue;
  }
  if(entity.type==='wilderness'){
   if(owned.has(theater.id))recordLocalDiscovery(state,viewer,entity.id,3,'own_geography');
   else if(state.armies.some(army=>army.owner===viewer&&army.region===theater.id&&army.men>0))recordLocalDiscovery(state,viewer,entity.id,3,'army_geography');
   else if(adjacentLand.has(theater.id))recordLocalDiscovery(state,viewer,entity.id,1,'frontier_geography');
   continue;
  }
  // A petition carried by a third party is not a survey. Sending it,
  // reloading it or receiving a refusal gives no new local intelligence.
  const involved=entity.controller===viewer||entity.overlord===viewer||
   (entity.pending?.actor===viewer&&!entity.pending.introduction)||entity.siege?.actor===viewer||
   (entity.lastOutcome?.actor===viewer&&!entity.lastOutcome.introduction)||entity.access?.[viewer]>state.year*12+state.month;
  if(owned.has(theater.id)||entity.controller===viewer)recordLocalDiscovery(state,viewer,entity.id,5,'own_control');
  else if(involved)recordLocalDiscovery(state,viewer,entity.id,4,'own_contact');
  else if((entity.type==='nomadic'?adjacentLand:adjacent).has(theater.id))recordLocalDiscovery(state,viewer,entity.id,entity.type==='village'?1:3,'frontier');
 }
}

export function initializeLocalDiscovery(state){
 state.localDiscovery||={};
 // Local courts keep private scout and charter reports without a national
 // faction entry. A dissolved claimant or removed site has neither identity.
 const courts=new Set(state.regions.flatMap(region=>region.localEntities||[]).filter(autonomousCourtCanPlan).map(site=>site.id));
 for(const viewer of Object.keys(state.localDiscovery))
  if(!Object.hasOwn(state.factions||{},viewer)&&!courts.has(viewer))delete state.localDiscovery[viewer];
 for(const viewer of Object.keys(state.factions||{})){
  state.localDiscovery[viewer]||={};
  discoverFrontierLocalities(state,viewer);
  if(['caesar','senate'].includes(viewer))for(const theater of state.regions)for(const entity of theater.localEntities||[]){
   if(entity.type==='roman_town'||entity.id==='massilia')recordLocalDiscovery(state,viewer,entity.id,3,'roman_public');
  }
 }
 return state;
}
