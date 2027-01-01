import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,region,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {localEntity,advanceGrainCompacts,localSubmissionQuote} from '../local-polities.js';
import {advanceVillages,relieveAIVillages,farmYield,chooseAIVillageProject} from '../local-villages.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {footholdQuote} from '../foothold.js';
import {transferTerritory} from '../territory.js';

const open=(seed=1,player='senate')=>configureStartingDifficulty(
  newGame(player,{eurasia:true,seed}),'expert',false,{localSeed:seed});
const merv=s=>localEntity(s,'seat-merv');
const bactra=s=>localEntity(s,'seat-bactra');
const reserve=t=>Math.max(4,Math.ceil(t.population/1000));
const copy=s=>JSON.parse(JSON.stringify(s));
function reload(s){
  const raw=copy(s);
  assert.ok(validPlayableCampaign(raw));
  return upgradeSave(raw);
}

test('a normal ten-year Eurasia opening produces paid grain carts and a council vote across annual saves',()=>{
  let s=open(),carts=0,delegations=0,returns=0;
  for(let i=1;i<=120;i++){
    const prior=merv(s).controller;
    tick(s,{autoplayPlayer:true});
    for(const t of s.regions.flatMap(r=>r.localEntities||[]).filter(t=>t.type==='provincial_town')){
      const cart=t.grainCart;
      if(cart?.year!==s.year||cart.month!==s.month)continue;
      assert.ok(cart.food>=1&&cart.food<=4&&t.food>=reserve(t));
      assert.equal(localEntity(s,cart.villageId).theater,t.theater);
      carts++;
    }
    const town=merv(s);
    if(prior!==town.controller){
      assert.equal(region(s,town.theater).owner,town.legalSovereign);
      assert.equal(town.militaryOccupier,null);
      if(town.controller===town.legalSovereign)returns++;
      else {assert.equal(town.grainCompact?.phase,'active');delegations++}
    }
    if(i%12===0)s=reload(s);
  }
  assert.ok(carts>0);
  assert.ok(delegations>0&&returns===delegations);
});

function petition(){
  const s=open();
  s.month=3;
  s.factions.parthia.food=0;
  s.factions.parthia.treasury=10;
  merv(s).food=reserve(merv(s));
  advanceGrainCompacts(s);
  assert.equal(merv(s).grainCompact?.phase,'pending');
  return s;
}

test('grain administration moves local stock and fees once without granting military rights or changing the district',()=>{
  let s=reload(petition());
  const national=()=>['parthia','yuezhi'].map(id=>[s.factions[id].food,s.factions[id].treasury]);
  const accounts=national(),a=merv(s),b=bactra(s);
  const before=[a.food,b.food,a.treasury,b.treasury];
  s.month+=2;
  advanceGrainCompacts(s);
  assert.equal(a.controller,'yuezhi');
  assert.equal(a.legalSovereign,'parthia');
  assert.equal(a.militaryOccupier,null);
  assert.equal(footholdQuote(s,a.id,'yuezhi').ok,false);
  assert.equal(region(s,a.theater).owner,'parthia');
  assert.deepEqual(national(),accounts);
  assert.deepEqual([a.food,b.food,a.treasury,b.treasury],[before[0]+6,before[1]-6,before[2]-4,before[3]+4]);
  assert.ok(b.food>=reserve(b));
  const changed=copy(s);
  merv(changed).grainCompact.due++;
  assert.equal(validPlayableCampaign(changed),false);
  s=reload(s);
  advanceGrainCompacts(s);
  assert.deepEqual([merv(s).food,bactra(s).food],[a.food,b.food]);
  s.year++;
  advanceGrainCompacts(s);
  assert.equal(merv(s).controller,'parthia');
  assert.equal(merv(s).controlRevision,2);
  assert.equal(merv(s).grainCompact,undefined);
});

test('a handoff to the player, lost supply, recapture or a closed border cancels delivery without taking the cargo',()=>{
  for(const change of [
    s=>{s.player='parthia'},
    s=>{s.factions.parthia.food=50},
    s=>{bactra(s).food=reserve(bactra(s))},
    s=>{s.borderPolicies.parthia.commercial='closed'},
    s=>{s.wars.push(['parthia','yuezhi'])},
    s=>{transferTerritory(s,'merv','han');transferTerritory(s,'merv','parthia')},
    s=>{transferTerritory(s,'bactra','han');transferTerritory(s,'bactra','yuezhi')}
  ]){
    const s=petition();
    change(s);
    const grain=bactra(s).food;
    s.month+=2;
    advanceGrainCompacts(s);
    assert.equal(merv(s).controller,'parthia');
    assert.equal(merv(s).grainCompact,undefined);
    assert.equal(bactra(s).food,grain);
  }
});

test('a threatened crop gets priority over a full granary and works protect real output',()=>{
  let s=open(48,'han');
  const village='generated-independent-village:hanShu';
  s.year=-46;s.month=5;
  const v=localEntity(s,village),r=region(s,'hanShu');
  const rain=farmYield(s,r,v),seed=s.seed;
  assert.ok(rain<v.village.foodNeed);
  v.village.irrigation++;
  assert.equal(farmYield(s,r,v),rain+1);
  assert.equal(s.seed,seed);
  v.village.storedFood=v.village.foodNeed;
  s=reload(s);
  const t=localEntity(s,'seat-chengdu'),before=t.food;
  relieveAIVillages(s,'han');
  assert.equal(t.food,before);
  relieveAIVillages(s,'han',{autoplayPlayer:true});
  assert.ok(t.food<before);
  assert.equal(t.grainCart.villageId,village);
  const remaining=t.food;
  s=reload(s);
  relieveAIVillages(s,'han',{autoplayPlayer:true});
  assert.equal(localEntity(s,t.id).food,remaining);
  s.month=8;
  assert.deepEqual(chooseAIVillageProject(s,'han'),{id:village,kind:'irrigation',priority:100});
  const receipt=localEntity(s,t.id).grainCart;
  const after=localEntity(s,village).village;
  receipt.food=1;
  after.storedFood=after.foodNeed+1;
  assert.notEqual(chooseAIVillageProject(s,'han')?.kind,'irrigation');
  after.storedFood=after.foodNeed-1;
  assert.deepEqual(chooseAIVillageProject(s,'han'),{id:village,kind:'irrigation',priority:100});
});

test('autumn purchases leave a reserve and debit the town, never the central treasury',()=>{
  const s=open(48,'han'),town=localEntity(s,'seat-chengdu');
  const farm=localEntity(s,'generated-independent-village:hanShu');
  const v=farm.village;
  s.month=10;
  town.food=reserve(town);
  v.granary=1;
  v.storedFood=20;
  const funds=[town.treasury,farm.treasury,s.factions.han.treasury];
  advanceVillages(s);
  const sold=town.food-reserve(town);
  assert.ok(sold>0&&sold<=3&&v.storedFood>=2*v.foodNeed);
  assert.equal(v.storedFood,20-v.foodNeed-sold);
  assert.deepEqual([town.treasury,farm.treasury,s.factions.han.treasury],[funds[0]-sold,funds[1]+sold,funds[2]]);
});

test('a real occupation can petition outside the Roman calendar and keeps the voting garrison',()=>{
  let s=open();
  const town=merv(s),guard=s.armies.find(a=>a.id==='yuezhiGuard');
  guard.region=town.theater;
  s.wars.push(['parthia','yuezhi']);
  transferTerritory(s,town.theater,'yuezhi');
  assert.ok(localSubmissionQuote(s,town.id,'yuezhi').ok);
  tick(s);
  assert.equal(s.month,2);
  assert.equal(town.pending?.actor,'yuezhi');
  assert.ok(!guard.move&&!guard.siege);
  s=reload(s);
  tick(s);tick(s);
  assert.equal(merv(s).controller,'yuezhi');
  assert.equal(merv(s).lastOutcome.proposal,'submission');
  assert.equal(merv(s).legalSovereign,'parthia');
});

test('an isolated field army cannot be diverted to sponsor a provincial vote',()=>{
  const s=open(),town=bactra(s),guard=s.armies.find(a=>a.id==='hanHexiGarrison');
  guard.region=town.theater;
  s.wars.push(['han','yuezhi']);
  transferTerritory(s,town.theater,'han');
  assert.ok(localSubmissionQuote(s,town.id,'han').ok);
  tick(s);
  assert.equal(guard.expeditionSupply.status,'cut_off');
  assert.equal(town.pending,null);
  assert.equal(town.controller,'yuezhi');
});
