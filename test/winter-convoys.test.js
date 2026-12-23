import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, upgradeSave, previewMarch} from '../engine.js?v=world-main-merge-1';
import {proposeAgreement} from '../agreements.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {localEntity} from '../local-polities.js';
import {MARCH_POINTS, passClosed, convoyCalendar} from '../march-geography.js';
import {armyExpeditionSupply, advanceExpeditionSupply, supplyNetwork, setLandSupplyPlan} from '../expedition-supply.js';
import {stockFoothold, advanceFootholds, footholdShipmentQuote, footholdSnowbound, depotCargoCalendar} from '../foothold.js';
import {expeditionSupportMap, timingLabel} from '../map-lab/expedition-support-map.js';

const next = s => { if (++s.month > 12) { s.month = 1; s.year++; } };
const ledger = (s, kind) => expeditionSupportMap(s, MARCH_POINTS).entries.find(item => item.kind === kind);
const reload = s => upgradeSave(JSON.parse(JSON.stringify(s)));
const funds = s => [s.factions[s.player].food, s.factions[s.player].treasury];

function campaign(actor, seed, courts) {
  const s = configureStartingDifficulty(newGame(actor, {eurasia:true, seed}), 'expert', false, {localSeed:seed});
  for (const target of courts) {
    s.relations[[target,actor].sort().join(':')] = 70;
    assert.ok(proposeAgreement(s, actor, target, 'military_access').ok);
  }
  Object.assign(s.factions[actor], {food:100, treasury:100});
  return s;
}
function field() {
  const s = campaign('parthia', 49, ['yuezhi','puli','shache']);
  const a = s.armies.find(a => a.id === 'parthiaarmy');
  s.month = 11;
  Object.assign(a, {region:'puli', men:1000});
  return {s, a};
}
function depot() {
  const s = campaign('han', 3, ['shanshan','qiemo','yutian','shache','puli','yuezhi','parthia']);
  const site = localEntity(s, 'generated:merv');
  site.access = {han:s.year*12 + 37};
  site.foothold = {level:1, owner:'han', stockFood:0, shipments:[], isolationMonths:0, project:null};
  s.month = 3;
  return {s, site};
}

test('both Pamir crossings stop marches and new field dispatches for three months', () => {
  const {s,a} = field();
  for (const end of ['bactra','shache']) for (const month of [11,12,1,2,3]) {
    const closed = [12,1,2].includes(month);
    assert.equal(passClosed(month,end,'puli'), closed);
    assert.equal(passClosed(month,'puli',end), closed);
  }
  s.month = 12;
  a.region = 'bactra';
  assert.equal(previewMarch(s,a.id,'puli').reason, 'snow');
  a.region = 'puli';
  assert.equal(supplyNetwork(s,a.owner).has(a.region), false);
  assert.equal(armyExpeditionSupply(s,a).status, 'cut_off');
  advanceExpeditionSupply(s);
  assert.deepEqual(funds(s), [100,100]);
  assert.equal(a.landSupplyCargo, undefined);
  assert.equal(convoyCalendar(11,['bactra','puli','shache']).months, 5);
});

test('a paid column holds at Bactra over the year boundary and delivers exactly once', () => {
  let {s,a} = field();
  advanceExpeditionSupply(s);
  assert.deepEqual(funds(s), [99,95]);
  assert.equal(ledger(s,'land_cargo').timing.months, 4);
  assert.ok(setLandSupplyPlan(s,a.id,1,true).ok);
  for (const months of [3,2,1]) {
    next(s);
    advanceExpeditionSupply(s);
    const entry = ledger(s,'land_cargo');
    assert.equal(entry.current,'bactra');
    assert.equal(entry.blockedMonths,0);
    assert.deepEqual(entry.timing, {months, wait:months-1, snow:true});
    assert.match(timingLabel(entry.timing,true), /三月恢复/);
    assert.match(timingLabel(entry.timing,false), /closed until March/);
    s = reload(s);
    assert.deepEqual(ledger(s,'land_cargo'),entry);
  }
  a = s.armies.find(a => a.id === 'parthiaarmy');
  next(s);
  advanceExpeditionSupply(s);
  assert.equal(a.expeditionSupply.status,'land_supply');
  assert.equal(ledger(s,'land_cargo'),undefined);
  assert.equal(a.landSupplyCargo.stockFood,0);
  assert.deepEqual(funds(s), [99,95]);
  next(s);
  advanceExpeditionSupply(s);
  assert.equal(a.expeditionSupply.status,'partial');
});

test('a treaty ending at thaw cannot fund a doomed trip, including for an AI army', () => {
  const {s,a} = field();
  s.agreements[0].expiresAt = s.year*12 + 15;
  assert.equal(armyExpeditionSupply(s,a).reason,'expiring');
  s.player = 'han';
  advanceExpeditionSupply(s);
  assert.equal(a.landSupplyCargo,undefined);
  assert.equal(s.factions.parthia.treasury,100);
  s.agreements[0].expiresAt++;
  assert.equal(armyExpeditionSupply(s,a).status,'land_supply');
});

test('a withdrawn right still costs the column after three blocked winter months', () => {
  const {s,a} = field();
  advanceExpeditionSupply(s);
  s.agreements[0].status = 'expired';
  for (const count of [1,2,3]) {
    next(s);
    advanceExpeditionSupply(s);
    const entry = ledger(s,'land_cargo');
    if (count < 3) {
      assert.equal(entry.blockedMonths,count);
      assert.deepEqual(entry.timing,{blocked:true});
    } else assert.equal(entry,undefined);
  }
  assert.equal(a.landSupplyCargo.lastLoss.reason,'route_cut');
});

test('Han freight pays for 11 travel months and arrives after 14, including a winter at Puli', () => {
  let {s,site} = depot();
  const {route} = footholdShipmentQuote(s,site.id);
  assert.deepEqual([route.months,route.workMonths,route.winterWait], [14,11,3]);
  assert.ok(stockFoothold(s,site.id,'han',4).ok);
  for (let elapsed = 0; elapsed < route.months; elapsed++) {
    const cargo = site.foothold.shipments[0];
    assert.equal(depotCargoCalendar(s,cargo).months,14-elapsed);
    assert.equal(site.foothold.stockFood,0);
    assert.equal(site.foothold.isolationMonths,0);
    if ([12,1,2].includes(s.month)) {
      assert.ok(footholdSnowbound(s,site.id,'han'));
      assert.equal(footholdShipmentQuote(s,site.id).reason,'snow');
      assert.deepEqual([cargo.leg,cargo.legRemaining,cargo.remaining,cargo.blockedMonths],[5,2,3,0]);
      const entry = ledger(s,'shipment');
      assert.equal(entry.current,'puli');
      assert.equal(entry.timing.months,14-elapsed);
      const layer = expeditionSupportMap(s,MARCH_POINTS).lines.features.find(f => f.properties.kind === 'shipment');
      assert.deepEqual(layer.geometry.coordinates, ['puli','bactra','merv'].map(id => MARCH_POINTS[id]));
      const foreign = {...s, player:'parthia'};
      assert.equal(ledger(foreign,'shipment'),undefined);
      s = reload(s);
      site = localEntity(s,site.id);
      assert.deepEqual(ledger(s,'shipment'),entry);
    }
    next(s);
    advanceFootholds(s);
  }
  assert.equal(s.month,5);
  assert.equal(site.foothold.stockFood,4);
  assert.deepEqual(funds(s),[96,84]);
  assert.equal(ledger(s,'shipment'),undefined);
});

test('the local lease must cover delivery and snowed-in garrisons can eat only real stocks', () => {
  const {s,site} = depot();
  site.access.han = s.year*12 + 17;
  assert.equal(stockFoothold(s,site.id,'han',4).reason,'expiring');
  assert.deepEqual(funds(s),[100,100]);
  site.access.han++;
  assert.ok(footholdShipmentQuote(s,site.id).ok);
  site.foothold.stockFood = 1;
  s.month = 12;
  const a = s.armies.find(a => a.owner === 'han');
  Object.assign(a,{region:'merv',men:1000});
  assert.equal(armyExpeditionSupply(s,a).status,'depot');
  advanceExpeditionSupply(s);
  assert.equal(site.foothold.stockFood,0);
  assert.equal(armyExpeditionSupply(s,a).status,'cut_off');
});
