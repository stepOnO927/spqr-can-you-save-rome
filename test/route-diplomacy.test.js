import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave,startExpedition} from '../engine.js?v=world-main-merge-1';
import {advanceAgreementProposals,answerAgreementProposal,sendAgreementProposal} from '../agreement-negotiations.js?v=world-main-merge-1';
import {militaryAccessStatus} from '../border-access.js?v=world-main-merge-1';
import {routeDiplomacy,passageTerms,requestRoutePassage,routeScoutQuote,investigateRouteStop} from '../route-diplomacy.js';
import {planRoutes} from '../route-planner.js';
import {validPlayableCampaign} from '../local-campaign-save.js';

const scope=['parthia','media','hecatompylos','aria','merv'];
const unit=s=>s.armies.find(a=>a.id==='italy');
const quote=s=>routeDiplomacy(s,'italy',planRoutes(s,'italy','merv').recommended);
const request=(s,q,ids,fee=0)=>requestRoutePassage(s,q,'parthia',ids,fee);
const next=s=>{s.month++;advanceAgreementProposals(s)};
const funds=s=>s.factions.senate.treasury;
function campaign(){
 const s=newGame('senate',{eurasia:true,seed:1});
 unit(s).region='syria';
 s.relations['parthia:senate']=90;
 s.seed=1;
 return s;
}

test('the council buys passage only through the selected stops, not the rest of a foreign corridor',()=>{
 let s=campaign();
 const q=quote(s),before=funds(s);
 assert.deepEqual(q.requests,[{target:'parthia',territories:scope}]);
 const ids=scope.slice(0,2);
 const letter=request(s,q,ids,4);
 assert.ok(letter.ok);
 ids.push('aria');
 assert.equal(request(s,q,scope).reason,'pending');
 assert.equal(funds(s),before-2);
 assert.equal(unit(s).move??null,null);
 assert.equal(militaryAccessStatus(s,'senate','media').allowed,false);
 next(s);next(s);
 assert.ok(validPlayableCampaign(s));
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 next(s);next(s);
 assert.equal(s.world.agreementLetters[0].status,'accepted');
 assert.equal(funds(s),before-2-5-4);
 assert.equal(militaryAccessStatus(s,'senate','media').allowed,true);
 assert.equal(militaryAccessStatus(s,'senate','aria').allowed,false);
 assert.equal(startExpedition(s,'italy',q.nodes).ok,false);
 const updated=quote(s);
 assert.deepEqual(updated.requests[0].territories,scope.slice(2));
 assert.equal(request(s,updated,scope.slice(2)).reason,'existing');
 assert.ok(startExpedition(s,'italy',['syria','parthia','media']).ok);
});

test('a stale controller cannot be detected by an instant free passage probe or a sealed answer',()=>{
 const s=campaign(),hidden=structuredClone(s);
 hidden.regions.find(r=>r.id==='media').owner='armenia';
 const before=funds(hidden);
 assert.deepEqual(quote(hidden),quote(s));
 assert.deepEqual(request(hidden,quote(hidden),scope),request(s,quote(s),scope));
 for(const world of [s,hidden]){next(world);next(world)}
 assert.deepEqual(quote(hidden),quote(s));
 assert.deepEqual(passageTerms(hidden,quote(hidden),'parthia',scope),passageTerms(s,quote(s),'parthia',scope));
 assert.equal(funds(hidden),before-2);
 for(const world of [s,hidden]){next(world);next(world)}
 assert.equal(s.world.agreementLetters[0].status,'accepted');
 assert.equal(hidden.world.agreementLetters[0].status,'no_reply');
 assert.equal(hidden.agreements.some(t=>t.type==='military_access'&&t.parties.includes('parthia')),false);
 assert.equal(funds(hidden),before-2);
 assert.equal(quote(hidden).stops.find(t=>t.id==='media').owner,'parthia');
});

test('a route letter rejects changed reports, forged stops, duplicate names and unpayable terms without spending',()=>{
 const s=campaign(),q=quote(s),before=funds(s);
 for(const ids of [[],['parthia','parthia'],['egypt'],['syria'],['roma']])assert.equal(request(s,q,ids).reason,'scope');
 for(const fee of [-1,1.4,21,NaN])assert.equal(request(s,q,scope,fee).reason,'compensation');
 const fake=structuredClone(q);
 fake.requests[0].territories.push('egypt');
 assert.equal(request(s,fake,['egypt']).reason,'changed');
 s.controlKnowledge.senate.media.owner='armenia';
 assert.equal(request(s,q,scope).reason,'changed');
 assert.deepEqual(quote(s).requests.map(x=>x.target),['parthia','armenia']);
 assert.equal(funds(s),before);
 s.factions.senate.treasury=10;
 assert.equal(request(s,quote(s),['aria'],4).reason,'treasury');
 assert.equal(funds(s),10);
 assert.ok(!s.world.agreementLetters?.length);
});

test('the player cannot grant a courier passage through a stop already lost to another court',()=>{
 const s=campaign();s.player='parthia';
 const l=sendAgreementProposal(s,'senate','parthia','military_access',{access:{permittedParty:'senate',permittedTerritories:['media']}});
 assert.ok(l.ok);
 s.regions.find(r=>r.id==='media').owner='armenia';
 next(s);next(s);
 assert.equal(answerAgreementProposal(s,l.id,'accept_agreement').reason,'invalid');
 assert.ok(answerAgreementProposal(s,l.id,'refuse').ok);
 next(s);next(s);
 assert.equal(s.world.agreementLetters[0].status,'refused');
});

test('war council travelers pay for a real round trip and cannot be duplicated or sent off route',()=>{
 const s=campaign(),q=quote(s),before=funds(s),cost=routeScoutQuote(s,'aria');
 assert.ok(cost.ok);
 assert.equal(investigateRouteStop(s,q,'egypt',routeScoutQuote(s,'egypt')).reason,'changed');
 assert.equal(investigateRouteStop(s,q,'aria',{...cost,cost:1}).reason,'changed');
 assert.equal(funds(s),before);
 const scout=investigateRouteStop(s,q,'aria',cost);
 assert.ok(scout.ok);
 assert.equal(investigateRouteStop(s,q,'aria',cost).reason,'scouting');
 assert.equal(funds(s),before-cost.cost);
 assert.ok(validPlayableCampaign(s));
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(restored.controlScouts[0].remaining,cost.months);
 assert.deepEqual(restored.controlScouts[0].route,cost.route);
 assert.equal(restored.controlScouts[0].status,'pending');
 assert.equal(routeScoutQuote(restored,'aria').reason,'scouting');
 assert.equal(unit(restored).move??null,null);
});
