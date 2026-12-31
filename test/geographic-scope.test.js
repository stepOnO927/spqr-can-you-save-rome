import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame} from '../engine.js?v=world-main-merge-1';
import {focusState} from '../national-focus.js';
import {proposeAgreement} from '../agreements.js';
import {marchDestinations} from '../map-lab/march-destinations.js';
import {geographyAt,windows,inactiveTheaterHint} from '../map-lab/geographic-scope.js';
import {auditLandWindows} from '../scripts/territory-coverage.mjs';
import historical from '../historical-territories.js';
import {contextAreas} from '../context-areas.js';
import land from '../land.js';

test('inactive guides name the actual scenario choices without revealing military information',()=>{
 const classic=newGame('caesar').regions,han=newGame('han').regions,connected=newGame('caesar',{eurasia:true,seed:13}).regions;
 const missing=connected.filter(r=>!classic.some(a=>a.id===r.id));
 assert.equal(missing.length,10);
 for(const region of missing){
  const [en,zh]=inactiveTheaterHint(region.id);
  assert.ok(en.includes(region.name[0])&&zh.includes(region.name[1]));
  assert.match(en,/Southern Route/);
  assert.match(zh,/欧亚南道/);
  const enabled=han.some(a=>a.id===region.id);
  assert.equal(en.includes('playing as Han'),enabled);
  assert.equal(zh.includes('选择西汉'),enabled);
  const feature=contextAreas.features.find(f=>f.properties.id===region.id);
  const ring=feature.geometry.coordinates[0][0].slice(0,-1);
  const point=[0,1].map(i=>ring.reduce((sum,p)=>sum+p[i],0)/ring.length);
  assert.equal(geographyAt(classic,...point).inactive,region.id);
  assert.equal(geographyAt(han,...point).inactive,enabled?undefined:region.id);
  assert.equal(geographyAt(connected,...point).inactive,undefined);
 }
});

test('physical land denominator excludes holes and counts shared control, guides and inactive areas once',()=>{
 const box=(a,b)=>[[a,0],[b,0],[b,1],[a,1],[a,0]];
 const feature=(id,a,b,holes=[])=>({properties:{id,regions:[id],kind:'schematic'},geometry:{type:'Polygon',coordinates:[box(a,b),...holes]}});
 const mask={features:[feature('land',-1,8,[box(6,7)])]};
 const outlines={features:[feature('a',0,2),feature('b',1,3),feature('roman-extent',4,6)]};
 const guides={features:[feature('c',2,4),feature('d',3,5)]};
 const [report,sea]=auditLandWindows(['a','b','c'].map(id=>({id})),outlines,guides,mask,[
  {id:'strip',bounds:[0,0,7,1]}, {id:'hole',bounds:[6,0,7,1]}
 ],.03);
 assert.equal(report.percentOfWindowLandInPlayableOutlines,50);
 assert.equal(report.percentOfWindowLandSelectable,50);
 assert.equal(sea.percentOfWindowLandInPlayableOutlines,null);
 for(const k of ['guide','inactive','reference'])assert.ok(Math.abs(report.km2[k]-report.km2.land/6)<1);
 assert.equal(report.km2.unmodeled,0);
 assert.equal(report.gapSample,null);
});

test('four diagnostic windows use actual land independently of the scenario and never count guides as titles',()=>{
 const west=newGame().regions,east=newGame('han').regions;
 const measure=(regions,step)=>auditLandWindows(regions,historical,contextAreas,land,windows,step);
 const a=measure(west,.02),b=measure(east,.02),c=measure(east,.01);
 assert.equal(b.length,4);
 for(const [i,row] of b.entries()){
  const {land,playable,reference,guide,inactive,unmodeled}=row.km2;
  assert.ok(land>0&&unmodeled>0);
  assert.ok(Math.abs(land-(playable+reference+guide+inactive+unmodeled))<=3);
  assert.equal(a[i].km2.land,land);
  assert.equal(a[i].km2.playable,playable);
  assert.ok(Math.abs(c[i].percentOfWindowLandInPlayableOutlines-row.percentOfWindowLandInPlayableOutlines)<.15);
  const point=geographyAt(east,...row.gapSample);
  assert.equal(point.area.id,row.id);
  assert.equal(point.onLand,true);
  assert.equal(point.inactive,undefined);
 }
 assert.ok(a[3].km2.inactive>0&&b[3].km2.guide>0&&b[3].km2.inactive===0);
 assert.equal(a[3].operationalDistrictKm2,0);
 assert.ok(b[3].operationalDistrictKm2>0&&b[3].percentOfWindowLandSelectable>b[3].percentOfWindowLandInPlayableOutlines);
 assert.equal(geographyAt(west,108.95,34.27).inactive,'hanGuanzhong');
 assert.equal(geographyAt(east,108.95,34.27).inactive,undefined);
 assert.equal(geographyAt(east,18,35).onLand,false);
 const gap=geographyAt(west,74,40);
 assert.deepEqual(geographyAt(west,434,40),gap);
 assert.ok(gap.nearby.every(place=>west.some(r=>r.id===place.id)));
});

test('adjacent order labels reflect actual sea discounts, snow, scoped passage and expiry without spending',()=>{
 const s=newGame('caesar'),a=s.armies.find(a=>a.id==='xiii');
 const find=(id,lang='en')=>marchDestinations(s,a,lang).find(x=>x.id===id);
 a.region='italiaS';s.factions.caesar.treasury=6;
 assert.equal(find('sicilia').kind,'transport');
 focusState(s,'caesar').modifiers.seaCost=-2;
 assert.match(find('sicilia').detail,/Sea transport · 6 treasury/);
 assert.equal(s.factions.caesar.treasury,6);
 a.region='parthia';s.month=1;s.wars.push(['caesar','armenia']);
 assert.equal(find('armenia').kind,'snow');
 assert.match(find('armenia','zh').marker,/积雪封山/);
 a.region='syria';s.wars=[];s.month=12;
 assert.equal(find('egypt').kind,'peace');
 s.relations['caesar:egypt']=75;
 const grant=proposeAgreement(s,'caesar','egypt','military_access',{access:{permittedParty:'caesar',permittedTerritories:['egypt']}});
 assert.ok(grant.ok);
 const permit=find('egypt');
 assert.equal(permit.kind,'permitted');
 grant.agreement.expiresAt=s.year*12+s.month+permit.plan.months;
 assert.match(find('egypt','zh').warning,/许可已到期/);
 assert.ok(!a.move);
});

test('fort labels follow dated reports, not secret changes or stale observations',()=>{
 const s=newGame('caesar'),a=s.armies.find(a=>a.id==='xiii');
 const read=()=>marchDestinations(s,a,'en').find(row=>row.id==='italiaN');
 s.fortKnowledge={caesar:{italiaN:{band:[1,2],year:s.year,month:s.month}}};
 const row=read();
 assert.match(row.marker,/Reported fort 1–2/);
 Object.assign(s.regions.find(r=>r.id==='italiaN'),{owner:'parthia',fort:5});
 assert.deepEqual(read(),row);
 s.fortKnowledge.caesar.italiaN.year-=3;
 assert.doesNotMatch(read().marker,/fort/);
 assert.deepEqual(marchDestinations(s,s.armies.find(a=>a.owner==='senate'),'en'),[]);
});

test('Han frontier does not describe missing frontier funds as a missing ship',()=>{
 const s=newGame('han'),a=s.armies.find(a=>a.id==='hanHexiGarrison');
 const find=()=>marchDestinations(s,a,'zh').find(x=>x.id==='shanshanOasis');
 assert.equal(find().kind,'peace');
 s.wars.push(['han','shanshan']);s.factions.han.food=7;
 assert.match(find().detail,/缺粮.*粮 8.*国库 6/);
 s.factions.han.food=8;s.factions.han.treasury=5;
 assert.match(find().detail,/国库不足.*边疆/);
 assert.doesNotMatch(find().detail,/海运/);
 s.factions.han.treasury=6;
 assert.equal(find().plan.ok,true);
 assert.equal(find().cost,'边疆 · 粮 8 + 国库 6');
});
