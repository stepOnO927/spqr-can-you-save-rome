import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,recruit,upgradeSave,issueMilitaryOrder} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {contestLeadership} from '../character-system.js?v=world-main-merge-1';
import {startDynasticWar} from '../civil-war.js?v=world-main-merge-1';
import {playableLocalCities,startLocalCampaign,localRecruit} from '../local-campaign.js';
import {MARCH_CONFIG} from '../march-geography.js';

const loads=s=>s.armies.map(a=>[a.id,a.provisions]);
function restore(s){
 const r=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(loads(r),loads(s));
 return r;
}

test('a levy packs the six food spent at recruitment, including before its first order and save',()=>{
 const s=newGame('caesar'),f=s.factions.caesar,before=f.food;
 assert.equal(recruit(s,'cisalpine'),true);
 const unit=s.armies.at(-1);
 assert.equal(unit.provisions,6);
 assert.equal(f.food+unit.provisions,before);
 const r=restore(s);
 for(const world of [s,r]){
  assert.ok(issueMilitaryOrder(world,unit.id,'move','narbo').ok);
  assert.equal(world.armies.at(-1).provisions,6);
 }
 const legacy=JSON.parse(JSON.stringify(r));
 const levy=legacy.armies.at(-1);
 delete levy.provisions;
 assert.equal(upgradeSave(legacy).armies.at(-1).provisions,Math.ceil(levy.men/1000*MARCH_CONFIG.provisionCapacityPerThousand));
});

test('a rival court keeps its transferred food in the treasury and cannot create extra march stores on load',()=>{
 const s=configureStartingDifficulty(newGame('senate'),'expert',false,{localSeed:271});
 const food=s.factions.egypt.food;
 assert.ok(contestLeadership(s,'egypt','cleopatra'));
 assert.ok(startDynasticWar(s,'egypt','cleopatra'));
 const army=s.armies.find(a=>a.owner==='egypt_claimant');
 assert.equal(army.provisions,0);
 assert.equal(s.factions.egypt.food+s.factions.egypt_claimant.food,food);
 restore(restore(s));
});

test('travel and local campaign starting provisions exist before any save or field action',()=>{
 const travel=configureStartingDifficulty(newGame('caesar'),'travel',false,{localSeed:13});
 assert.ok(travel.armies.every(a=>Number.isInteger(a.provisions)));
 restore(travel);
 const s=configureStartingDifficulty(newGame('caesar'),'expert',false,{localSeed:13});
 const c=playableLocalCities(s)[0];
 startLocalCampaign(s,c.id);
 const army=s.armies.find(a=>a.owner===c.id);
 assert.equal(army.provisions,Math.ceil(army.men/1000*MARCH_CONFIG.provisionCapacityPerThousand));
 restore(s);
 army.region=army.region==='narbo'?'gaul':'narbo';
 assert.ok(localRecruit(s));
 assert.equal(s.armies.at(-1).provisions,1);
 restore(s);
});
