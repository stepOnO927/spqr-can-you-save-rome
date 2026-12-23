import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {advanceHouseholdEstates,advanceVillages,villageProjectQuote} from '../local-villages.js';
import {strongmanNetwork,strongmanIndependenceAssessment,attemptStrongmanIndependence} from '../local-polities.js';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';

const open=seed=>configureStartingDifficulty(newGame('senate',{eurasia:true,seed}),'expert',false,{localSeed:seed});
function estate(s) {
  const host=s.regions.find(r=>r.id==='italiaN');
  const chief=host.localEntities.find(e=>e.type==='strongman');
  const site=host.localEntities.find(e=>e.sponsor===chief.id);
  return {host,chief,site,v:site.village};
}
const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
const play=s=>tick(s,{autoplayPlayer:true});

test('a household invests its rents once, keeps its own books and completes paid irrigation after reload',()=>{
  const s=open(2258);
  const {chief,host,site,v}=estate(s);
  const before=structuredClone(s.factions[host.owner]);
  s.month=3;
  assert.equal(villageProjectQuote(s,site.id,'irrigation',host.owner).reason,'control');
  assert.equal(villageProjectQuote(s,site.id,'irrigation',chief.id).ok,true);
  const stored=v.storedFood;
  advanceHouseholdEstates(s);
  assert.deepEqual(chief.lastEstateBudget,{year:s.year,month:3,income:1,kind:'irrigation',spent:10,food:2});
  assert.deepEqual(v.project,{actor:chief.id,kind:'irrigation',remaining:3});
  assert.deepEqual([chief.treasury,chief.food,v.storedFood],[11,13,stored]);
  assert.deepEqual(s.factions[host.owner],before);
  const n=reload(s), b=estate(n);
  advanceHouseholdEstates(n);
  assert.equal(b.chief.treasury,11);
  assert.equal(b.v.irrigation,0);
  for(let i=0;i<3;i++){n.month++;advanceVillages(n)}
  assert.equal(b.v.irrigation,1);
  assert.equal(strongmanNetwork(n,b.chief).factors.landholding,true);
  assert.equal(b.host.owner,'senate');
  assert.equal(b.site.controller,b.chief.id);
  assert.ok(validPlayableCampaign(n));
  b.chief.lastEstateBudget.spent=-5;
  assert.equal(validPlayableCampaign(n),false);
  assert.ok(inspectState(n).some(f=>f.code==='invalid-household-estate'));
  delete b.chief.lastEstateBudget;
  assert.ok(validPlayableCampaign(reload(n)));
});

test('household projects respect materials, occupation, security, hunger and the death of a patron',()=>{
  for(const issue of ['materials','occupied','lost','siege','dead','security','hunger']){
    const s=open(2258),{chief,host,site,v}=estate(s);
    s.month=3;v.irrigation=1;v.road=1;v.market=1;v.granary=1;
    const stock=s.markets.regions[host.id].goods;
    stock.timber.stock=issue==='materials'?1:2;stock.stone.stock=1;
    if(issue==='occupied')chief.controller=host.owner;
    if(issue==='lost')site.controller=host.owner;
    if(issue==='siege')chief.siege={};
    if(issue==='dead')s.world.localRulers[chief.ruler.id].alive=false;
    if(issue==='security')v.security=20;
    if(issue==='hunger'){v.storedFood=0;chief.food=1}
    const funds=chief.treasury;
    advanceHouseholdEstates(s);
    assert.equal(v.project,null,issue);
    assert.equal(stock.stone.stock,1,issue);
    if(issue!=='materials')assert.equal(chief.treasury,funds,issue);
  }
});

test('an actual wall reserves local materials and a lost village cannot finish it for the estate',()=>{
  const s=open(2258),{chief,host,site,v}=estate(s);
  s.month=3;v.irrigation=1;
  const stock=s.markets.regions[host.id].goods;
  stock.timber.stock=2;stock.stone.stock=1;
  const militia=site.militia;
  advanceHouseholdEstates(s);
  assert.equal(v.project.kind,'wall');
  assert.deepEqual([stock.timber.stock,stock.stone.stock],[0,0]);
  assert.deepEqual([chief.treasury,chief.food],[6,13]);
  chief.controller='senate';
  for(let i=0;i<4;i++){s.month++;advanceVillages(s)}
  assert.equal(site.controller,'senate');
  assert.equal(v.project,null);
  assert.equal(v.wall,0);
  assert.equal(site.militia,militia);
});

test('a stable court keeps a chartered household in place even when later under pressure',()=>{
  const s=open(49);
  const chief=s.regions.find(r=>r.id==='egypt').localEntities.find(e=>e.type==='strongman');
  for(let i=1;i<=30;i++)tick(s);
  assert.equal(chief.localCharter.active,true);
  assert.equal(chief.allegiance,'egypt');
  assert.equal(chief.careerPersonId,undefined);
  s.factions.egypt.stability=45;
  s.factions.egypt.treasury=90;
  for(let i=0;i<6;i++)tick(s);
  assert.equal(chief.localCharter.active,true);
  assert.ok(chief.localCharter.lastPayment);
  assert.equal(chief.careerPersonId,undefined);
  assert.ok(!chief.careerMission);
});

test('an autonomous home court recruits the chief into its actual talent pool',()=>{
  let s=open(539),seen=false;
  for(let i=0;i<24;i++){
    play(s);
    const {chief}=estate(s);
    if(chief.careerMission&&!seen){
      assert.equal(chief.careerMission.actor,'senate');
      assert.equal(chief.careerMission.remaining,2);
      seen=true;s=reload(s);
    }
  }
  const {host,chief}=estate(s);
  assert.ok(seen);
  assert.equal(s.world.characters[chief.careerPersonId].localOrigin,chief.id);
  assert.ok(s.world.localCareerTalents.some(t=>t.id===chief.careerPersonId&&t.actor===host.owner));
  assert.equal(chief.controller,chief.id);
  assert.equal(strongmanIndependenceAssessment(s,chief).ready,false);
  assert.deepEqual(inspectState(s),[]);
});

test('an unaided war patron can lose a household without losing the theater or spawning two courts',()=>{
  let s=open(2258);
  for(let m=1;m<=79;m++){
    play(s);
    if(m%12===0)s=reload(s);
  }
  const {chief,site,host}=estate(s);
  assert.equal(chief.allegiance,'caesar');
  assert.equal(host.owner,'senate');
  assert.equal(chief.independentFactionId,undefined);
  assert.equal(strongmanIndependenceAssessment(s,chief).ready,true);
  for(const condition of ['undated','access','guard','peace','recognized','mission','charter']){
    const n=reload(s),{chief:c}=estate(n);
    if(condition==='undated')delete c.access.caesar;
    if(condition==='access')c.access.caesar=n.year*12+n.month+5;
    if(condition==='guard')n.armies.push({owner:'caesar',region:host.id,men:c.militia});
    if(condition==='peace')n.wars=n.wars.filter(w=>!(w.includes('caesar')&&w.includes('senate')));
    if(condition==='recognized')c.recognizedBy='caesar';
    if(condition==='mission')c.careerMission={actor:'senate'};
    if(condition==='charter')c.localCharter={active:true};
    assert.equal(attemptStrongmanIndependence(n,c).ok,false,condition);
    assert.equal(c.allegiance,'caesar');
  }
  const player=reload(s);
  player.player='caesar';
  const challenged=attemptStrongmanIndependence(player,estate(player).chief);
  assert.equal(challenged.ok,true);
  const notice=player.mail.messages.find(l=>l.context?.kind==='strongman_service_ended');
  assert.equal(notice?.recipient,'caesar');
  assert.equal(notice.context.polityId,chief.id);
  const before=Object.keys(s.factions).length;
  play(s);
  const saved=reload(s),post=estate(saved);
  assert.equal(post.chief.id,chief.id);
  assert.equal(post.chief.lastIndependenceAttempt.formerPatron,'caesar');
  assert.equal(post.chief.lastIndependenceAttempt.succeeded,true);
  assert.equal(post.chief.allegiance,null);
  assert.equal(post.chief.independentFactionId,chief.id);
  assert.equal(post.host.owner,'senate');
  assert.equal(post.site.controller,site.controller);
  assert.equal(post.chief.legalSovereign,'senate');
  assert.equal(Object.keys(saved.factions).length,before+1);
  assert.equal(saved.armies.filter(a=>a.owner===chief.id).length,1);
  assert.ok(saved.mail.messages.some(l=>l.context?.kind==='strongman_independence'&&l.context.polityId===chief.id));
  assert.ok(validPlayableCampaign(saved));
  assert.deepEqual(inspectState(saved),[]);
});

test('a different campaign keeps the pledge twice, then fails its bid and can later enter service',()=>{
  let s=open(2696);
  for(let m=1;m<=117;m++){
    play(s);
    if(m%12===0)s=reload(s);
    const {chief}=estate(s);
    if(m===80||m===92){
      assert.equal(chief.allegiance,'caesar');
      assert.equal(chief.lastIndependenceAttempt,undefined);
      const n=reload(s);
      assert.equal(attemptStrongmanIndependence(n,estate(n).chief).reason,'reviewed');
    }
    if(m===104){
      assert.equal(chief.lastIndependenceAttempt.succeeded,false);
      assert.equal(chief.allegiance,null);
      assert.equal(s.factions[chief.id],undefined);
    }
  }
  const {chief}=estate(s);
  assert.equal(chief.allegiance,'senate');
  assert.equal(s.world.characters[chief.careerPersonId].faction,'senate');
  assert.deepEqual(inspectState(s),[]);
});
