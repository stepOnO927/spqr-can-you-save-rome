import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, startExpedition, tick, upgradeSave} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {proposeAgreement} from '../agreements.js?v=world-main-merge-1';
import {syncAgreementLetters, receivedMail, replyToLetter} from '../epistulae.js?v=world-main-merge-1';
import {advanceAgreementProposals, answerAgreementProposal} from '../agreement-negotiations.js?v=world-main-merge-1';
import {canAwaitRelief, planSupplyPassage, requestSupplyPassage} from '../supply-diplomacy.js';
import {planRoutes} from '../route-planner.js';
import {advanceExpeditionSupply} from '../expedition-supply.js';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';

const actor = 'parthia';
const army = s => s.armies.find(a => a.id === 'parthiaarmy');
const mail = s => (s.world.agreementLetters || []).filter(l => l.actor === actor && l.type === 'military_access');
const reload = s => upgradeSave(JSON.parse(JSON.stringify(s)));
const road = ['merv','bactra','puli','shache'];

function grant(s, target, theater = target) {
  const q = proposeAgreement(s, actor, target, 'military_access', {
    access: {permittedParty:actor, permittedTerritories:[theater]}
  });
  assert.ok(q.ok);
  return q.agreement;
}
function campaign(standing = 26, seed = 49) {
  const s = configureStartingDifficulty(newGame('senate',{eurasia:true,seed}), 'expert', false, {localSeed:seed});
  for (const t of ['shache','puli','yuezhi']) s.relations[[actor,t].sort().join(':')] = standing;
  return s;
}
function post() {
  const s = campaign();
  grant(s,'shache');
  Object.assign(army(s), {region:'shache', men:3000});
  Object.assign(s.factions.parthia, {food:130, treasury:160});
  advanceExpeditionSupply(s);
  assert.equal(army(s).expeditionSupply.status,'cut_off');
  return s;
}

test('an authorized post waits for relief only within reach of a funded supply corridor', () => {
  const s = post(), column = army(s);
  column.expedition = {destination:'shache', nodes:[...road], status:'completed', nextIndex:3};
  const waiting = () => canAwaitRelief(s,column);
  assert.equal(waiting(),true);
  assert.equal(canAwaitRelief(s,column,s.factions[actor].treasury),false);
  column.landSupplyPlan = {paused:true,reserveMonths:1};
  assert.equal(waiting(),false);
  delete column.landSupplyPlan;
  // The actor has no new observation that a road has changed hands.
  s.regions.find(r=>r.id==='puli').owner='rebels';
  assert.equal(waiting(),true);
  s.controlKnowledge[actor].puli = {owner:'rebels',year:s.year,month:s.month};
  assert.equal(waiting(),false);
});

test('a treaty at another stop cannot pin a column to an unauthorized position', () => {
  const s = post(), column = army(s);
  column.expedition = {destination:'shache', nodes:[...road], status:'completed', nextIndex:3};
  column.region='puli';
  assert.equal(canAwaitRelief(s,column),false);
  column.expedition.destination='puli';
  assert.equal(canAwaitRelief(s,column),false);
  grant(s,'puli');
  assert.equal(canAwaitRelief(s,column),true);
  s.year+=4;
  assert.equal(canAwaitRelief(s,column),false);
});

test('a single courier proposes just the first missing permit, reserving the entire relief effort', () => {
  const s = post();
  s.relations['parthia:puli'] = 15;
  const before = structuredClone(s);
  const plan = planSupplyPassage(s,actor);
  assert.deepEqual(s,before);
  assert.deepEqual(plan.route,road);
  assert.deepEqual(plan.requests,[
    {target:'puli',territories:['puli'],compensation:7},
    {target:'yuezhi',territories:['bactra'],compensation:0}
  ]);
  assert.deepEqual([plan.months,plan.diplomacy,plan.freight],[14,23,7]);
  assert.equal(requestSupplyPassage(s,actor,135),null);
  assert.ok(requestSupplyPassage(s,actor).ok);
  assert.equal(s.factions.parthia.treasury,158);
  assert.equal(s.factions.parthia.food,130);
  assert.equal(requestSupplyPassage(reload(s),actor),null);
  assert.deepEqual(mail(s)[0].access,{permittedParty:actor,permittedTerritories:['puli']});
  assert.equal(mail(s)[0].compensation,7);
  // A diplomatic reversal during transit still allows the host to refuse.
  s.relations['parthia:puli'] = -80;
  for (let i=0; i<4; i++) {
    s.month++;
    advanceAgreementProposals(s);
    advanceExpeditionSupply(s);
  }
  assert.equal(mail(s)[0].status,'refused');
  s.relations['parthia:puli'] = 70;
  assert.equal(requestSupplyPassage(s,actor),null);
  assert.equal(s.factions.parthia.treasury,158);
  assert.equal(mail(s).length,1);
  assert.equal(army(s).landSupplyCargo,undefined);
});

test('a changed distant controller stays unknown until reported', () => {
  const s = post();
  const plan = planSupplyPassage(s,actor);
  s.regions.find(r=>r.id==='bactra').owner = 'han';
  assert.deepEqual(planSupplyPassage(s,actor),plan);
  delete s.controlKnowledge[actor].bactra;
  assert.equal(planSupplyPassage(s,actor),null);
  assert.equal(mail(s).length,0);
});

test('scarcity, overload, war, short leases and paused transport rule out spending', () => {
  const s = post();
  const changes = [
    s => s.factions[actor].food = 12,
    s => s.factions[actor].treasury = 34,
    s => army(s).landSupplyPlan = {paused:true,reserveMonths:1},
    s => army(s).men = 7500,
    s => s.wars.push([actor,'yuezhi']),
    s => s.difficulty = 'standard',
    s => s.world.diplomaticKnowledge[actor] = {},
    s => Object.values(s.world.diplomaticKnowledge[actor]).find(d=>d.type==='military_access').expiresAt = s.year*12 + s.month + 14
  ];
  for (const change of changes) {
    const copy = structuredClone(s);
    change(copy);
    assert.equal(requestSupplyPassage(copy,actor),null,String(change));
    assert.equal(mail(copy).length,0);
  }
  s.difficulty = 'hard';
  assert.ok(planSupplyPassage(s,actor));
  grant(s,'puli');
  s.difficulty = 'standard';
  assert.equal(planSupplyPassage(s,actor).requests[0].target,'yuezhi');
  grant(s,'yuezhi','bactra');
  assert.equal(planSupplyPassage(s,actor),null,'a winter wait cannot be solved by another treaty');
});

test('one letter asks a player for five districts and leaves refusal in the player’s hands', () => {
  const s = configureStartingDifficulty(newGame('parthia',{eurasia:true,seed:49}), 'expert', false, {localSeed:49});
  const sender = 'yuezhi';
  for (const partner of ['parthia','senate']) s.relations[[sender,partner].sort().join(':')] = 70;
  const permit = {permittedParty:sender, permittedTerritories:['syria']};
  assert.ok(proposeAgreement(s,sender,'senate','military_access',{access:permit}).ok);
  s.armies.find(a=>a.owner===sender).region = 'syria';
  Object.assign(s.factions[sender], {food:100,treasury:100});
  advanceExpeditionSupply(s);
  const q = requestSupplyPassage(s,sender);
  assert.ok(q.ok);
  const advance = () => { s.month++; advanceAgreementProposals(s); syncAgreementLetters(s); };
  advance();
  assert.equal(receivedMail(s).filter(m=>m.context?.kind==='agreement_offer').length,0);
  advance();
  const incoming = receivedMail(s).find(m=>m.context?.kind==='agreement_offer');
  assert.match(incoming.body[0],/Merv.*Herat.*Hecatompylos.*Median.*Mesopotamian.*only/);
  assert.equal(s.world.agreementLetters[0].phase,'awaiting_player');
  assert.ok(replyToLetter(s,incoming.id,'refuse',{answerAgreementProposal}).ok);
  advance();
  assert.equal(s.world.agreementLetters[0].status,'pending');
  advance();
  assert.equal(s.world.agreementLetters[0].status,'refused');
  assert.equal(s.factions[sender].treasury,98);
  assert.equal(s.agreements.length,1);
});

function expiredPermits(seed, treasury) {
  const s = campaign(55, seed);
  Object.assign(s.factions[actor],{food:450,treasury});
  s.month = 3;
  grant(s,'yuezhi','bactra');
  grant(s,'puli');
  const approach = planRoutes(s,army(s).id,'merv').recommended.nodes;
  assert.ok(startExpedition(s,army(s).id,approach,actor).ok);
  for (let i=0; i<17; i++) tick(s);
  assert.equal(army(s).region,'merv');
  grant(s,'shache');
  assert.ok(startExpedition(s,army(s).id,road,actor).ok);
  return s;
}

test('a second court refusing passage prevents a relief column even after the thaw', () => {
  let s = expiredPermits(49, 900);
  for (let m=1; m<=33; m++) {
    tick(s);
    if (m === 28) s = reload(s);
    if (m < 28) continue;
    const decisions = mail(s).filter(l=>['puli','yuezhi'].includes(l.target));
    assert.deepEqual(decisions.map(l=>[l.target,l.status]),[['puli','accepted'],['yuezhi','refused']]);
    assert.equal(army(s).region,'shache');
    assert.equal(army(s).expeditionSupply.status,'cut_off');
    assert.ok(!army(s).landSupplyCargo?.shipments.some(c=>c.destination==='shache'));
  }
  assert.deepEqual(inspectState(s),[]);
});

test('after two permits expire an AI army gets a real paid column over the Pamirs', () => {
  let s = expiredPermits(44, 900);
  const seen = [];
  for (let m=1; m<=33; m++) {
    tick(s);
    if ([20,24,31].includes(m)) {
      s = reload(s);
      assert.deepEqual(inspectState(s),[]);
    }
    const unit = army(s);
    if (unit.region !== 'shache') continue;
    const letters = mail(s).filter(l=>['puli','yuezhi'].includes(l.target));
    if (letters.length === 2) assert.equal(letters[0].status,'accepted');
    if (m===20) {
      assert.equal(letters[0].status,'pending');
      assert.equal(unit.expeditionSupply.status,'cut_off');
    }
    const delivery = unit.landSupplyCargo?.shipments.find(c => c.destination === 'shache');
    if (delivery) {
      assert.deepEqual(delivery.route,road);
      seen.push(delivery.route[delivery.leg]);
    }
    if (m>=28 && m<=30) {
      assert.equal(letters.length,2);
      assert.ok(letters.every(l=>l.status==='accepted'));
      assert.equal(delivery,undefined);
    }
  }
  assert.deepEqual(seen,['bactra','puli']);
  assert.equal(army(s).expeditionSupply.status,'land_supply');
  assert.equal(army(s).region,'shache');
  assert.deepEqual(road.map(id=>s.regions.find(r=>r.id===id).owner),[actor,'yuezhi','puli','shache']);
  assert.deepEqual(inspectState(s),[]);
});
