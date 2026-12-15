import test from 'node:test';import assert from 'node:assert/strict';
import {newGame,upgradeSave,tick,canFormAlliance,diplomacy,sendInquiry,answerPeaceOffer} from '../engine.js?v=world-main-merge-1';
import {sendAgreementProposal,answerAgreementProposal,advanceAgreementProposals} from '../agreement-negotiations.js?v=world-main-merge-1';
import {syncAgreementLetters,receivedMail} from '../epistulae.js?v=world-main-merge-1';
import {proposeAgreement} from '../agreements.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {startLocalCampaign,localCampaignCity} from '../local-campaign.js?v=world-main-merge-1';
import {knownAlliance} from '../treaty-observation.js';
const step=s=>{s.month++;if(s.month>12){s.month=1;s.year++}advanceAgreementProposals(s,{checkAlliance:canFormAlliance,concludeAlliance:(state,a,b)=>diplomacy(state,a,b,'alliance',{priorConsent:true})});syncAgreementLetters(s)};
function cityFixture(){const s=configureStartingDifficulty(newGame('caesar'),'hard',false,{localSeed:273});startLocalCampaign(s,'generated:narbo');s.seed=1;s.factions[s.player].treasury=100;localCampaignCity(s).treasury=100;s.relations[[s.player,'caesar'].sort().join(':')]=60;return s}
function fixture(seed,relation=60){const s=newGame('caesar');s.seed=seed;s.relations['caesar:egypt']=relation;s.factions.caesar.treasury=100;return s}
function outcomes(relation=60){const values=new Map();for(let seed=1;seed<500&&values.size<3;seed++){const s=fixture((seed*1000003)>>>0,relation),start=sendAgreementProposal(s,'caesar','egypt','trade');assert.ok(start.ok);for(let i=0;i<4;i++)step(s);const x=s.world.agreementLetters[0];if(!values.has(x.status))values.set(x.status,{s,seed:(seed*1000003)>>>0})}return values}

test('proposals cost only the courier at dispatch, travel twice and survive save/load',()=>{
 const accepted=outcomes().get('accepted');assert.ok(accepted);let s=fixture(accepted.seed),cash=s.factions.caesar.treasury;const r=sendAgreementProposal(s,'caesar','egypt','trade');assert.deepEqual({ok:r.ok,cost:r.cost,months:r.months},{ok:true,cost:2,months:4});assert.equal(s.factions.caesar.treasury,cash-2);assert.equal(s.agreements.length,0);assert.equal(sendAgreementProposal(s,'caesar','egypt','trade').reason,'pending');assert.equal(sendAgreementProposal(s,'caesar','egypt','intelligence').reason,'pending');step(s);assert.equal(s.world.agreementLetters[0].status,'pending');step(s);assert.equal(s.world.agreementLetters[0].status,'pending');assert.equal(s.agreements.length,0);assert.equal(receivedMail(s).filter(x=>x.context?.kind==='agreement_result').length,0);s=upgradeSave(structuredClone(s));step(s);assert.equal(s.agreements.length,0);step(s);assert.equal(s.world.agreementLetters[0].status,'accepted');assert.equal(s.factions.caesar.treasury,cash-2-6);assert.ok(s.agreements.some(x=>x.type==='trade'&&x.status==='active'));assert.equal(receivedMail(s).filter(x=>x.context?.kind==='agreement_result').length,1);syncAgreementLetters(s);assert.equal(receivedMail(s).filter(x=>x.context?.kind==='agreement_result').length,1);
});
test('lost and refused proposals never create treaties or charge treaty fees',()=>{
 const values=outcomes();for(const status of ['refused','no_reply']){const result=values.get(status);assert.ok(result,`expected ${status}`);assert.equal(result.s.factions.caesar.treasury,98);assert.equal(result.s.agreements.length,0);assert.equal(receivedMail(result.s).filter(x=>x.context?.kind==='agreement_result').length,status==='refused'?1:0)}
 const declined=outcomes(-50).get('refused');assert.ok(declined);assert.equal(declined.s.factions.caesar.treasury,98);
});
test('a changed situation can prevent a proposal from being concluded without leaking private causes',()=>{
 const accepted=outcomes().get('accepted');const s=fixture(accepted.seed);sendAgreementProposal(s,'caesar','egypt','trade');step(s);step(s);step(s);s.factions.caesar.treasury=0;step(s);assert.equal(s.world.agreementLetters[0].status,'lapsed');assert.equal(s.agreements.length,0);assert.equal(receivedMail(s).filter(x=>x.context?.kind==='agreement_result').length,0);
});
test('a returned subject consent lapses when a new dependency would form a cycle or second suzerain',()=>{
 for(const [newSuzerain,newSubject] of [['egypt','caesar'],['parthia','egypt']]){
  const s=fixture(1000003);s.factions[newSuzerain].treasury=100;
  assert.equal(sendAgreementProposal(s,'caesar','egypt','protectorate').ok,true);
  step(s);step(s);
  const letter=s.world.agreementLetters[0];letter.sealed.outcome='accepted';
  assert.equal(proposeAgreement(s,newSuzerain,newSubject,'client_kingdom',{priorConsent:true}).ok,true);
  const cash=s.factions.caesar.treasury;
  step(s);step(s);
  assert.equal(letter.status,'lapsed');
  assert.equal(s.factions.caesar.treasury,cash);
  assert.equal(s.agreements.filter(t=>t.status==='active'&&t.parties[0]==='caesar'&&t.parties[1]==='egypt').length,0);
 }
});
test('old saves without proposal queues remain playable and the real monthly tick advances letters',()=>{
 let s=fixture(42);delete s.world.agreementLetters;s=upgradeSave(structuredClone(s));assert.ok(sendAgreementProposal(s,'caesar','egypt','trade').ok);const before=s.world.agreementLetters[0].remaining;tick(s);assert.equal(s.world.agreementLetters[0].remaining,before-1);
});

test('every agreement type can be concluded by a delivered proposal with its original terms',async()=>{
 const {AGREEMENT_TYPES,visibleAgreements}=await import('../agreements.js?v=world-main-merge-1');const seed=outcomes().get('accepted').seed;
 for(const [type,def] of Object.entries(AGREEMENT_TYPES)){const s=fixture(seed),cash=s.factions.caesar.treasury,subjectType=['protectorate','client_kingdom','puppet_government'].includes(type);if(type==='puppet_government')s.armies.find(a=>a.owner==='caesar').region='egypt';assert.ok(sendAgreementProposal(s,'caesar','egypt',type,{secret:!subjectType,...(type==='neutrality'?{enemy:'senate'}:{})}).ok,type);for(let i=0;i<4;i++)step(s);const letter=s.world.agreementLetters[0];assert.equal(letter.status,'accepted',type);const agreement=s.agreements.find(x=>x.id===letter.agreement);assert.equal(agreement.type,type);assert.equal(agreement.diplomaticCost,def.cost);assert.equal(agreement.duration,def.duration);assert.equal(s.factions.caesar.treasury,cash-2-def.cost);assert.equal(visibleAgreements(s,'parthia').some(x=>x.id===agreement.id),subjectType);assert.equal(receivedMail(s).find(x=>x.context?.kind==='agreement_result')?.confidentiality,subjectType?'ordinary':'secret')}
});

test('a sealed acceptance does not re-evaluate the recipient’s private opinion during its return journey',()=>{
 const seed=outcomes().get('accepted').seed,s=fixture(seed);sendAgreementProposal(s,'caesar','egypt','trade');step(s);step(s);assert.equal(s.world.agreementLetters[0].sealed.outcome,'accepted');s.relations['caesar:egypt']=-100;step(s);step(s);assert.equal(s.world.agreementLetters[0].status,'accepted');assert.ok(s.agreements.some(x=>x.type==='trade'&&x.status==='active'));
});

test('full alliances require a delivered response and preserve sealed consent',()=>{
 const seed=outcomes().get('accepted').seed,s=fixture(seed),cash=s.factions.caesar.treasury;
 assert.ok(sendAgreementProposal(s,'caesar','egypt','full_alliance').ok);
 step(s);step(s);assert.equal(s.world.agreementLetters[0].sealed.outcome,'accepted');
 assert.ok(!s.alliances.some(a=>a.includes('caesar')&&a.includes('egypt')));
 s.relations['caesar:egypt']=-100;step(s);step(s);
 assert.equal(s.world.agreementLetters[0].status,'accepted');
 assert.ok(s.alliances.some(a=>a.includes('caesar')&&a.includes('egypt')));
 assert.equal(s.factions.caesar.treasury,cash-2);
 assert.equal(receivedMail(s).filter(x=>x.context?.kind==='agreement_result').length,1);
});
test('a playable city can send a full alliance without acquiring its host theater',()=>{
 const s=cityFixture(),city=s.player,site=localCampaignCity(s),host=s.regions.find(r=>r.id===site.theater),owner=host.owner;
 assert.equal(s.regions.some(r=>r.owner===city),false);
 assert.equal(canFormAlliance(s,city,'caesar'),true);
 assert.equal(diplomacy(s,city,'caesar','improve'),true);
 assert.equal(s.factions[city].treasury,90);
 assert.equal(site.treasury,90);
 assert.equal(sendAgreementProposal(s,city,'caesar','full_alliance').ok,true);
 assert.equal(site.treasury,88);
 for(let i=0;i<4;i++)tick(s);
 assert.equal(s.world.agreementLetters[0].status,'accepted');
 assert.equal(knownAlliance(s,city,'caesar'),true);
 assert.equal(host.owner,owner);
 assert.equal(site.controller,city);
 assert.equal(site.treasury,s.factions[city].treasury);
 const restored=upgradeSave(structuredClone(s));
 assert.equal(knownAlliance(restored,city,'caesar'),true);
 assert.equal(restored.regions.find(r=>r.id===site.theater).owner,owner);
 assert.equal(diplomacy(restored,city,'caesar','break'),true);
 const notice=restored.mail.events.find(event=>event.type==='treaty_notice'&&event.spec.recipient==='caesar');
 assert.equal(notice.spec.source,site.theater);
 assert.equal(notice.spec.destinationKnown,true);
 assert.equal(knownAlliance(restored,city,'caesar'),false);
});
test('a playable city may accept a foreign full alliance only while its own council controls the site',()=>{
 const s=cityFixture(),city=s.player,site=localCampaignCity(s);
 assert.equal(sendAgreementProposal(s,'caesar',city,'full_alliance').ok,true);
 tick(s);tick(s);
 const letter=s.world.agreementLetters[0];
 assert.equal(letter.phase,'awaiting_player');
 assert.equal(receivedMail(s).some(mail=>mail.context?.kind==='agreement_offer'),true);
 assert.equal(answerAgreementProposal(s,letter.id,'accept_agreement').ok,true);
 tick(s);tick(s);
 assert.equal(letter.status,'accepted');
 tick(s);tick(s);
 assert.equal(knownAlliance(s,city,'caesar'),true);
 assert.equal(s.regions.some(r=>r.owner===city),false);
 const lapsed=cityFixture();
 assert.equal(sendAgreementProposal(lapsed,lapsed.player,'caesar','full_alliance').ok,true);
 lapsed.regions.flatMap(region=>region.localEntities||[]).find(entity=>entity.id===lapsed.player).controller='caesar';
 for(let i=0;i<4;i++)step(lapsed);
 assert.equal(lapsed.world.agreementLetters[0].status,'lapsed');
 assert.equal(knownAlliance(lapsed,lapsed.player,'caesar'),false);
});
test('a city can conclude peace by sending or accepting a dated offer without theater ownership',()=>{
 const outgoing=cityFixture(),city=outgoing.player,site=localCampaignCity(outgoing);
 outgoing.seed=1000003;outgoing.factions.egypt.stability=10;
 assert.equal(diplomacy(outgoing,city,'egypt','war'),true);
 const cash=outgoing.factions[city].treasury;
 assert.equal(sendInquiry(outgoing,city,'egypt','peace').ok,true);
 assert.equal(site.treasury,outgoing.factions[city].treasury);
 assert.ok(site.treasury<cash);
 for(let month=0;month<4;month++)tick(outgoing);
 assert.equal(outgoing.inquiries[0].peaceSettlement,'concluded');
 assert.equal(outgoing.wars.some(war=>war.includes(city)&&war.includes('egypt')),false);
 assert.equal(outgoing.regions.some(region=>region.owner===city),false);
 const incoming=cityFixture();incoming.seed=1000003;
 assert.equal(diplomacy(incoming,city,'egypt','war'),true);
 assert.equal(sendInquiry(incoming,'egypt',city,'peace').ok,true);
 tick(incoming);tick(incoming);
 assert.equal(incoming.inquiries[0].status,'awaiting_decision');
 assert.equal(answerPeaceOffer(incoming,'egypt','accept').ok,true);
 tick(incoming);tick(incoming);
 assert.equal(incoming.inquiries[0].peaceSettlement,'concluded');
 assert.equal(incoming.wars.some(war=>war.includes(city)&&war.includes('egypt')),false);
 assert.equal(incoming.regions.some(region=>region.owner===city),false);
});

test('a courier preserves limited military-access terms until a valid reply concludes them',()=>{
 const seed=outcomes().get('accepted').seed,s=fixture(seed);
 const access={permittedParty:'caesar',permittedTerritories:['egypt'],restrictions:[]};
 assert.equal(sendAgreementProposal(s,'caesar','egypt','military_access',{access:{permittedParty:'caesar',permittedTerritories:['syria']}}).reason,'invalid');
 assert.equal(sendAgreementProposal(s,'caesar','egypt','military_access',{access}).ok,true);
 access.permittedTerritories[0]='syria';
 assert.equal(s.world.agreementLetters[0].access.permittedTerritories[0],'egypt');
 for(let i=0;i<4;i++)step(s);
 assert.equal(s.world.agreementLetters[0].status,'accepted');
 const agreement=s.agreements.find(x=>x.type==='military_access');
 assert.deepEqual(agreement.terms.access,{permittedParty:'caesar',permittedTerritories:['egypt'],restrictions:[]});
});
