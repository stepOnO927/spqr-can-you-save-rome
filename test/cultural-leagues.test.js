import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js';
import {eligibleCulturalTraditions,proposeCulturalLeague,advanceCulturalLeagueOffers,advanceCulturalLeagues,leaveCulturalLeague,answerCulturalLeagueOffer,proposeCulturalLeaguesAI} from '../cultural-leagues.js';
import {knownOrganizations} from '../map-lab/organization-map.js';
import {validPlayableCampaign} from '../local-campaign-save.js';

function fixture(){
 const s=newGame('egypt');
 s.world.diplomaticKnowledge.egypt||={};
 for(const id of ['galatia','bosporus']){
  s.world.diplomaticKnowledge.egypt[`contact:${id}`]={id:`contact:${id}`,kind:'agreement',type:'trade',status:'active',parties:['egypt',id],year:s.year,month:s.month};
  s.relations[['egypt',id].sort().join(':')]=80;
 }
 return s;
}
test('cultural charter requires contact, shared community and round-trip consent',()=>{
 const s=fixture();
 assert.ok(eligibleCulturalTraditions(s,['egypt','galatia','bosporus']).includes('greek'));
 assert.equal(proposeCulturalLeague(s,'egypt',['galatia','bosporus'],'roman').reason,'tradition');
 const before=s.factions.egypt.treasury;
 const sent=proposeCulturalLeague(s,'egypt',['galatia','bosporus'],'greek');
 assert.equal(sent.ok,true);assert.equal(s.factions.egypt.treasury,before-2);
 assert.equal(s.world.culturalLeagues.length,0);
 const roll=()=>.5;
 for(let i=0;i<3;i++)advanceCulturalLeagueOffers(s,roll);
 assert.equal(s.world.culturalLeagues.length,0);
 advanceCulturalLeagueOffers(s,roll);
 const league=s.world.culturalLeagues[0];
 assert.equal(league.tradition,'greek');assert.equal(league.parties.length,3);
 assert.equal(league.reserve,9);assert.equal(league.charter.militaryObligations,'none');
 assert.equal(validPlayableCampaign(s),true);
 assert.equal(upgradeSave(structuredClone(s)).world.culturalLeagues[0].id,league.id);
 assert.equal(knownOrganizations(s,'egypt').find(c=>c.id===league.id)?.own,true);
 assert.equal(knownOrganizations(s,'caesar').some(c=>c.id===league.id),false);
 s.month=3;const stability=s.factions.egypt.stability,treasury=s.factions.egypt.treasury;
 advanceCulturalLeagues(s);
 assert.equal(s.factions.egypt.treasury,treasury-1);assert.equal(s.factions.egypt.stability,stability+1);
 assert.equal(league.exchanges.length,1);
 advanceCulturalLeagues(s);assert.equal(league.exchanges.length,1);
 assert.equal(leaveCulturalLeague(s,league.id,'galatia').ok,true);
 assert.equal(league.status,'dissolved');assert.equal(league.parties.length,2);
 assert.equal(validPlayableCampaign(s),true);
});

test('player may refuse an AI invitation; war prevents formation',()=>{
 const s=fixture();s.player='galatia';
 const sent=proposeCulturalLeague(s,'egypt',['galatia','bosporus'],'greek');assert.equal(sent.ok,true);
 advanceCulturalLeagueOffers(s,()=>.5);advanceCulturalLeagueOffers(s,()=>.5);
 assert.equal(sent.offer.phase,'awaiting_player');
 assert.equal(answerCulturalLeagueOffer(s,sent.offer.id,'refuse').ok,true);
 advanceCulturalLeagueOffers(s,()=>.5);advanceCulturalLeagueOffers(s,()=>.5);
 assert.equal(sent.offer.status,'refused');assert.equal(s.world.culturalLeagues.length,0);
 const second=proposeCulturalLeague(s,'egypt',['galatia','bosporus'],'greek');assert.equal(second.ok,true);
 advanceCulturalLeagueOffers(s,()=>.5,{autoplayPlayer:true});advanceCulturalLeagueOffers(s,()=>.5,{autoplayPlayer:true});
 s.wars.push(['egypt','galatia']);
 for(let i=0;i<2;i++)advanceCulturalLeagueOffers(s,()=>.5,{autoplayPlayer:true});
 assert.equal(second.offer.status,'lapsed');
 assert.equal(s.world.culturalLeagues.length,0);
});

test('AI courts may initiate a charter but cannot enroll a human silently',()=>{
 const s=fixture();s.player='galatia';s.month=7;s.difficulty='hard';
 proposeCulturalLeaguesAI(s,()=>.1);
 const offer=s.world.culturalLeagueOffers.find(o=>o.leader==='egypt');
 assert.ok(offer);assert.equal(offer.humanRecipient,'galatia');
 advanceCulturalLeagueOffers(s,()=>.5);advanceCulturalLeagueOffers(s,()=>.5);
 assert.equal(offer.phase,'awaiting_player');assert.equal(s.world.culturalLeagues.length,0);
 assert.equal(validPlayableCampaign(s),true);
});
