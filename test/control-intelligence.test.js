import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,region,tick,upgradeSave,previewMarch,moveArmy} from '../engine.js?v=world-main-merge-1';
import {observeControl,reportedControl,quoteControlReport,requestControlReport,advanceControlScouts} from '../control-intelligence.js?v=world-main-merge-1';
import {setBorderPolicy} from '../border-access.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';
import {drawMap} from '../map.js?v=world-main-merge-1';
import {advanceMovements} from '../movements.js?v=world-main-merge-1';
import {buildChessboard} from '../chessboard.js?v=world-main-merge-1';
import {observeDiplomacy} from '../diplomatic-knowledge.js?v=world-main-merge-1';
import {observeBalanceOfPower} from '../coalitions.js?v=world-main-merge-1';

function advanceScoutMonths(state,months){for(let i=0;i<months;i++){if(++state.month>12){state.month=1;state.year++}advanceControlScouts(state)}}

test('undelivered frontier control cannot reveal contacts, chessboard threats or AI balance',()=>{
 const base=newGame('caesar');delete base.controlKnowledge.caesar.italiaN;
 base.relations['caesar:parthia']=-40;base.wars.push(['armenia','parthia']);
 const future=structuredClone(base);future.controlKnowledge.caesar.italiaN={owner:'parthia',year:future.year,month:future.month,receivedYear:future.year+1,receivedMonth:future.month};
 assert.equal(reportedControl(future,'caesar','italiaN'),null);
 assert.deepEqual(buildChessboard(future),buildChessboard(base));
 observeDiplomacy(base);observeDiplomacy(future);
 assert.deepEqual(future.world.diplomaticKnowledge.caesar,base.world.diplomaticKnowledge.caesar);
 observeBalanceOfPower(base);observeBalanceOfPower(future);
 assert.deepEqual(future.world.balanceOfPower.caesar,base.world.balanceOfPower.caesar);
 future.year++;assert.equal(reportedControl(future,'caesar','italiaN').owner,'parthia');
 observeDiplomacy(future);assert.ok(Object.values(future.world.diplomaticKnowledge.caesar).some(x=>x.kind==='war'&&x.parties.includes('parthia')&&x.parties.includes('armenia')));
});

test('old undated control records remain available after save migration',()=>{
 const s=newGame('caesar');s.controlKnowledge.caesar.parthia={owner:'egypt'};
 const restored=upgradeSave(structuredClone(s));assert.deepEqual(reportedControl(restored,'caesar','parthia'),{owner:'egypt'});
});

test('remote control changes do not automatically change a faction’s map or turn knowledge',()=>{
 let s=newGame('caesar');const before=reportedControl(s,'caesar','parthia');
 const options={selectedRegion:null,selectedArmy:null,mode:'political',lang:'en',view:[0,0,1200,650]};
 const oldMap=drawMap(s,options);region(s,'parthia').owner='egypt';s.month=2;observeControl(s);
 assert.deepEqual(reportedControl(s,'caesar','parthia'),before);
 assert.equal(drawMap(s,options),oldMap);
 assert.equal(reportedControl(s,'parthia','parthia').owner,'egypt');
 s=upgradeSave(JSON.parse(JSON.stringify(s)));assert.deepEqual(reportedControl(s,'caesar','parthia'),before);
});
test('frontier observation updates independently and records when the information was obtained',()=>{
 const s=newGame('caesar');region(s,'italiaN').owner='rebels';s.month=2;observeControl(s);
 assert.deepEqual(reportedControl(s,'caesar','italiaN'),{owner:'rebels',year:-49,month:2});
 assert.equal(reportedControl(s,'egypt','italiaN').owner,'senate');
});
test('loss of the last own theater is reported without revealing distant changes',()=>{
 const s=newGame('caesar');for(const r of s.regions.filter(r=>r.owner==='caesar'))r.owner='senate';
 region(s,'parthia').owner='egypt';s.month=2;observeControl(s);
 assert.equal(reportedControl(s,'caesar','gaul').owner,'senate');
 assert.equal(reportedControl(s,'caesar','parthia').owner,'parthia');
});
test('old saves get opening assumptions rather than current hidden foreign control',()=>{
 const s=newGame('caesar');delete s.controlKnowledge;region(s,'parthia').owner='egypt';
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(reportedControl(loaded,'caesar','parthia'),{owner:'parthia',year:-49,month:1});
});
test('a remote uprising is not instantly published in the player chronicle',()=>{
 const s=newGame('caesar'),r=region(s,'parthia'),f=s.factions.parthia;s.armies=s.armies.filter(a=>a.owner!=='parthia');r.loyalty=1;r.population.satisfaction=10;f.stability=20;f.legitimacy=20;f.tax='high';f.treasury=-50;
 for(let i=0;i<80&&!s.world.movements.some(m=>m.region==='parthia'&&m.stage==='armed');i++){s.month++;if(s.month>12){s.month=1;s.year++}advanceMovements(s)}
 const m=s.world.movements.find(x=>x.region==='parthia'&&x.stage==='armed');assert.ok(m);tick(s);assert.equal(r.owner,m.force);assert.equal(reportedControl(s,'caesar','parthia').owner,'parthia');
 assert.ok(!s.log.some(e=>e.en.includes('armed movement in Mesopotamian theater')));
});
test('a traveler report observes halfway through a round trip and arrives only for its sender',()=>{
 let s=newGame('caesar');region(s,'parthia').owner='egypt';const treasury=s.factions.caesar.treasury;
 const trip=requestControlReport(s,'parthia');assert.equal(trip.ok,true);assert.equal(s.factions.caesar.treasury,treasury-trip.cost);assert.equal(requestControlReport(s,'parthia').reason,'pending');
 assert.ok(trip.months>4&&trip.route.length>2);
 s.world.intelSeed=1000;const outward=(trip.months-2)/2;advanceScoutMonths(s,outward);
 assert.equal(reportedControl(s,'caesar','parthia').owner,'parthia');
 const observed=structuredClone(s.controlScouts[0].sealed);
 s=upgradeSave(JSON.parse(JSON.stringify(s)));region(s,'parthia').owner='rebels';advanceScoutMonths(s,trip.months-outward);
 assert.deepEqual(reportedControl(s,'caesar','parthia'),observed);
 assert.equal(reportedControl(s,'senate','parthia').owner,'parthia');
});
test('travelers may bring old or no information and a later frontier observation takes precedence',()=>{
 for(const [seed,status,owner] of [[0,'complete','parthia'],[1972,'no_reply','parthia']]){
  const s=newGame('caesar');region(s,'parthia').owner='egypt';const trip=requestControlReport(s,'parthia');s.world.intelSeed=seed;
  advanceScoutMonths(s,trip.months);
  assert.equal(s.controlScouts[0].status,status);assert.equal(reportedControl(s,'caesar','parthia').owner,owner);
 }
 const s=newGame('caesar');region(s,'parthia').owner='egypt';const trip=requestControlReport(s,'parthia');s.world.intelSeed=1000;
 advanceScoutMonths(s,(trip.months-2)/2+1);
 s.controlKnowledge.caesar.parthia={owner:'rebels',year:s.year,month:s.month};advanceScoutMonths(s,(trip.months-2)/2+1);
 assert.equal(reportedControl(s,'caesar','parthia').owner,'rebels');
});
test('merchant routes scale by distance and honor peacetime commercial closure',()=>{
 const s=newGame('caesar');s.wars=[];
 const near=quoteControlReport(s,'roma'),far=quoteControlReport(s,'parthia');
 assert.equal(near.ok,true);assert.equal(far.ok,true);
 assert.ok(far.cost>near.cost&&far.months>near.months);
 const before=s.factions.caesar.treasury;
 assert.equal(setBorderPolicy(s,'senate','commercial','closed').ok,true);
 assert.equal(quoteControlReport(s,'italiaN').reason,'route');
 assert.equal(requestControlReport(s,'italiaN').reason,'route');
 assert.equal(s.factions.caesar.treasury,before);
});
test('planning a traveler route does not use a secret controller',()=>{
 const a=newGame('caesar'),b=newGame('caesar');
 delete a.controlKnowledge.caesar.parthia;delete b.controlKnowledge.caesar.parthia;
 region(b,'parthia').owner='egypt';
 assert.deepEqual(quoteControlReport(a,'parthia'),quoteControlReport(b,'parthia'));
});
test('a newly closed actual border interrupts a routed traveler without revealing the far court',()=>{
 const s=newGame('caesar');s.wars=[];
 const trip=requestControlReport(s,'roma');assert.equal(trip.ok,true);
 const old=structuredClone(reportedControl(s,'caesar','roma'));
 advanceScoutMonths(s,1);
 assert.equal(setBorderPolicy(s,'senate','commercial','closed').ok,true);
 advanceScoutMonths(s,trip.months);
 assert.equal(s.controlScouts[0].status,'no_reply');
 assert.deepEqual(reportedControl(s,'caesar','roma'),old);
 assert.equal(s.controlScouts[0].legRemaining,0);
 assert.ok(validPlayableCampaign(s));
 assert.deepEqual(inspectState(upgradeSave(structuredClone(s))),[]);
});
test('a traveler can be saved at every stage, including the zero-length last leg and a lost reply',()=>{
 for(const [seed,status] of [[0,'complete'],[1972,'no_reply']]){
  let s=newGame('caesar');
  const trip=requestControlReport(s,'parthia');
  s.world.intelSeed=seed;
  for(let elapsed=0;elapsed<=trip.months;elapsed++){
   assert.ok(validPlayableCampaign(s),'month '+elapsed);
   s=upgradeSave(JSON.parse(JSON.stringify(s)));
   assert.deepEqual(inspectState(s),[]);
   const op=s.controlScouts[0];
   if(elapsed===trip.months){
    assert.equal(op.phase,'returned');
    assert.equal(op.status,status);
    assert.equal(op.legRemaining,0);
    assert.equal(op.remaining,0);
    assert.ok(!op.sealed);
    for(const change of [{legIndex:1},{remaining:1},{legRemaining:1},{resolvedYear:s.year+1},{sealed:{owner:'senate'}}]){
     const broken=structuredClone(s);
     Object.assign(broken.controlScouts[0],change);
     assert.equal(validPlayableCampaign(broken),false);
    }
   }else{
    const broken=structuredClone(s);
    broken.controlScouts[0].legRemaining=0;
    assert.equal(validPlayableCampaign(broken),false);
    assert.ok(inspectState(broken).some(item=>item.code==='invalid-control-scout-route'));
    advanceScoutMonths(s,1);
   }
  }
 }
});

test('report history evicts only settled records and still accepts another paid trip',()=>{
 const s=newGame('caesar');
 const trip=requestControlReport(s,'roma');
 advanceScoutMonths(s,trip.months);
 const done=s.controlScouts[0];
 assert.ok(requestControlReport(s,'parthia').ok);
 const active=s.controlScouts[0];
 for(let i=0;i<98;i++)s.controlScouts.splice(1,0,structuredClone(done));
 const cash=s.factions.caesar.treasury;
 const next=requestControlReport(s,'roma');
 assert.ok(next.ok);
 assert.equal(s.controlScouts.length,100);
 assert.ok(s.controlScouts.includes(active));
 assert.ok(!s.controlScouts.includes(done));
 assert.equal(s.factions.caesar.treasury,cash-next.cost);
 assert.ok(validPlayableCampaign(s));
});

test('old four-month traveler missions finish after save upgrade; malformed new routes are rejected',()=>{
 let s=newGame('caesar');region(s,'parthia').owner='egypt';
 s.controlScouts=[{actor:'caesar',region:'parthia',status:'pending',remaining:4,year:s.year,month:s.month}];
 assert.equal(validPlayableCampaign(s),true);
 s=upgradeSave(structuredClone(s));s.world.intelSeed=1000;
 advanceScoutMonths(s,4);
 assert.equal(s.controlScouts[0].status,'complete');
 const next=newGame('caesar');assert.equal(requestControlReport(next,'roma').ok,true);
 next.controlScouts[0].route[1]='parthia';
 assert.equal(validPlayableCampaign(next),false);
 assert.ok(inspectState(next).some(item=>item.code==='invalid-control-scout-route'));
});
test('march previews and acceptance depend on the reported controller, not secret control',()=>{
 const a=newGame('caesar'),b=newGame('caesar');region(b,'italiaN').owner='egypt';
 assert.deepEqual(previewMarch(a,'xiii','italiaN'),previewMarch(b,'xiii','italiaN'));
 assert.equal(moveArmy(a,'xiii','italiaN').ok,true);assert.equal(moveArmy(b,'xiii','italiaN').ok,true);
 tick(b);assert.equal(b.armies.find(x=>x.id==='xiii').region,'cisalpine');
 assert.equal(b.armies.find(x=>x.id==='xiii').move,null);
 assert.equal(reportedControl(b,'caesar','italiaN').owner,'egypt');
 assert.match(b.log.find(e=>e.en.includes('stopped:')).en,/no longer permitted/);
});
test('march preview does not expose a foreign theater’s hidden supply',()=>{
 const a=newGame('caesar'),b=newGame('caesar');region(a,'italiaN').supply=1;region(b,'italiaN').supply=999;assert.deepEqual(previewMarch(a,'xiii','italiaN'),previewMarch(b,'xiii','italiaN'));assert.equal(previewMarch(a,'xiii','italiaN').supply,null);
 assert.equal(previewMarch(a,'xiii','narbo').supply,region(a,'narbo').supply);
});
test('an unknown controller does not disclose a secret border before arrival',()=>{
 const a=newGame('caesar'),b=newGame('caesar');delete a.controlKnowledge.caesar.italiaN;delete b.controlKnowledge.caesar.italiaN;region(b,'italiaN').owner='egypt';
 const pa=previewMarch(a,'xiii','italiaN'),pb=previewMarch(b,'xiii','italiaN');assert.deepEqual(pa,pb);assert.equal(pa.ok,true);assert.equal(pa.reportedOwner,null);
 assert.equal(moveArmy(b,'xiii','italiaN').ok,true);tick(b);assert.equal(reportedControl(b,'caesar','italiaN').owner,'egypt');
});
