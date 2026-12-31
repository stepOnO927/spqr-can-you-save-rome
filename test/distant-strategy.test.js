import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,army,region,tick,upgradeSave,startExpedition,previewMarch} from '../engine.js?v=world-main-merge-1';
import {campaignCampLimit,fieldStaffBudget} from '../distant-campaign.js';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js?v=world-main-merge-1';
import {militaryAccessStatus} from '../border-access.js?v=world-main-merge-1';

test('field planning prices a covered corridor without reading a sealed reply',()=>{
 const next={to:'bactra',reportedOwner:'yuezhi',status:'requires_permission'};
 const road={legs:[next,{reportedOwner:'puli'},{reportedOwner:'shache'},{reportedOwner:'yutian'},{reportedOwner:'han'}]};
 const offer={status:'pending',type:'military_access',actor:'senate',target:'yuezhi',
  access:{permittedTerritories:['bactra']},get response(){throw Error('sealed')}};
 const quote=(prior=['senate','armenia'],letters=[offer],relation=()=>25)=>
  fieldStaffBudget(road,'senate','parthia',prior,letters,relation,20);
 assert.equal(quote(),100);
 assert.equal(quote(['senate','parthia']),180);
 assert.equal(quote(undefined,[]),180);
 offer.actor='han';
 assert.equal(quote(),180);
 offer.actor='senate';
 assert.equal(quote(undefined,undefined,()=>15),Infinity);
 offer.access.permittedTerritories=['puli'];
 assert.equal(quote(),180);
 next.status='treaty';
 assert.equal(quote(undefined,[]),100);
 const priorRefusal={actor:'senate',type:'military_access',status:'refused',target:'parthia',sent:{year:-47,month:6}};
 assert.equal(quote(['senate'],[priorRefusal]),220);
 road.legs.splice(2,2);
 assert.equal(quote(['senate'],[]),100);
 road.legs.splice(1,1);
 assert.equal(quote(),Infinity);
});

test('extra camp time requires both supplies and readiness and has a hard limit',()=>{
 const unit={men:3000,morale:60,fieldRations:12000,expedition:{advance:{}}};
 assert.equal(campaignCampLimit(unit),24);
 unit.expedition.advance.staffed=true;
 assert.equal(campaignCampLimit(unit),42);
 unit.morale--;
 assert.equal(campaignCampLimit(unit),32);
 unit.morale++;unit.fieldRations--;
 assert.equal(campaignCampLimit(unit),32);
});

test('first-leg forced pace uses the ordinary quote and cannot authorize a crossing',()=>{
 let s=newGame('senate',{eurasia:true,seed:1});
 const a=army(s,'pompey');
 a.region='syria';
 const move=(to,firstPace)=>startExpedition(s,a.id,[a.region,to],a.owner,{firstPace});
 assert.equal(move('parthia','forced').ok,false);
 assert.equal(move('anatolia','invalid').ok,false);
 assert.ok(!a.move);
 const q=previewMarch(s,a.id,'anatolia',{pace:'forced'});
 assert.ok(q.ok);
 assert.ok(move('anatolia','forced').ok);
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 const march=army(s,a.id).move;
 assert.equal(march.pace,'forced');
 assert.equal(march.totalMonths,q.months);
 assert.equal(march.provisionCost,q.provisionCost);
});

test('unassisted field financing sustains the original order beyond the second frontier across annual saves',()=>{
 const seed=3;
 let s=configureStartingDifficulty(newGame('egypt',{eurasia:true,seed}),'expert',false,{localSeed:seed});
 s.wars=[['senate','han']];
 let id,funded=false,crossed=false;
 for(let month=1;month<=132;month++){
  tick(s);
  if(month%12===0){
   const raw=JSON.parse(JSON.stringify(s));
   assert.ok(validPlayableCampaign(raw));
   s=upgradeSave(raw);
  }
  if(month===3){
   const a=s.armies.find(b=>b.owner==='senate'&&b.expedition?.advance);
   id=a.id;
   assert.ok(!a.expedition.advance.staffed);
  }
  if(!id)continue;
  const a=army(s,id);
  assert.equal(a.expedition.advance?.target,'hanHexi');
  if(a.expedition.advance.staffed)funded=true;
  if(a.move?.elapsed===0){
   assert.ok(!a.move.unauthorized);
   assert.ok(militaryAccessStatus(s,a.owner,a.move.to,region(s,a.move.to).owner).allowed);
  }
  if(a.region==='puli'){
   assert.ok(a.expedition.advance.visited.includes('bactra'));
   crossed=true;break;
  }
 }
 assert.ok(funded&&crossed);
});

test('a column actually enters its declared objective with no extra cash, access or provisions',()=>{
 const seed=1;
 let s=configureStartingDifficulty(newGame('egypt',{eurasia:true,seed}),'expert',false,{localSeed:seed});
 s.wars=[['senate','puli']];
 let id,started,attacked=false,arrived=false;
 for(let m=1;m<=120;m++){
  tick(s);
  if(m%12===0){
   const raw=JSON.parse(JSON.stringify(s));
   assert.ok(validPlayableCampaign(raw));
   s=upgradeSave(raw);
  }
  if(!id){
   const column=s.armies.find(b=>b.owner==='senate'&&b.expedition?.advance);
   if(!column)continue;
   id=column.id;
   started=column.expedition.advance.started;
   assert.equal(column.expedition.advance.target,'puli');
  }
  const a=army(s,id);
  assert.ok(a?.owner==='senate'&&a.men>0);
  if(a.region==='puli'){arrived=true;break}
  if(a.move?.to==='puli'){
   assert.equal(a.expedition.destination,'puli');
   assert.equal(a.region,'bactra');
   assert.ok(!a.move.unauthorized);
   attacked=true;
  }else{
   assert.equal(a.expedition.advance?.started,started);
   assert.equal(a.expedition.advance.target,'puli');
  }
 }
 assert.ok(attacked&&arrived);
});
