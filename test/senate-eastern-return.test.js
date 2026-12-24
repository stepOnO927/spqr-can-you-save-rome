import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,region,diplomacy,previewMarch,startExpedition,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {activeAgreement,proposeAgreement} from '../agreements.js?v=world-main-merge-1';
import {localContactQuote,offerLocalContact} from '../local-polities.js';
import {footholdQuote,startFoothold,stockFoothold,abandonFoothold,loadArmyAtFoothold,footholdRationLoadQuote} from '../foothold.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';
import {reportedControl,requestControlReport} from '../control-intelligence.js?v=world-main-merge-1';

// Only the player's strategy is scripted. No positions, diplomatic
// relations, rights, resources, discoveries or movement timers are edited.
const player='senate';
const path=['italiaN','roma','italiaS','epirus','achaia','anatolia','syria',
 'parthia','media','hecatompylos','aria','merv','bactra','puli','shache',
 'yutian','qiemo','shanshanOasis','hanHexi','hanGuanzhong'];
const route=[...path,'hanHexi','shanshanOasis'];
const army=s=>s.armies.find(a=>a.id==='italy');

function negotiate(s,hosts,elapsed){
 for(const host of hosts){
  if(activeAgreement(s,player,host,'military_access'))continue;
  const places=s.regions.filter(r=>reportedControl(s,player,r.id)?.owner===host);
  const access={permittedParty:player,permittedTerritories:places.map(r=>r.id)};
  if(!proposeAgreement(s,player,host,'military_access',{access}).ok&&elapsed%3===0)
   diplomacy(s,player,host,'improve');
 }
}

function provision(s,unit,site,record){
 const id=site.id,base=site.foothold;
 if(record.left||record.tries>=12)return false;
 if(!base){
  record.tries++;
  if(footholdQuote(s,id,player).ok)return startFoothold(s,id,player).ok;
  if(localContactQuote(s,id,player,'access').ok)return offerLocalContact(s,id,player,'access').ok;
  return record.tries<=4;
 }
 if(base.owner!==player)return false;
 if(!base.level||base.shipments?.length)return true;
 if(!record.sent){
  const {food,treasury}=s.factions[player];
  const cargo=stockFoothold(s,id,player,6);
  assert.equal(food-s.factions[player].food,cargo.ok?6:0);
  assert.equal(treasury-s.factions[player].treasury,cargo.ok?cargo.shipment.transportCost:0);
  record.sent=cargo.ok;
  return cargo.ok;
 }
 const q=footholdRationLoadQuote(s,id,unit.id,player);
 if(q.ok){
  const before=unit.provisions,stored=base.stockFood;
  assert.ok(loadArmyAtFoothold(s,id,unit.id,q.max,player).ok);
  assert.equal(unit.provisions-before,stored-base.stockFood);
  record.loaded=q.max;
 }
 record.left=abandonFoothold(s,id,player).ok;
 return false;
}

test('a Senate army crosses from Italy to Guanzhong and updates its return route after a distant occupation',()=>{
 let s=configureStartingDifficulty(newGame(player,{eurasia:true,seed:230}),'expert',false,{localSeed:230});
 const hosts=new Set(['parthia','yuezhi','puli','shache','yutian','qiemo','shanshan','han']);
 const camps=new Map(),visited=[army(s).region];
 let atEast,scouted=false;
 for(let elapsed=0;elapsed<220&&visited.length<route.length;elapsed++){
  const unit=army(s),next=route[visited.length],here=region(s,unit.region);
  const reported=reportedControl(s,player,next)?.owner;
  if(reported&&reported!==player)hosts.add(reported);
  if(visited.length>=6)negotiate(s,hosts,elapsed);
  const site=here.localEntities?.find(e=>e.id==='generated:'+here.id);
  if(!unit.move){
   let hold=false;
   if(visited.length>7&&visited.length<path.length&&site){
    if(!camps.has(site.id))camps.set(site.id,{tries:0});
    hold=provision(s,unit,site,camps.get(site.id));
   }
   if(!hold){
    const forecast=previewMarch(s,unit.id,next);
    if(atEast&&forecast.reason==='peace'&&elapsed%3===0){
     const request=requestControlReport(s,next);
     if(next==='shanshanOasis'&&request.ok)scouted=true;
    }
    startExpedition(s,unit.id,[unit.region,next]);
   }
  }
  const date=s.year*12+s.month;
  tick(s);
  assert.equal(s.year*12+s.month,date+1);
  if((elapsed+1)%6===0){
   assert.ok(validPlayableCampaign(s),'save at month '+(elapsed+1));
   s=upgradeSave(JSON.parse(JSON.stringify(s)));
   assert.deepEqual(inspectState(s),[]);
  }
  const now=army(s);
  if(now.region!==visited.at(-1)){
   assert.equal(now.region,next);
   visited.push(next);
   if(visited.length===path.length)atEast=elapsed+1;
  }
  for(const id of path.slice(7)){
   assert.notEqual(region(s,id).owner,player);
   assert.notEqual(region(s,id).legalSovereign,player);
  }
 }
 assert.deepEqual(visited,route);
 assert.ok(atEast>36);
 assert.equal(camps.get('generated:media').loaded,6);
 assert.equal(camps.get('generated:aria').loaded,5);
 assert.ok([...camps.values()].filter(c=>c.left).length>=2);
 assert.ok(scouted);
 // The army can learn who holds the oasis through another channel before
 // the returning scout catches up. Check both the arrival and the report.
 assert.equal(reportedControl(s,player,'shanshanOasis').owner,'han');
 assert.equal(region(s,'shanshanOasis').owner,'han');
 assert.equal(region(s,'shanshanOasis').legalSovereign,'shanshan');
 assert.ok(army(s).men>0&&army(s).men<5200);
 assert.ok(validPlayableCampaign(s));
 const returned=()=>s.controlScouts.some(c=>c.region==='shanshanOasis'&&c.status==='complete'&&c.phase==='returned');
 for(let i=0;i<24&&!returned();i++)tick(s);
 assert.ok(returned());
 assert.ok(validPlayableCampaign(s));
 assert.deepEqual(inspectState(upgradeSave(JSON.parse(JSON.stringify(s)))),[]);
});
