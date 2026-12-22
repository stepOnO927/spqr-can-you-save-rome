import test from 'node:test';
import assert from 'node:assert/strict';
import {army,aiTurn,newGrandGame,region,previewMarch,moveArmy,upgradeSave,tick} from '../engine.js';
import {constructionCheck,development,startConstruction} from '../development.js';
import {grandRouteCoordinates} from '../grand-map-data.js';
import {edgeMonths} from '../grand-operations.js';

const links=[
 ['t006','t007','Po'],['t004','t002','Po'],['t002','t007','Mincio'],
 ['t007','t008','Adige'],['t008','t005','Po–Adige plain'],
 ['italiaN','t011','Upper Tiber'],['t012','t014','Upper Tiber'],
 ['t013','t012','Upper Tiber'],['t014','t011','Upper Tiber']
];
for(const [from,to,river] of links)test(from+' to '+to+' requires a crossing in either direction',()=>{
 const s=newGrandGame('senate'),army=s.armies.find(a=>a.id==='italy');
 for(const site of [from,to])region(s,site).owner='senate';
 for(const [origin,destination] of [[from,to],[to,from]]){
  army.region=origin;
  const preview=()=>previewMarch(s,army.id,destination);
  assert.deepEqual(preview().path.map(step=>step.id),[destination]);
  assert.equal(preview().path[0].riverName[0],river);
  assert.equal(preview().months,2);
  region(s,origin).buildings.push('bridge');
  assert.equal(preview().months,1);
  region(s,origin).buildings.pop();
 }
});

test('road building does not cancel a named crossing and march coordination keeps a one-month minimum',()=>{
 const edge={river:true,riverName:['Po','波河'],distance:65};
 const site={terrain:'plain',buildings:['road']};
 assert.equal(edgeMonths(edge,site),2);
 assert.equal(edgeMonths(edge,site,null,1),1);
 site.buildings.push('bridge');
 assert.equal(edgeMonths(edge,site,null,1),1);
});

test('paid bridge at Mediolanum shortens the Po crossing after reload',()=>{
 const s=newGrandGame('caesar'),id='t002',army=s.armies.find(a=>a.id==='xiii');
 army.region=id;
 development(s,'caesar').knownMaterial.push('bridge-engineering');
 const before=s.factions.caesar.treasury,quote=constructionCheck(s,'caesar',id,'bridge');
 assert.equal(startConstruction(s,'caesar',id,'bridge').ok,true);
 assert.equal(s.factions.caesar.treasury,before-quote.cost);
 assert.equal(previewMarch(s,army.id,'t004').months,2);
 for(let i=0;i<4;i++)tick(s);
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.ok(region(loaded,id).buildings.includes('bridge'));
 assert.equal(moveArmy(loaded,army.id,'t004').months,1);
 tick(loaded);
 assert.equal(loaded.armies.find(a=>a.id===army.id).region,'t004');
});

test('both routes to Ostia keep their left-bank bends in either direction',()=>{
 for(const id of ['roma','t017']){
  const path=grandRouteCoordinates('t016',id);
  assert.ok(path.length>2);
  assert.deepEqual(path.toReversed(),grandRouteCoordinates(id,'t016'));
 }
});

test('an unbridged crossing lets a counter-march intercept only the legion using that road',()=>{
 const s=newGrandGame('egypt');
 for(const id of ['italiaN','t010','t011','t012','t013'])region(s,id).owner='caesar';
 army(s,'xiii').region='t012';
 army(s,'viii').region='t011';
 army(s,'italy').region='t014';
 aiTurn(s,'caesar');
 tick(s);
 assert.equal(army(s,'italy').move.to,'t012');
 const restored=upgradeSave(structuredClone(s));
 tick(restored);
 const road=restored.battles.find(b=>b.meeting&&b.meetingFrom==='t012'&&b.region==='t014');
 assert.equal(road.attacker.men,7200);
 assert.equal(road.defender.men,5200);
 const arrival=restored.battles.find(b=>!b.meeting&&b.region==='t014'&&b.attacker.owner==='caesar');
 assert.equal(arrival.attacker.men,5400);
 // Pompey reaches the defended position this month. The levy has already
 // fought on the road, so only its survivors join the relief force.
 assert.deepEqual(Object.fromEntries(arrival.defender.formations.map(f=>[f.id,f.men])),{italy:5200-road.lossD,pompey:8800});
 assert.equal(arrival.defender.men,5200-road.lossD+8800);
 // With the levy staying in place both legions still arrive together.
 army(s,'italy').move=null;
 tick(s);
 const joint=s.battles.find(b=>!b.meeting&&b.region==='t014'&&b.attacker.owner==='caesar');
 assert.equal(joint.attacker.men,12600);
 assert.deepEqual(joint.attacker.formations.map(f=>f.id).sort(),['viii','xiii']);
});
