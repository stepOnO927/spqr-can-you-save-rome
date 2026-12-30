import test from 'node:test';
import assert from 'node:assert/strict';
import {militaryAccessStatus} from '../border-access.js?v=world-main-merge-1';
import {restitutionCorrespondents} from '../three-court-settlement-ui.js';
import {advanceLocalResistance} from '../local-resistance.js';
import {receivedMail,replyToLetter} from '../epistulae.js?v=world-main-merge-1';
import {newGame,region,diplomacy,upgradeSave,isWar,tick} from '../engine.js?v=world-main-merge-1';
import {transferTerritory} from '../territory.js';
import {localEntity,besiegeLocalEntity,offerLocalSubmission,advanceLocalEntities,localEntityRevenue} from '../local-polities.js';
import {townPeaceOutlook,restitutionSites,proposeRestitution,restitutionQuote,advanceRestitutions,syncRestitutionLetters,answerRestitution,validRestitutionConferences,proposeRestitutionsAI,signatories} from '../three-court-settlement.js';
import {inspectState} from '../inspector-diagnostics.js';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {pendingTownReturn,chooseAiFoothold,chooseAiFootholdShipment,footholdQuote,startFoothold,advanceFootholds,stockFoothold,footholdRationLoadQuote} from '../foothold.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
function scenario(player='caesar',neutral=true){
 const s=newGame(player),r=region(s,'italiaN');
 if(neutral)r.legalSovereign='armenia';
 transferTerritory(s,r.id,'caesar','military');
 s.armies.find(a=>a.id==='xiii').region=r.id;
 const town=localEntity(s,'ariminum');town.seed=0;
 const sent=offerLocalSubmission(s,town.id,'caesar');
 if(!sent.ok)throw Error(JSON.stringify(sent));
 advanceLocalEntities(s);advanceLocalEntities(s);
 s.factions.senate.food=10;s.seed=12345678;
 return s;
}
function month(s){if(++s.month>12){s.month=1;s.year++}
 advanceRestitutions(s,{settlePeace:(s,a,b)=>diplomacy(s,a,b,'peace',{acceptedTerms:true})});
 syncRestitutionLetters(s)}

const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
const council=s=>s.world.restitutionConferences[0];
const offer=s=>proposeRestitution(s,'caesar','senate','town:ariminum',['italiaN']);
const town=s=>localEntity(s,'ariminum');
function buildPost(s){
 assert.ok(startFoothold(s,'ariminum','caesar').ok);
 advanceFootholds(s);
 assert.ok(stockFoothold(s,'ariminum','caesar',4).ok);
 advanceFootholds(s);
 assert.equal(town(s).foothold.stockFood,4);
 assert.ok(stockFoothold(s,'ariminum','caesar',3).ok);
}

test('town peace returns one occupied town through normal turns and leaves the theater, tax and border rules distinct',()=>{
 let s=scenario('caesar',false);
 const before=localEntityRevenue(s,'caesar'),balance=s.factions.caesar.treasury;
 assert.equal(militaryAccessStatus(s,'senate','italiaN').basis,'war');
 const q=proposeRestitution(s,'caesar','senate','town:ariminum');
 assert.ok(q.ok);
 assert.deepEqual(signatories(q.conference),['caesar','senate']);
 assert.equal(s.factions.caesar.treasury,balance-2);
 for(let i=1;i<=4;i++){
  tick(s);
  assert.ok(validPlayableCampaign(s));
  s=reload(s);
  assert.equal(town(s).controller,i===4?'senate':'caesar');
  assert.equal(isWar(s,'caesar','senate'),i<4);
  assert.equal(region(s,'italiaN').owner,'caesar');
  assert.equal(region(s,'italiaN').legalSovereign,'senate');
 }
 assert.equal(council(s).status,'concluded');
 assert.ok(restitutionCorrespondents(s).includes('senate'));
 assert.equal(town(s).militaryOccupier,null);
 assert.equal(town(s).administrativeStatus,'integrated');
 assert.equal(localEntityRevenue(s,'caesar'),before-2);
 assert.equal(militaryAccessStatus(s,'senate','italiaN').allowed,false);
 assert.deepEqual(inspectState(s),[]);
});

test('town peace with two beneficiaries closes only the listed depot and accounts for stock and freight once',()=>{
 let s=scenario();
 buildPost(s);
 const army=s.armies.find(a=>a.id==='xiii');army.provisions=0;
 assert.ok(footholdRationLoadQuote(s,'ariminum',army.id).ok);
 const neighbor=structuredClone(localEntity(s,'iguvium'));
 const positions=s.armies.map(a=>[a.id,a.region]),gold=s.factions.caesar.treasury;
 assert.ok(offer(s).ok);
 assert.equal(s.factions.caesar.treasury,gold-4);
 assert.deepEqual(signatories(council(s)),['caesar','senate','armenia']);
 assert.deepEqual(council(s).townRevisions,{ariminum:1});
 assert.deepEqual(Object.keys(council(s).controlRevisions),['italiaN']);
 const supplies=s.factions.caesar.food;
 for(let i=0;i<4;i++){month(s);s=reload(s)}
 assert.equal(council(s).status,'concluded');
 assert.equal(region(s,'italiaN').owner,'armenia');
 assert.equal(town(s).controller,'senate');
 assert.deepEqual(localEntity(s,'iguvium'),neighbor);
 assert.equal(town(s).foothold,null);
 assert.equal(town(s).lastFootholdLoss.stockFood,4);
 assert.equal(town(s).lastFootholdLoss.shipmentFood,3);
 assert.equal(footholdRationLoadQuote(s,'ariminum',army.id).ok,false);
 assert.equal(s.factions.caesar.food,supplies);
 assert.deepEqual(s.armies.map(a=>[a.id,a.region]),positions);
 month(s);
 assert.deepEqual(s.world.territorialSettlements.map(r=>r.asset),[{kind:'local',id:'ariminum'},{kind:'theater',id:'italiaN'}]);
 assert.deepEqual(inspectState(s),[]);
});

test('town peace history is hidden from the third court until its courier arrives',()=>{
 const s=scenario('armenia');
 assert.ok(offer(s).ok);
 assert.ok(!restitutionCorrespondents(s).includes('caesar'));
 month(s);assert.ok(!restitutionCorrespondents(s).includes('caesar'));
 month(s);assert.ok(restitutionCorrespondents(s).includes('caesar'));
 assert.ok(!restitutionCorrespondents(s).includes('senate'));
});

test('town peace requires delivery to reveal the named site and one refusal blocks every transfer',()=>{
 let s=scenario('senate');
 delete s.localDiscovery.armenia.ariminum;
 delete s.localDiscovery.armenia.iguvium;
 assert.ok(offer(s).ok);
 month(s);assert.equal(s.localDiscovery.armenia.ariminum,undefined);
 month(s);s=reload(s);
 assert.equal(s.localDiscovery.armenia.ariminum.level,3);
 assert.equal(s.localDiscovery.armenia.iguvium,undefined);
 const letter=receivedMail(s).find(x=>x.id===council(s).responses.senate.mailId);
 assert.match(letter.body[0],/Ariminum.*town only.*Armenia/);
 assert.match(letter.body[1],/阿里米努姆.*仅城镇.*亚美尼亚/);
 assert.ok(replyToLetter(s,letter.id,'refuse',{answerRestitution}).ok);
 month(s);assert.equal(council(s).status,'pending');
 month(s);assert.equal(council(s).status,'refused');
 assert.equal(town(s).controller,'caesar');
 assert.equal(region(s,'italiaN').owner,'caesar');
 assert.ok(isWar(s,'caesar','senate'));
});

test('town peace lapses after reversion and recapture even with the original legal claimant and district',()=>{
 const s=scenario();
 assert.ok(offer(s).ok);
 const stationed=s.armies.filter(a=>a.owner==='caesar'&&a.region==='italiaN');
 for(const a of stationed)a.region='cisalpine';
 town(s).resistance=100;
 advanceLocalResistance(s);
 assert.equal(town(s).controller,'senate');
 for(const a of stationed)a.region='italiaN';
 s.year++;
 town(s).seed=0;
 assert.ok(offerLocalSubmission(s,'ariminum','caesar').ok);
 advanceLocalEntities(s);advanceLocalEntities(s);
 assert.equal(town(s).controller,'caesar');
 assert.equal(town(s).controlRevision,3);
 month(s);
 assert.equal(council(s).status,'lapsed');
 assert.equal(region(s,'italiaN').owner,'caesar');
 assert.ok(isWar(s,'caesar','senate'));
});

test('town peace excludes unoccupied, busy, disputed and duplicate offers and rejects forged town revisions',()=>{
 const s=scenario(),balance=s.factions.caesar.treasury;
 for(const id of ['town:iguvium','town:massilia','town:missing','town:ravenna-farms'])
  assert.equal(proposeRestitution(s,'caesar','senate',id).ok,false);
 assert.equal(restitutionQuote(s,'caesar','senate','town:ariminum',['town:ariminum']).ok,false);
 for(const key of ['pending','siege','administrationProject']){
  town(s)[key]={};
  assert.equal(offer(s).ok,false);
  town(s)[key]=null;
 }
 assert.equal(s.factions.caesar.treasury,balance);
 assert.ok(offer(s).ok);
 for(const change of [c=>delete c.townRevisions,c=>delete c.controlRevisions,c=>c.townRevisions.ariminum=2,
  c=>c.townRevisions.ariminum=-1,c=>c.town='massilia',c=>c.extraTerms[0].town='ariminum',
  c=>c.region='narbo',c=>c.town=null,c=>c.townRevisions.fake=0]){
  const forged=structuredClone(s);change(council(forged));
  assert.equal(validRestitutionConferences(forged),false);
  assert.equal(validPlayableCampaign(forged),false);
  assert.throws(()=>reload(forged),/territorial conference/);
 }
});

test('town peace ends both siege clocks inside an occupied district and does not end a separate war',()=>{
 const s=scenario();
 const attacker=s.armies.find(a=>a.id==='xiii');
 const target=localEntity(s,'iguvium');
 assert.ok(besiegeLocalEntity(s,target.id,attacker.id).ok);
 s.wars.push(['caesar','egypt']);
 const second=s.armies.find(a=>a.owner==='caesar'&&a.id!==attacker.id);
 second.region='italiaN';second.men=5000;
 const other=localEntity(s,'aquileia');other.controller='egypt';
 second.region=other.theater;
 assert.ok(besiegeLocalEntity(s,other.id,second.id).ok);
 const old=structuredClone(s);
 assert.ok(diplomacy(s,'caesar','senate','peace',{acceptedTerms:true}));
 assert.equal(target.siege,null);
 assert.equal(attacker.siege,null);
 assert.equal(other.siege.armyId,second.id);
 assert.equal(second.siege.localEntityId,other.id);
 assert.equal(isWar(s,'caesar','egypt'),true);
 old.wars=old.wars.filter(w=>!w.includes('senate'));
 const loaded=reload(old);
 for(const state of [s,loaded]){
  for(let i=0;i<3;i++)advanceLocalEntities(state);
  assert.equal(localEntity(state,'iguvium').controller,'senate');
  assert.equal(localEntity(state,'iguvium').siege,null);
  assert.equal(state.armies.find(a=>a.id==='xiii').siege,null);
 }
});

test('town peace gives a besieged Han county back without ceding its district or neighboring towns',()=>{
 const s=newGame('caesar',{eurasia:true});
 s.wars.push(['caesar','han']);
 transferTerritory(s,'hanHenan','caesar','military');
 s.armies.find(a=>a.id==='xiii').region='hanHenan';
 const site=localEntity(s,'seat-luoyang');
 const q=besiegeLocalEntity(s,site.id,'xiii');assert.ok(q.ok);
 for(let i=0;i<q.months;i++)advanceLocalEntities(s);
 assert.equal(site.controller,'caesar');
 assert.equal(site.legalSovereign,'han');
 assert.equal(site.controlRevision,1);
 const before=structuredClone(localEntity(s,'seat-changan'));
 const terms=proposeRestitution(s,'caesar','han','town:seat-luoyang');
 assert.ok(terms.ok);
 terms.conference.responses.han={phase:'done',decision:'accept'};
 month(s);
 assert.equal(site.controller,'han');
 assert.equal(site.militaryOccupier,null);
 assert.equal(site.controlRevision,2);
 assert.equal(region(s,'hanHenan').owner,'caesar');
 assert.deepEqual(localEntity(s,'seat-changan'),before);
 assert.ok(isWar(s,'caesar','senate'));
 assert.ok(!isWar(s,'caesar','han'));
 assert.ok(validRestitutionConferences(reload(s)));
});


// Healthy treasuries can coexist with a local occupation nobody will defend.
function exposedCourt(player='senate'){
 const s=scenario(player,false);
 Object.assign(s.factions.caesar,{food:240,stability:85,treasury:30,tax:'normal'});
 s.month=3;
 Object.assign(town(s),{administrativeStatus:'occupied',resistance:30});
 for(const a of s.armies)if(a.owner==='caesar'&&a.region==='italiaN')a.region='cisalpine';
 return s;
}
const cityRisk=s=>townPeaceOutlook(s,'caesar',restitutionSites(s,'caesar','senate').find(t=>t.town==='ariminum'));
const discuss=s=>proposeRestitutionsAI(s,{strategicRoll:()=>1});

test('town peace projects unrest from the occupier’s own information and actual monthly rules',()=>{
 const s=exposedCourt(),copy=structuredClone(s);
 const q=cityRisk(s);
 assert.deepEqual(q,{months:4,resistance:30,low:42,high:62,deferred:51,garrison:false,relief:false,invested:false});
 assert.deepEqual(s,copy);
 const other=structuredClone(s);
 for(const a of other.armies)if(a.owner==='senate')a.region='italiaN';
 other.factions.senate.food=0;
 assert.deepEqual(cityRisk(other),q);
 assert.equal(townPeaceOutlook(s,'senate',{town:'ariminum',region:'italiaN',claimant:'senate'}),null);
 for(let n=0;n<q.months;n++)advanceLocalResistance(s);
 assert.equal(town(s).resistance,q.low);
 copy.factions.caesar.tax='high';
 assert.equal(cityRisk(copy).high,66);
});

test('town peace a solvent court can offer one undefended frontier town without its district',()=>{
 let s=exposedCourt();
 s.factions.caesar.treasury=10;
 discuss(s);
 assert.equal(council(s).town,'ariminum');
 assert.deepEqual(signatories(council(s)),['caesar','senate']);
 assert.equal(council(s).extraTerms,undefined);
 assert.equal(s.factions.caesar.treasury,8);
 assert.ok(validPlayableCampaign(s));
 for(let m=1;m<=4;m++){
  month(s);s=reload(s);
  if(m===2){
   assert.equal(council(s).responses.senate.phase,'awaiting_decision');
   assert.ok(answerRestitution(s,council(s).id,'senate','accept').ok);
  }
  assert.equal(region(s,'italiaN').owner,'caesar');
  if(m<4)assert.equal(town(s).controller,'caesar');
 }
 assert.equal(council(s).status,'concluded');
 assert.equal(town(s).controller,'senate');
 assert.equal(isWar(s,'caesar','senate'),false);
 assert.ok(validPlayableCampaign(s));
 assert.equal(s.world.territorialSettlements.filter(r=>r.conferenceId===council(s).id).length,1);
});

test('town peace a defended, calm, invested, third-party or imminently lost town cannot fund this bargain',()=>{
 for(const reason of ['garrison','relief','post','calm','revolt','third','poor','human','early']){
  const s=exposedCourt(reason==='human'?'caesar':'senate');
  const army=s.armies.find(a=>a.id==='xiii');
  if(reason==='garrison')army.region='italiaN';
  if(reason==='relief')army.move={to:'italiaN',remaining:2};
  if(reason==='post'){army.region='italiaN';buildPost(s);army.region='cisalpine'}
  if(reason==='calm')town(s).resistance=23;
  if(reason==='revolt')town(s).resistance=68;
  if(reason==='third')town(s).legalSovereign='armenia';
  if(reason==='poor')s.factions.caesar.treasury=9;
  if(reason==='early')s.month=2;
  const cash=s.factions.caesar.treasury;
  discuss(s);
  assert.equal(s.world.restitutionConferences?.length||0,0,reason);
  assert.equal(s.factions.caesar.treasury,cash);
 }
});

test('town peace a refusal blocks repeat local offers for one year even across reloads',()=>{
 let s=exposedCourt();
 discuss(s);month(s);month(s);
 assert.ok(answerRestitution(s,council(s).id,'senate','refuse').ok);
 month(s);month(s);
 assert.equal(council(s).status,'refused');
 assert.equal(town(s).controller,'caesar');
 const cash=s.factions.caesar.treasury;
 for(let i=1;i<=11;i++){
  month(s);s=reload(s);discuss(s);
  assert.equal(s.factions.caesar.treasury,cash);
  assert.equal(s.world.restitutionConferences.length,1);
 }
 month(s);month(s);month(s);
 discuss(s);
 assert.equal(s.world.restitutionConferences.length,2);
 assert.equal(s.factions.caesar.treasury,cash-2);
});

test('town peace a returning army guards Narbo without building a doomed depot during ratification',()=>{
 const seed=11;
 let s=configureStartingDifficulty(newGame('caesar',{eurasia:true,seed}),'hard',false,{localSeed:seed});
 s.seed=seed;s.world.intelSeed=seed;
 let sent=0,reinforced=false,settled=false;
 for(let elapsed=1;elapsed<=100;elapsed++){
  tick(s,{autoplayPlayer:true});
  const c=s.world.restitutionConferences?.find(x=>x.town==='narbo-martius');
  if(elapsed%12===0||c){
   assert.ok(validPlayableCampaign(s));
   s=reload(s);
  }
  if(!c)continue;
  const district=region(s,'narbo'),city=localEntity(s,c.town);
  if(!sent)sent=elapsed;
  assert.equal(c.proposer,'senate');
  assert.equal(c.opponent,'caesar');
  assert.equal(district.owner,'senate');
  assert.equal(city.legalSovereign,'caesar');
  assert.ok(!city.foothold);
  if(c.status==='pending'){
   assert.equal(city.controller,'senate');
   assert.ok(isWar(s,'senate','caesar'));
   assert.ok(pendingTownReturn(s,'senate',city.id));
   if(s.armies.some(a=>a.region===district.id&&a.owner==='senate'&&!a.move&&a.men>=1000)){
    reinforced=true;
    assert.ok(footholdQuote(s,city.id,'senate').ok);
    assert.notEqual(chooseAiFoothold(s,'senate')?.id,city.id);
   }
   continue;
  }
  assert.equal(c.status,'concluded');
  assert.equal(elapsed-sent,4);
  assert.equal(city.controller,'caesar');
  assert.equal(isWar(s,'senate','caesar'),false);
  assert.equal(pendingTownReturn(s,'senate',city.id),false);
  settled=true;break;
 }
 assert.ok(reinforced&&settled);
});

test('town peace suspends new AI shipments only to a listed town while preserving manual orders and paid cargo',()=>{
 const s=scenario('senate');
 buildPost(s);
 Object.assign(s.factions.caesar,{treasury:100,food:100});
 const post=town(s).foothold;
 post.stockFood=0;
 assert.equal(chooseAiFootholdShipment(s,'caesar')?.id,'ariminum');
 assert.ok(proposeRestitution(s,'caesar','senate','italiaN',['town:ariminum']).ok);
 const copy=reload(s);
 assert.equal(pendingTownReturn(copy,'caesar','ariminum'),true);
 assert.equal(pendingTownReturn(copy,'caesar','iguvium'),false);
 assert.equal(pendingTownReturn(copy,'senate','ariminum'),false);
 assert.notEqual(chooseAiFootholdShipment(copy,'caesar')?.id,'ariminum');
 assert.deepEqual(town(copy).foothold.shipments,post.shipments);
 assert.ok(stockFoothold(copy,'ariminum','caesar',1).ok);
 assert.equal(town(copy).foothold.shipments.length,post.shipments.length+1);
 const c=council(s);
 month(s);month(s);
 assert.ok(answerRestitution(s,c.id,'senate','refuse').ok);
 assert.notEqual(chooseAiFootholdShipment(s,'caesar')?.id,'ariminum');
 month(s);month(s);
 assert.equal(c.status,'refused');
 assert.equal(chooseAiFootholdShipment(s,'caesar')?.id,'ariminum');
});

test('town peace lets a hungry AI offer isolated occupations but retain supplied posts and defended towns',()=>{
 for(const keep of ['depot','army','none']){
  const s=scenario('senate',false);s.month=3;s.difficulty='expert';
  if(keep==='depot')buildPost(s);
  if(keep!=='army')for(const a of s.armies.filter(a=>a.owner==='caesar'&&a.region==='italiaN'))a.region='cisalpine';
  s.factions.caesar.food=12;
  proposeRestitutionsAI(s,{strategicRoll:()=>0});
  assert.equal(s.world.restitutionConferences?.[0]?.town,keep==='none'?'ariminum':undefined);
 }
});
