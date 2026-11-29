import {FACTIONS} from './data.js?v=world-main-merge-1';

export function validPlayableCampaign(data){
 if(!data||typeof data.player!=='string'||!data.player||!Array.isArray(data.regions)||!data.regions.length||!Array.isArray(data.armies)||!data.factions||!Object.hasOwn(data.factions,data.player))return false;
 const sites=data.regions.flatMap(region=>Array.isArray(region.localEntities)?region.localEntities:[]),siteIds=new Set(sites.filter(site=>site?.type==='city_state'&&typeof site.id==='string').map(site=>site.id));
 const current=data.year*12+data.month;
 if(sites.some(site=>{
  return [site?.npcPeerDefenseOffer,site?.npcPeerTradeOffer].some(npc=>npc!=null&&(site.type!=='city_state'||Array.isArray(npc)||typeof npc!=='object'||typeof npc.host!=='string'||npc.host===site.id||!siteIds.has(npc.host)||!Number.isInteger(npc.remaining)||npc.remaining<1||npc.remaining>2||!Number.isInteger(npc.lastAdvancedAt)||!Number.isInteger(data.year)||!Number.isInteger(data.month)||data.month<1||data.month>12||npc.lastAdvancedAt<current-2||npc.lastAdvancedAt>current));
 }))return false;
 // Main now allows several established court starts. Keep those saves valid;
 // only a generated local-city campaign needs the extra site and envoy checks.
 if(data.scenario!=='local_city')return true;
 if(data.localCampaign?.id!==data.player||data.scenario!=='local_city'||!data.regions.some(region=>region.localEntities?.some(entity=>entity.id===data.player&&entity.type==='city_state'&&(entity.procedural||entity.id==='massilia'&&entity.historical&&entity.ruler?.fictional))))return false;
 // A court can dissolve while an already-paid envoy is travelling. Its
 // historical recipient remains valid in the save even without a live court.
 const validOffer=(offer,max)=>offer==null||!Array.isArray(offer)&&typeof offer==='object'&&typeof offer.host==='string'&&offer.host!==data.player&&Object.hasOwn(FACTIONS,offer.host)&&Number.isInteger(offer.remaining)&&offer.remaining>=1&&offer.remaining<=max;
 const peerOffer=data.localCampaign.peerTradeOffer;
 const validPeer=peerOffer==null||!Array.isArray(peerOffer)&&typeof peerOffer==='object'&&typeof peerOffer.host==='string'&&peerOffer.host!==data.player&&data.regions.some(region=>region.localEntities?.some(entity=>entity.id===peerOffer.host&&entity.type==='city_state'))&&Number.isInteger(peerOffer.remaining)&&peerOffer.remaining>=1&&peerOffer.remaining<=2;
 const aidOffer=data.localCampaign.peerAidOffer;
 const validAid=aidOffer==null||!Array.isArray(aidOffer)&&typeof aidOffer==='object'&&typeof aidOffer.host==='string'&&aidOffer.host!==data.player&&data.regions.some(region=>region.localEntities?.some(entity=>entity.id===aidOffer.host&&entity.type==='city_state'))&&Number.isInteger(aidOffer.remaining)&&aidOffer.remaining>=1&&aidOffer.remaining<=2;
 const giftOffer=data.localCampaign.peerGiftOffer;
 const validGift=giftOffer==null||!Array.isArray(giftOffer)&&typeof giftOffer==='object'&&typeof giftOffer.host==='string'&&giftOffer.host!==data.player&&data.regions.some(region=>region.localEntities?.some(entity=>entity.id===giftOffer.host&&entity.type==='city_state'))&&Number.isInteger(giftOffer.remaining)&&giftOffer.remaining>=1&&giftOffer.remaining<=2&&giftOffer.escrow===4;
 const defenseOffer=data.localCampaign.peerDefenseOffer;
 const validDefense=defenseOffer==null||!Array.isArray(defenseOffer)&&typeof defenseOffer==='object'&&typeof defenseOffer.host==='string'&&defenseOffer.host!==data.player&&data.regions.some(region=>region.localEntities?.some(entity=>entity.id===defenseOffer.host&&entity.type==='city_state'))&&Number.isInteger(defenseOffer.remaining)&&defenseOffer.remaining>=1&&defenseOffer.remaining<=2;
 const cooldown=data.localCampaign.peerAidCooldown;
 const validCooldown=cooldown==null||!Array.isArray(cooldown)&&typeof cooldown==='object'&&Object.entries(cooldown).length<=30&&Object.entries(cooldown).every(([id,until])=>data.regions.some(region=>region.localEntities?.some(entity=>entity.id===id&&entity.type==='city_state'))&&Number.isInteger(until)&&until>=data.localCampaign.startedAt&&until<=data.year*12+data.month+12);
 const giftCooldown=data.localCampaign.peerGiftCooldown;
 const validGiftCooldown=giftCooldown==null||!Array.isArray(giftCooldown)&&typeof giftCooldown==='object'&&Object.entries(giftCooldown).length<=30&&Object.entries(giftCooldown).every(([id,until])=>data.regions.some(region=>region.localEntities?.some(entity=>entity.id===id&&entity.type==='city_state'))&&Number.isInteger(until)&&until>=data.localCampaign.startedAt&&until<=data.year*12+data.month+12);
 const contacts=data.localCampaign.peerContacts;
 const validContacts=contacts==null||!Array.isArray(contacts)&&typeof contacts==='object'&&Object.entries(contacts).length<=30&&Object.entries(contacts).every(([id,record])=>{
  const peer=data.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id===id&&entity.type==='city_state');
  return peer&&record&&!Array.isArray(record)&&typeof record.rulerId==='string'&&data.world?.localRulers?.[record.rulerId]?.polityId===id&&Array.isArray(record.name)&&record.name.length===2&&record.name.every(value=>typeof value==='string'&&value.length>0&&value.length<=80)&&Number.isInteger(record.year)&&Number.isInteger(record.month)&&record.month>=1&&record.month<=12&&record.year*12+record.month<=data.year*12+data.month&&typeof record.accepted==='boolean'&&(record.purpose===undefined||['aid','gift','defense'].includes(record.purpose));
 });
 const validRights=sites.every(site=>{
  const rights=site.peerDefenseRights;
  if(rights!=null&&(Array.isArray(rights)||typeof rights!=='object'||Object.entries(rights).length>30||Object.entries(rights).some(([id,until])=>id===site.id||!siteIds.has(id)||!Number.isInteger(until)||until<data.localCampaign.startedAt||until>data.year*12+data.month+24)))return false;
  const aid=site.siege?.defenseAidFrom;
  if(aid!=null&&(!Array.isArray(aid)||aid.length>30||new Set(aid).size!==aid.length||aid.some(id=>typeof id!=='string'||!siteIds.has(id))))return false;
  const recent=site.lastDefenseAid;
  return recent==null||!Array.isArray(recent)&&typeof recent==='object'&&siteIds.has(recent.peerId)&&recent.peerId!==site.id&&recent.food===2&&Number.isInteger(recent.soldiers)&&recent.soldiers>=0&&recent.soldiers<=200&&Number.isInteger(recent.year)&&Number.isInteger(recent.month)&&recent.month>=1&&recent.month<=12&&recent.year*12+recent.month<=data.year*12+data.month;
 });
 const offers=[data.localCampaign.tradeOffer,peerOffer,aidOffer,giftOffer,defenseOffer,data.localCampaign.protectionOffer,data.localCampaign.independenceOffer];
 return validOffer(offers[0],2)&&validPeer&&validAid&&validGift&&validDefense&&validCooldown&&validGiftCooldown&&validContacts&&validRights&&validOffer(offers[5],3)&&validOffer(offers[6],2)&&offers.filter(Boolean).length<=1;
}
