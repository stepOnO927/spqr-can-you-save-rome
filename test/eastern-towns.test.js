import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js';
import {observePersonalArrival} from '../control-intelligence.js?v=world-main-merge-1';
import {transferTerritory} from '../territory.js';
import {configureStartingDifficulty} from '../difficulty.js';
import {localEntity,localEntityRevenue,localSubmissionQuote,offerLocalSubmission,
  advanceLocalEntities,besiegeLocalEntity,startLocalAdministration} from '../local-polities.js';
import {sendTownGrain,townGrainQuote,relieveAIVillages} from '../local-villages.js';
import {startupDiagnostics} from '../inspector-diagnostics.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {footholdQuote,chooseAiFoothold} from '../foothold.js';

const open=(seed=48,difficulty='expert',actor='han')=>
  configureStartingDifficulty(newGame(actor,{eurasia:true,seed}),difficulty,false,{localSeed:seed});
const towns=s=>s.regions.flatMap(r=>r.localEntities||[]).filter(e=>e.type==='provincial_town');
const farmId='generated-independent-village:hanShu',seat='seat-chengdu';
const reload=s=>{
  const json=JSON.parse(JSON.stringify(s));
  assert.ok(validPlayableCampaign(json));
  return upgradeSave(json);
};

test('eastern town points inherit their host without creating courts, Roman visibility or a second tax',()=>{
  const s=open(), sites=towns(s);
  assert.deepEqual(sites.map(e=>e.id).sort(),['seat-bactra','seat-changan','seat-chengdu','seat-dunhuang','seat-luoyang','seat-merv']);
  for(const site of sites){
    assert.ok(site.historical&&!site.procedural&&!site.ruler&&!s.factions[site.id]);
    assert.equal(site.controller,s.regions.find(r=>r.id===site.theater).owner);
    assert.equal(site.legalSovereign,site.controller);
    assert.equal(s.localDiscovery[site.controller][site.id].level,5);
    assert.equal(s.localDiscovery.caesar[site.id],undefined);
    assert.equal(site.spatialAccuracy,'approximate_site_point');
    assert.match(site.source,/^https:\/\//);
  }
  assert.equal(towns(newGame('caesar')).length,1);
  assert.equal(towns(newGame('han')).length,5);
  assert.ok(footholdQuote(s,'seat-changan').ok);
  assert.notEqual(chooseAiFoothold(s,'han')?.type,'provincial_town');
  assert.deepEqual(startupDiagnostics(s).fatal,[]);
  const taxes=localEntityRevenue(s,'han');
  for(const r of s.regions)if(r.localEntities)r.localEntities=r.localEntities.filter(e=>e.type!=='provincial_town');
  assert.equal(localEntityRevenue(s,'han'),taxes);
  assert.equal(towns(reload(s)).length,0);
});

test('eastern town stores and defenders vary with seed and difficulty, not with reload',()=>{
  const profile=s=>towns(s).map(e=>[e.population,e.militia,e.treasury,e.food]);
  const s=open(), high=profile(s);
  assert.deepEqual(profile(reload(s)),high);
  assert.deepEqual(profile(open()),high);
  assert.notDeepEqual(profile(open(49)),high);
  let last;
  for(const d of ['travel','beginner','standard','hard','expert']){
    const now=profile(open(48,d));
    for(const [i,row] of now.entries()){
      assert.ok(row[1]<row[0]*.08);
      if(last)assert.ok(row.every((v,k)=>v>last[i][k]));
    }
    last=now;
  }
});

test('eastern town discovery preserves one lead per arrival and avoids extra character rolls',()=>{
  const s=open();
  assert.equal(observePersonalArrival(s,'caesar','hanShu'),farmId);
  assert.equal(s.localDiscovery.caesar[seat],undefined);
  const seed=s.world.intelSeed;
  assert.equal(observePersonalArrival(s,'caesar','hanShu'),seat);
  assert.equal(s.localDiscovery.caesar[seat].level,3);
  assert.equal(observePersonalArrival(s,'caesar','hanShu'),null);
  assert.equal(observePersonalArrival(s,'caesar','hanHexi',true),'seat-dunhuang');
  assert.equal(s.localDiscovery.caesar['seat-dunhuang'].level,4);
  assert.equal(s.world.intelSeed,seed);
});

test('eastern town grain reaches one village once per month and cannot bypass reserves, blockade or control',()=>{
  let s=open(), town=localEntity(s,seat), v=localEntity(s,farmId).village;
  assert.equal(townGrainQuote(s,seat,farmId).reason,'supplied');
  v.storedFood=0;v.localIssue='shortage';
  const {treasury,food}=s.factions.han,grain=town.food;
  assert.equal(sendTownGrain(s,'seat-changan',farmId).ok,false);
  assert.equal(sendTownGrain(s,seat,farmId,'caesar').ok,false);
  town.siege={};assert.equal(sendTownGrain(s,seat,farmId).reason,'control');town.siege=null;
  town.resistance=60;assert.equal(sendTownGrain(s,seat,farmId).reason,'control');town.resistance=0;
  assert.equal(town.food,grain);
  assert.deepEqual(sendTownGrain(s,seat,farmId),{ok:true,treasury:1,food:4});
  assert.deepEqual([town.food,v.storedFood,v.localIssue,s.factions.han.treasury,s.factions.han.food],[grain-4,4,null,treasury-1,food]);
  s=reload(s);
  assert.equal(sendTownGrain(s,seat,farmId).reason,'dispatched');
  s.month++;
  town=localEntity(s,seat);
  const reserve=Math.ceil(town.population/1000);
  town.food=reserve+1;
  assert.equal(sendTownGrain(s,seat,farmId).food,1);
  s.month++;
  assert.equal(sendTownGrain(s,seat,farmId).reason,'resources');
  assert.equal(town.food,reserve);
});

test('a Han AI court pays for local food relief without taking over a player granary',()=>{
  const s=open(),v=localEntity(s,farmId).village;
  v.storedFood=0;
  relieveAIVillages(s,'han');
  assert.equal(v.storedFood,0);
  s.player='senate';
  const treasury=s.factions.han.treasury;
  relieveAIVillages(s,'han');
  assert.equal(v.storedFood,4);
  assert.equal(s.factions.han.treasury,treasury-1);
});

test('eastern town submission, garrison administration and military capture keep separate legal title',()=>{
  for(const peaceful of [true,false]){
    const s=open(),town=localEntity(s,'seat-bactra'),unit=s.armies.find(a=>a.id==='hanHexiGarrison');
    unit.region=town.theater;
    assert.equal(localSubmissionQuote(s,town.id).reason,'not_at_war');
    s.wars.push(['han','yuezhi']);
    assert.equal(localSubmissionQuote(s,town.id).reason,'host_control');
    transferTerritory(s,town.theater,'han');
    assert.equal(town.controller,'yuezhi');
    town.seed=0;
    const q=peaceful?offerLocalSubmission(s,town.id):besiegeLocalEntity(s,town.id,unit.id);
    assert.ok(q.ok);
    const before=unit.men;
    for(let i=0;i<q.months;i++)advanceLocalEntities(s);
    assert.equal(town.controller,'han');
    if(!peaceful)assert.ok(unit.men<before);
    assert.equal(town.administrativeStatus,'occupied');
    assert.ok(startLocalAdministration(s,town.id).ok);
    advanceLocalEntities(s);advanceLocalEntities(s);
    assert.equal(town.administrativeStatus,'administered');
    assert.equal(town.legalSovereign,'yuezhi');
  }
});
