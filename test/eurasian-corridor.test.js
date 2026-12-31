import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave,army,region} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {canStaffCorridor} from '../distant-campaign.js';
import {militaryAccessStatus} from '../border-access.js?v=world-main-merge-1';
import {ROUTES} from '../data.js?v=world-main-merge-1';

test('corridor finance counts distinct reported transit courts, excludes the home and objective and grants no rights',()=>{
 const road={legs:['han','a','a','b',null,'senate'].map(reportedOwner=>({reportedOwner}))};
 assert.equal(canStaffCorridor(road,'han',99),false);
 assert.equal(canStaffCorridor(road,'han',100),true);
 const long={legs:[...road.legs,...road.legs.slice(1,4)]};
 assert.equal(canStaffCorridor(long,'han',59),false);
 assert.equal(canStaffCorridor(long,'han',60),true);
 road.legs[3].reportedOwner='a';
 assert.equal(canStaffCorridor(road,'han',1000),false);
});

test('a financed Senate column reaches the Han frontier via independent permissions and fights at Hexi',()=>{
 // Controlled war and additional starting treasury only. No orders, access,
 // allies, troops, supplies, reports or combat outcomes supplied to the AI.
 const seed=230;
 let s=configureStartingDifficulty(newGame('egypt',{eurasia:true,seed}),'expert',false,{localSeed:seed});
 s.wars=[['senate','han']];
 s.factions.senate.treasury+=450;
 let id,previous,engaged=false,arrived=false,stocked=false;
 const hosts=new Set(),trail=[];
 for(let m=1;m<=166;m++){
  const date=s.year*12+s.month;
  tick(s);
  assert.equal(s.year*12+s.month,date+1);
  if(m%12===0){
   const raw=JSON.parse(JSON.stringify(s));
   assert.ok(validPlayableCampaign(raw));
   s=upgradeSave(raw);
  }
  if(!id){
   const column=s.armies.find(a=>a.owner==='senate'&&a.expedition?.advance?.target==='hanHexi');
   if(!column)continue;
   id=column.id;
   assert.equal(column.expedition.advance.staffed,true);
   const invalid=structuredClone(s);
   army(invalid,id).expedition.advance.staffed='true';
   assert.equal(validPlayableCampaign(invalid),false);
  }
  const a=army(s,id);
  assert.ok(a?.men>0);
  if(a.region!==previous){
   if(previous)assert.ok(ROUTES.some(([x,y])=>x===previous&&y===a.region||x===a.region&&y===previous));
   trail.push(a.region);previous=a.region;
  }
  if(a.move?.elapsed===0){
   const to=a.move.to,host=region(s,to).owner;
   const permit=militaryAccessStatus(s,'senate',to,host);
   assert.ok(permit.allowed,to);
   if(!['senate','han'].includes(host))hosts.add(host);
  }
  if(a.campPurchaseMonth===s.year*12+s.month)stocked=true;
  if(a.region==='shanshanOasis'){
   assert.equal(region(s,'shanshanOasis').owner,'shanshan');
   arrived=true;
  }
  if(s.battles?.some(b=>b.region==='hanHexi'&&b.attacker.id===id)){
   engaged=true;break;
  }
 }
 assert.deepEqual({stocked,arrived,engaged},{stocked:true,arrived:true,engaged:true});
 assert.deepEqual(trail.slice(-7),['merv','bactra','puli','shache','yutian','qiemo','shanshanOasis']);
 assert.deepEqual([...hosts].sort(),['parthia','puli','qiemo','shache','shanshan','yuezhi','yutian']);
});

test('without a grant the Han column resumes after a neutral field battle, occupies Syria and consolidates without taking title',()=>{
 const seed=137;
 let s=configureStartingDifficulty(newGame('egypt',{eurasia:true,seed}),'expert',false,{localSeed:seed});
 s.wars=[['senate','han']];
 let clash=false,resumed=false,arrived=false,administered=false;
 const hosts=new Set();
 for(let m=1;m<=130;m++){
  tick(s);
  if(m%12===0){
   const raw=JSON.parse(JSON.stringify(s));
   assert.ok(validPlayableCampaign(raw));
   s=upgradeSave(raw);
  }
  const unit=army(s,'hanEasternReserve');
  assert.ok(unit?.men>0);
  if(unit.move?.elapsed===0){
   const to=unit.move.to,host=region(s,to).owner;
   assert.ok(militaryAccessStatus(s,'han',to,host).allowed,to);
   if(!['han','senate'].includes(host))hosts.add(host);
  }
  if(unit.region==='puli'&&!clash&&s.battles.some(b=>b.region==='puli'&&b.attacker.id===unit.id&&b.attackerWins)){
   assert.equal(region(s,'puli').owner,'puli');
   assert.equal(unit.expedition.advance?.target,'syria');
   clash=true;
  }
  if(clash&&unit.region==='bactra')resumed=true;
  if(unit.region==='syria'){
   const target=region(s,'syria');
   assert.equal(target.owner,'han');
   assert.equal(target.legalSovereign,'senate');
   if(!arrived){
    assert.equal(target.administrativeStatus,'occupied');
    assert.ok(!unit.move);
    arrived=true;
   }
   if(target.administrativeStatus==='administered'){administered=true;break}
  }
 }
 assert.deepEqual({clash,resumed,arrived,administered},{clash:true,resumed:true,arrived:true,administered:true});
 assert.deepEqual([...hosts].sort(),['parthia','puli','qiemo','shache','shanshan','yuezhi','yutian']);
});
