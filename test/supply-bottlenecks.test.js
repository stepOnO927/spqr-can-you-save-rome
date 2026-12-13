import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,army,region} from '../engine.js';
import {armySupply,encircled,flankFactor,supplyBottlenecks} from '../grand-operations.js';

function narrowFront(){
 const s=newGrandGame('caesar');
 for(const site of s.regions)if(site.owner==='caesar')site.owner='senate';
 for(const id of ['cisalpine','t005','t008'])region(s,id).owner='caesar';
 army(s,'xiii').region='t008';
 return s;
}

test('the sole supply port and its road corridor are both critical to a connected field army',()=>{
 const s=narrowFront(),unit=army(s,'xiii');
 assert.ok(armySupply(s,unit)>=.5);
 assert.deepEqual([...supplyBottlenecks(s,'caesar')].sort(),['cisalpine','t005']);
 region(s,'cisalpine').owner='senate';
 assert.equal(encircled(s,unit),true);
 assert.ok(armySupply(s,unit)<.5,'the source loss must reduce actual army supply');
 const route=narrowFront(),front=army(route,'xiii');
 region(route,'t005').owner='senate';
 assert.equal(encircled(route,front),true);
 assert.ok(armySupply(route,front)<.5,'the corridor loss must also reduce actual army supply');
});

test('a local granary removes false bottlenecks and an already stranded force creates none',()=>{
 const s=narrowFront();region(s,'t008').buildings.push('granary');
 assert.deepEqual([...supplyBottlenecks(s,'caesar')].sort(),['cisalpine','t005'],'an empty store cannot supply an isolated front');
 region(s,'t008').grainReserve=4;
 assert.deepEqual([...supplyBottlenecks(s,'caesar')],[],'an independent source at the army removes the port and corridor dependency');
 const depot=narrowFront();region(depot,'t008').buildings.push('supply-depot');
 assert.deepEqual([...supplyBottlenecks(depot,'caesar')].sort(),['cisalpine','t005']);
 region(depot,'t008').grainReserve=2;
 assert.deepEqual([...supplyBottlenecks(depot,'caesar')],[],'a stocked depot is also a finite inland source');
 const isolated=narrowFront();region(isolated,'t005').owner='senate';
 assert.deepEqual([...supplyBottlenecks(isolated,'caesar')],[],'an already cut-off army cannot create a new prospective bottleneck');
});

test('a sea neighbor cannot supply a siege, break encirclement or create a land flank',()=>{
 const s=newGrandGame('senate'),attacker=army(s,'spain'),support=army(s,'italy'),target=region(s,'t060');
 for(const id of ['t046','t048'])region(s,id).owner='senate';
 for(const id of ['hispaniaN','t052','narbo','t060'])region(s,id).owner='caesar';
 attacker.region='t048';attacker.coordinated=true;
 support.region='t046';support.men=3000;
 assert.equal(flankFactor(s,attacker,target),1,'Arelate lies across the water');
 region(s,'narbo').owner='senate';support.region='narbo';
 assert.equal(flankFactor(s,attacker,target),1.06,'a real second land approach still gives the bounded bonus');
 support.region='t046';region(s,'narbo').owner='caesar';region(s,'t048').owner='caesar';
 attacker.region='t060';attacker.siege={remaining:2};target.food=0;
 assert.equal(encircled(s,attacker),true);
 assert.equal(armySupply(s,attacker),.18);
});
