import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {createFictionalPerson,requestClaimantAsylum,advanceDynasties} from '../dynasties.js?v=world-main-merge-1';
import {localDiscoveryLevel} from '../local-discovery.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';

function setup(location='egyptUpper'){
 const s=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:1});
 s.wars=[];
 const claimant=createFictionalPerson(s,{name:['Claimant','竞争者'],faction:'egypt',birthYear:-75,location});
 s.world.claimants.egypt=[claimant];
 s.knowledge.caesar.egypt.reports.push({kind:'claimants',leaders:[claimant],year:s.year,month:s.month});
 const request=requestClaimantAsylum(s,claimant,'egypt').request;
 assert.ok(request);
 return {s,claimant,request};
}
function advance(s,months,seed=0){for(let i=0;i<months;i++){s.month++;s.world.dynasties.seed=seed;advanceDynasties(s)}}
const refugeeLeads=s=>Object.entries(s.localDiscovery.caesar).filter(([,row])=>row.source==='political_refugee');

test('only a claimant who reaches refuge brings one anonymous home-theater lead',()=>{
 let {s,request}=setup();const origin=s.regions.find(r=>r.id==='egyptUpper');
 const before=Object.fromEntries(origin.localEntities.map(site=>[site.id,localDiscoveryLevel(s,'caesar',site.id)]));
 advance(s,2);assert.equal(request.status,'pending');assert.deepEqual(refugeeLeads(s),[]);
 s=upgradeSave(structuredClone(s));assert.equal(validPlayableCampaign(s),true);
 advance(s,1);request=s.world.dynasties.asylumRequests[0];
 assert.equal(request.status,'accepted');
 const found=refugeeLeads(s);assert.equal(found.length,1);
 assert.ok(origin.localEntities.some(site=>site.id===found[0][0]));
 assert.ok(found[0][1].level<=2);
 assert.equal(localDiscoveryLevel(s,'caesar',found[0][0])>before[found[0][0]],true);
 assert.notEqual(s.localDiscovery.senate?.[found[0][0]]?.source,'political_refugee');
 assert.match(s.log[0].en,/one limited local lead/);
 assert.equal(validPlayableCampaign(upgradeSave(structuredClone(s))),true);
});

test('a refusal or lost reply yields no local discovery',()=>{
 const refused=setup();advance(refused.s,3,1456);
 assert.equal(refused.request.status,'declined');assert.deepEqual(refugeeLeads(refused.s),[]);
 const lost=setup();lost.request.courierSeed=5;advance(lost.s,3);
 assert.equal(lost.request.status,'no_reply');assert.deepEqual(refugeeLeads(lost.s),[]);
});

test('a claimant outside their own court cannot report its interior',()=>{
 const {s,request}=setup('cisalpine');advance(s,3);
 assert.equal(request.status,'accepted');assert.deepEqual(refugeeLeads(s),[]);
});
