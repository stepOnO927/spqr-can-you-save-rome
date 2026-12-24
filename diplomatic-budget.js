import {AGREEMENT_TYPES} from './agreements.js?v=world-main-merge-1';
import {minimumReturnFare} from './person-travel-route.js';

// A planning allowance, not a second purse. The normal travel and treaty
// handlers still charge exactly once. Do not look inside a sealed reply.
export function diplomaticFunds(s,actor,returning=null){
 let available=s.factions[actor].treasury;
 if(actor===s.player)return available;
 for(const letter of s.world?.agreementLetters||[]){
  if(letter.actor===actor&&letter.status==='pending'&&!letter.ratified)
   available-=(AGREEMENT_TYPES[letter.type]?.cost||0)+(letter.compensation||0);
 }
 for(const event of s.world?.aiSocialGatherings||[]){
  if(event.status==='scheduled'&&event.target===actor)available-=2;
  if(event.actor!==actor||event===returning)continue;
  const scheduled=event.status==='scheduled';
  if(!scheduled&&event.returnTrip?.status!=='waiting')continue;
  const guest=s.world.characters[event.guestId];
  if(!guest?.alive||guest.missing||guest.faction!==actor)continue;
  const from=scheduled||guest.travel?event.venue:guest.location;
  const fare=minimumReturnFare(s,guest,actor,from);
  // A closed frontier should not prevent the very talks that may reopen it.
  if(fare!==null)available-=fare;
 }
 return available;
}

export function visitFareLimit(s,actor,guestId,venue,postage=0){
 const guest=s.world.characters[guestId];
 if(!guest?.alive||guest.faction!==actor||guest.missing||guest.travel)return 0;
 const available=diplomaticFunds(s,actor)-postage;
 if(available<7)return 0;
 const fare=minimumReturnFare(s,guest,actor,venue);
 // Keep the existing four-coin contingency, including the return fare.
 return fare===null?0:Math.max(0,available-Math.max(4,fare));
}
