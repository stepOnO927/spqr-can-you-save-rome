import {FACTIONS} from './data.js?v=world-main-merge-1';

export function validPlayableCampaign(data){
 if(!data||typeof data.player!=='string'||!data.player||!Array.isArray(data.regions)||!data.regions.length||!Array.isArray(data.armies)||!data.factions||!Object.hasOwn(data.factions,data.player))return false;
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
 const cooldown=data.localCampaign.peerAidCooldown;
 const validCooldown=cooldown==null||!Array.isArray(cooldown)&&typeof cooldown==='object'&&Object.entries(cooldown).length<=30&&Object.entries(cooldown).every(([id,until])=>data.regions.some(region=>region.localEntities?.some(entity=>entity.id===id&&entity.type==='city_state'))&&Number.isInteger(until)&&until>=data.localCampaign.startedAt&&until<=data.year*12+data.month+12);
 const giftCooldown=data.localCampaign.peerGiftCooldown;
 const validGiftCooldown=giftCooldown==null||!Array.isArray(giftCooldown)&&typeof giftCooldown==='object'&&Object.entries(giftCooldown).length<=30&&Object.entries(giftCooldown).every(([id,until])=>data.regions.some(region=>region.localEntities?.some(entity=>entity.id===id&&entity.type==='city_state'))&&Number.isInteger(until)&&until>=data.localCampaign.startedAt&&until<=data.year*12+data.month+12);
 const contacts=data.localCampaign.peerContacts;
 const validContacts=contacts==null||!Array.isArray(contacts)&&typeof contacts==='object'&&Object.entries(contacts).length<=30&&Object.entries(contacts).every(([id,record])=>{
  const peer=data.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id===id&&entity.type==='city_state');
  return peer&&record&&!Array.isArray(record)&&typeof record.rulerId==='string'&&data.world?.localRulers?.[record.rulerId]?.polityId===id&&Array.isArray(record.name)&&record.name.length===2&&record.name.every(value=>typeof value==='string'&&value.length>0&&value.length<=80)&&Number.isInteger(record.year)&&Number.isInteger(record.month)&&record.month>=1&&record.month<=12&&record.year*12+record.month<=data.year*12+data.month&&typeof record.accepted==='boolean'&&(record.purpose===undefined||['aid','gift'].includes(record.purpose));
 });
 const offers=[data.localCampaign.tradeOffer,peerOffer,aidOffer,giftOffer,data.localCampaign.protectionOffer,data.localCampaign.independenceOffer];
 return validOffer(offers[0],2)&&validPeer&&validAid&&validGift&&validCooldown&&validGiftCooldown&&validContacts&&validOffer(offers[4],3)&&validOffer(offers[5],2)&&offers.filter(Boolean).length<=1;
}
