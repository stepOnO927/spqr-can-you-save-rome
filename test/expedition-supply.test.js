import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, upgradeSave, previewMarch, moveArmy, tick} from '../engine.js';
import {armyExpeditionSupply, advanceExpeditionSupply, setSeaSupplyPlan, validSeaSupplyPlan, setLandSupplyPlan} from '../expedition-supply.js';
import {localEntity} from '../local-polities.js';
import {startupDiagnostics} from '../inspector-diagnostics.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {proposeAgreement,terminateAgreement} from '../agreements.js';

test('a hostile border army buys limited local supply, while deeper isolation causes losses', () => {
  const state = newGame('caesar'), army = state.armies.find(unit => unit.id === 'xiii');
  assert.equal(armyExpeditionSupply(state, army).status, 'full');
  army.region = 'italiaN';
  assert.equal(armyExpeditionSupply(state, army).status, 'local_purchase');
  const treasury = state.factions.caesar.treasury, rations = state.markets.regions.italiaN.goods.provisions.stock;
  advanceExpeditionSupply(state);
  assert.equal(state.factions.caesar.treasury, treasury - 3);
  assert.equal(state.markets.regions.italiaN.goods.provisions.stock, rations - 2);
  assert.equal(army.men, 7200);
  army.region = 'roma';
  assert.equal(armyExpeditionSupply(state, army).status, 'cut_off');
  state.month++;
  advanceExpeditionSupply(state);
  const men = army.men, morale = army.morale;
  state.month++;
  advanceExpeditionSupply(state);
  assert.ok(army.men < men);
  assert.ok(army.morale < morale);
  assert.equal(army.expeditionSupply.strainMonths, 2);
  assert.equal(upgradeSave(JSON.parse(JSON.stringify(state))).armies.find(unit => unit.id === 'xiii').expeditionSupply.status, 'cut_off');
  assert.equal(startupDiagnostics(state).warnings.length, 0);
});

test('frontier purchases spend real local rations and stop when the market is empty', () => {
  const state = newGame('caesar'), army = state.armies.find(unit => unit.id === 'xiii');
  army.region = 'italiaN';
  const market = state.markets.regions.italiaN.goods.provisions;
  assert.equal(market.stock, 2);
  const first = armyExpeditionSupply(state, army);
  assert.deepEqual({status: first.status, food: first.food, treasury: first.treasury}, {status: 'local_purchase', food: 2, treasury: 3});
  advanceExpeditionSupply(state);
  assert.equal(market.stock, 0);
  assert.equal(market.usedForMilitary, 2);
  assert.equal(upgradeSave(structuredClone(state)).markets.regions.italiaN.goods.provisions.stock, 0);
  const cash = state.factions.caesar.treasury;
  state.month++;
  assert.equal(armyExpeditionSupply(state, army).status, 'cut_off');
  advanceExpeditionSupply(state);
  assert.equal(army.expeditionSupply.status, 'cut_off');
  assert.equal(state.factions.caesar.treasury, cash);
  assert.equal(market.stock, 0);
  market.stock = 2;
  state.month++;
  advanceExpeditionSupply(state);
  assert.equal(army.expeditionSupply.status, 'local_purchase');
  assert.equal(market.stock, 0);
  assert.equal(market.usedForMilitary, 4);
  assert.equal(state.factions.caesar.treasury, cash - 3);
});

test('a connected forward depot spends finite food on an oversized field army', () => {
  const state = newGame('caesar'), army = state.armies.find(unit => unit.id === 'xiii'), town = localEntity(state, 'bibracte');
  state.regions.find(region => region.id === 'gaul').administrativeStatus = 'occupied';
  state.regions.find(region => region.id === 'narbo').administrativeStatus = 'occupied';
  army.region = 'gaul'; army.men = 12000;
  town.access.caesar = state.year * 12 + state.month + 12;
  assert.equal(armyExpeditionSupply(state, army).status, 'partial');
  town.foothold = {owner: 'caesar', level: 1, stockFood: 3, project: null};
  assert.equal(armyExpeditionSupply(state, army).status, 'depot');
  advanceExpeditionSupply(state);
  assert.equal(town.foothold.stockFood, 0);
  assert.equal(army.expeditionSupply.status, 'depot');
  assert.equal(armyExpeditionSupply(state, army).status, 'partial');
  state.regions.find(region => region.id === 'narbo').owner = 'senate';
  assert.equal(armyExpeditionSupply(state, army).status, 'cut_off');
});

function landConvoyScenario(player='caesar') {
  const state=newGame(player);
  state.wars=[];state.relations['caesar:senate']=70;
  const access={permittedParty:'caesar',permittedTerritories:['hispaniaN','hispaniaS']};
  assert.ok(proposeAgreement(state,'caesar','senate','military_access',{priorConsent:true,access}).ok);
  state.armies.find(unit=>unit.id==='xiii').region='hispaniaS';
  Object.assign(state.factions.caesar,{food:100,treasury:100});
  return state;
}

function supplyOneArmy(state,id='xiii'){
  for(const other of state.armies)if(other.id!==id)
    other.expeditionSupply={status:'full',strainMonths:0,year:state.year,month:state.month};
  advanceExpeditionSupply(state);
  return state.armies.find(unit=>unit.id===id);
}

test('a remote column revises its short-haul land order without spending committed funds or changing player orders',()=>{
 for(const [mode,player,cash,paused,committed,batches] of [
  ['expert','senate',100,false,false,3],['hard','senate',100,false,false,2],
  ['expert','senate',52,false,false,2],['expert','senate',65,false,true,1],
  ['expert','senate',20,false,true,0],
  ['expert','senate',100,true,false,0],['expert','caesar',100,false,false,1]
 ]){
  const state=landConvoyScenario(player),army=state.armies.find(a=>a.id==='xiii');
  state.difficulty=mode;
  state.factions.caesar.treasury=cash;
  army.landSupplyPlan={reserveMonths:1,paused};
  army.expedition={advance:{target:'syria'}};
  if(committed)state.world.agreementLetters=[{actor:'caesar',target:'parthia',type:'military_access',compensation:12,status:'pending'}];
  const quote=armyExpeditionSupply(state,army);
  assert.equal(quote.treasury,6);
  supplyOneArmy(state);
  assert.equal(army.landSupplyCargo?.shipments?.length||0,batches);
  assert.equal(state.factions.caesar.treasury,cash-batches*quote.treasury);
  assert.equal(state.factions.caesar.food,100-batches*quote.food);
  assert.equal(army.landSupplyPlan.paused,paused);
 }
});

test('land reserves spend per batch, survive a paused reload and feed only after delivery',()=>{
  let state=landConvoyScenario();
  assert.equal(setLandSupplyPlan(state,'pompey',3).ok,false);
  assert.equal(setLandSupplyPlan(state,'xiii',0).ok,false);
  assert.equal(setLandSupplyPlan(state,'xiii',2.5).ok,false);
  assert.equal(setLandSupplyPlan(state,'xiii',3).ok,true);
  const army=supplyOneArmy(state);
  assert.equal(army.expeditionSupply.status,'partial');
  assert.equal(army.landSupplyCargo.shipments.length,3);
  assert.equal(new Set(army.landSupplyCargo.shipments.map(row=>row.id)).size,3);
  assert.equal(army.landSupplyCargo.stockFood,0);
  assert.equal(setLandSupplyPlan(state,'xiii',3,true).ok,true);
  assert.ok(validPlayableCampaign(state));
  state=upgradeSave(JSON.parse(JSON.stringify(state)));
  for(const stock of [4,2,0]){
    state.month++;
    const fed=supplyOneArmy(state);
    assert.equal(fed.expeditionSupply.status,'land_supply');
    assert.equal(fed.landSupplyCargo.stockFood,stock);
    assert.equal(fed.landSupplyCargo.shipments.length,0);
    assert.deepEqual([state.factions.caesar.food,state.factions.caesar.treasury],[94,82]);
  }
  state.month++;
  assert.equal(supplyOneArmy(state).expeditionSupply.status,'partial');
  assert.equal(setLandSupplyPlan(state,'xiii',1).ok,true);
  state.month++;
  assert.equal(supplyOneArmy(state).landSupplyCargo.shipments.length,1);
  assert.deepEqual([state.factions.caesar.food,state.factions.caesar.treasury],[92,76]);
  const invalid=structuredClone(state);
  invalid.armies.find(unit=>unit.id==='xiii').landSupplyPlan.reserveMonths=4;
  assert.equal(validPlayableCampaign(invalid),false);
  assert.ok(startupDiagnostics(invalid).warnings.some(row=>row.code==='invalid-land-supply-plan'));
  assert.throws(()=>upgradeSave(invalid),/Invalid land supply plan/);
});

test('a march stops paid land and sea dispatch to the old station without erasing prior cargo',()=>{
  const state=landConvoyScenario(),army=supplyOneArmy(state);
  army.move={to:'hispaniaN',remaining:2};state.month++;
  supplyOneArmy(state);
  assert.equal(army.landSupplyCargo.shipments.length,1);
  assert.equal(army.landSupplyCargo.shipments[0].blockedMonths,1);
  assert.deepEqual([state.factions.caesar.food,state.factions.caesar.treasury],[98,94]);
  army.move=null;army.region='hispaniaN';state.month++;
  supplyOneArmy(state);
  assert.equal(army.landSupplyCargo.lastLoss.reason,'army_moved');
  assert.equal(army.landSupplyCargo.lastLoss.food,2);
  assert.equal(army.expeditionSupply.status,'land_supply','a new one-leg route has its own capacity');
  assert.deepEqual([state.factions.caesar.food,state.factions.caesar.treasury],[96,90]);
  const sea=newGame('senate'),fleet=sea.armies.find(unit=>unit.id==='pompey');
  fleet.region='sicilia';sea.regions.find(r=>r.id==='sicilia').administrativeStatus='occupied';
  assert.equal(armyExpeditionSupply(sea,fleet).status,'maritime_supply');
  fleet.move={to:'italiaS',remaining:2};
  const {food,treasury}=sea.factions.senate;
  supplyOneArmy(sea,'pompey');
  assert.equal(fleet.seaSupplyCargo,undefined);
  assert.deepEqual([sea.factions.senate.food,sea.factions.senate.treasury],[food,treasury]);
});

test('land dispatch respects available funds, AI difficulty and real cargo capacity',()=>{
  for(const [mode,batches] of [['standard',1],['hard',2],['expert',3]]){
    const state=landConvoyScenario('senate');state.difficulty=mode;
    const army=supplyOneArmy(state);
    assert.equal(army.landSupplyCargo.shipments.length,batches);
    assert.equal(state.factions.caesar.treasury,100-6*batches);
    assert.ok(validPlayableCampaign(state));
  }
  const state=landConvoyScenario();state.factions.caesar.treasury=13;
  setLandSupplyPlan(state,'xiii',3);
  assert.equal(supplyOneArmy(state).landSupplyCargo.shipments.length,2);
  assert.deepEqual([state.factions.caesar.food,state.factions.caesar.treasury],[96,1]);
});

test('120 months of changing orders reconcile every paid ration with consumption, stock, transit or loss',()=>{
  let state=landConvoyScenario(),consumed=0,lost=0;
  Object.assign(state.factions.caesar,{food:400,treasury:1200});
  const passage=state.agreements.find(row=>row.type==='military_access'&&row.parties.includes('senate'));
  passage.duration=121;
  passage.expiresAt=state.year*12+state.month+passage.duration;
  for(let month=0;month<120;month++){
    const army=state.armies.find(unit=>unit.id==='xiii');
    const reserve=1+Math.floor(month/10)%3;
    const paused=month%10===7||month%10===8;
    setLandSupplyPlan(state,army.id,reserve,paused);
    const marching=month%30>=2&&month%30<=4;
    if(marching)army.move={to:'hispaniaN',remaining:5-month%30};
    else army.move=null;
    const before=state.factions.caesar.food;
    const ration=Math.ceil(army.men/5000);
    supplyOneArmy(state);
    if(paused||marching)assert.equal(state.factions.caesar.food,before);
    const {stockFood,shipments,lastLoss}=army.landSupplyCargo;
    if(army.expeditionSupply.status==='land_supply')consumed+=ration;
    if(lastLoss?.year===state.year&&lastLoss.month===state.month)lost+=lastLoss.food;
    const paid=400-state.factions.caesar.food;
    assert.equal(paid,consumed+lost+stockFood+shipments.reduce((sum,item)=>sum+item.food,0),`month ${month+1}`);
    assert.equal(1200-state.factions.caesar.treasury,paid*3);
    if(month===59)state=upgradeSave(JSON.parse(JSON.stringify(state)));
    if(++state.month===13){state.month=1;state.year++}
  }
  assert.ok(lost>0&&consumed>180);
});

test('a multi-theater land corridor charges at dispatch and feeds the army only after delivery', () => {
  const state = newGame('caesar'), army = state.armies.find(unit => unit.id === 'xiii');
  state.wars=[];state.relations['caesar:senate']=70;
  assert.equal(proposeAgreement(state,'caesar','senate','military_access',{priorConsent:true,access:{permittedParty:'caesar',permittedTerritories:['hispaniaN','hispaniaS']}}).ok,true);
  army.region = 'hispaniaS';
  const quote = armyExpeditionSupply(state, army);
  assert.deepEqual(quote.route, ['narbo', 'hispaniaN', 'hispaniaS']);
  assert.equal(quote.status, 'land_supply');
  assert.equal(quote.food, 2);
  assert.equal(quote.treasury, 6);
  for (const other of state.armies) if (other !== army)
    other.expeditionSupply = {status: 'full', strainMonths: 0, year: state.year, month: state.month};
  const before = {food: state.factions.caesar.food, treasury: state.factions.caesar.treasury};
  advanceExpeditionSupply(state);
  assert.equal(army.expeditionSupply.status, 'partial');
  assert.equal(state.factions.caesar.food, before.food - quote.food);
  assert.equal(state.factions.caesar.treasury, before.treasury - quote.treasury);
  assert.equal(army.landSupplyCargo.shipments[0].leg, 1);
  assert.equal(army.landSupplyCargo.stockFood, 0);
  assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))), true);
  state.month++;
  state.factions.caesar.food = 0;
  assert.notEqual(armyExpeditionSupply(state, army).status, 'land_supply', 'passage alone cannot create rations');
  assert.notEqual(armyExpeditionSupply(state, army).status, 'full');
  advanceExpeditionSupply(state);
  assert.equal(army.expeditionSupply.status, 'land_supply', 'previously paid cargo reaches the army without a second charge');
  assert.equal(army.landSupplyCargo.shipments.length, 0);
  assert.equal(army.landSupplyCargo.stockFood, 0);
  const passage=state.agreements.find(item=>item.type==='military_access'&&item.parties.includes('senate'));
  assert.equal(terminateAgreement(state,passage.id,'senate',{mutual:true}).ok,true);
  assert.equal(armyExpeditionSupply(state, army).status, 'cut_off', 'the foreign corridor is checked again each month');
});

test('a cut land leg holds paid cargo, then records its loss after three blocked months', () => {
  const state = newGame('caesar'), army = state.armies.find(unit => unit.id === 'xiii');
  state.wars=[];state.relations['caesar:senate']=70;
  assert.equal(proposeAgreement(state,'caesar','senate','military_access',{priorConsent:true,access:{permittedParty:'caesar',permittedTerritories:['hispaniaN','hispaniaS']}}).ok,true);
  army.region='hispaniaS';
  for(const other of state.armies)if(other!==army)other.expeditionSupply={status:'full',strainMonths:0,year:state.year,month:state.month};
  const food=state.factions.caesar.food,treasury=state.factions.caesar.treasury;
  advanceExpeditionSupply(state);
  assert.equal(army.landSupplyCargo.shipments[0].leg,1);
  const agreement=state.agreements.find(item=>item.type==='military_access'&&item.parties.includes('senate'));
  assert.equal(terminateAgreement(state,agreement.id,'senate',{mutual:true}).ok,true);
  for(let blocked=1;blocked<=2;blocked++){
    state.month++;advanceExpeditionSupply(state);
    assert.equal(army.landSupplyCargo.shipments[0].blockedMonths,blocked);
    assert.equal(army.expeditionSupply.status,'cut_off');
    assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))),true);
  }
  state.month++;advanceExpeditionSupply(state);
  assert.equal(army.landSupplyCargo.shipments.length,0);
  assert.deepEqual(army.landSupplyCargo.lastLoss,{food:2,reason:'route_cut',year:state.year,month:state.month});
  assert.equal(state.factions.caesar.food,food-2);
  assert.equal(state.factions.caesar.treasury,treasury-6,'failed cargo is not refunded');
  assert.equal(startupDiagnostics(state).warnings.length,0);
});

test('land cargo stays bound to its army and malformed imported shipments are rejected', () => {
  const state = newGame('caesar'), army = state.armies.find(unit => unit.id === 'xiii');
  state.wars=[];state.relations['caesar:senate']=70;
  assert.equal(proposeAgreement(state,'caesar','senate','military_access',{priorConsent:true,access:{permittedParty:'caesar',permittedTerritories:['hispaniaN','hispaniaS']}}).ok,true);
  army.region='hispaniaS';advanceExpeditionSupply(state);
  assert.equal(army.landSupplyCargo.shipments.length,1);
  const corrupt=structuredClone(state);
  corrupt.armies.find(unit=>unit.id===army.id).landSupplyCargo.shipments[0].route=['narbo','roma','hispaniaS'];
  assert.equal(validPlayableCampaign(corrupt),false);
  assert.ok(startupDiagnostics(corrupt).warnings.some(item=>item.code==='invalid-land-supply-cargo'));
  army.region='hispaniaN';
  assert.equal(validPlayableCampaign(state),true,'a changed destination remains savable until the next monthly tick');
  state.month++;advanceExpeditionSupply(state);
  assert.equal(army.landSupplyCargo.shipments.length,0);
  assert.equal(army.landSupplyCargo.lastLoss.reason,'army_moved');
});

test('a coastal expedition pays food and treasury for each month of sea supply', () => {
  const state = newGame('caesar'), army = state.armies.find(unit => unit.id === 'pompey');
  const island = state.regions.find(place => place.id === 'sicilia');
  island.administrativeStatus = 'occupied';
  army.region = island.id;
  const quote = armyExpeditionSupply(state, army);
  assert.equal(quote.status, 'maritime_supply');
  assert.ok(quote.food > 0 && quote.treasury > 0);
  const faction = state.factions.senate, before = {food: faction.food, treasury: faction.treasury};
  advanceExpeditionSupply(state);
  assert.equal(faction.food, before.food - quote.food);
  assert.equal(faction.treasury, before.treasury - quote.treasury);
  assert.equal(army.expeditionSupply.status, 'maritime_supply');
  assert.equal(startupDiagnostics(state).warnings.length, 0);
  assert.equal(upgradeSave(JSON.parse(JSON.stringify(state))).armies.find(unit => unit.id === army.id).expeditionSupply.status, 'maritime_supply');
  const afterFirst = {food: faction.food, treasury: faction.treasury};
  advanceExpeditionSupply(state);
  assert.deepEqual({food: faction.food, treasury: faction.treasury}, afterFirst, 'same-month supply processing is idempotent');
  state.month++;
  advanceExpeditionSupply(state);
  assert.equal(faction.food, before.food - quote.food * 2);
  assert.equal(faction.treasury, before.treasury - quote.treasury * 2);
});

test('an unfunded island expedition loses supply and cannot buy it across the sea', () => {
  const state = newGame('caesar'), army = state.armies.find(unit => unit.id === 'pompey');
  state.regions.find(place => place.id === 'sicilia').administrativeStatus = 'occupied';
  army.region = 'sicilia';
  state.factions.senate.food = 0;
  assert.equal(armyExpeditionSupply(state, army).status, 'cut_off');
  const morale = army.morale;
  advanceExpeditionSupply(state);
  assert.equal(army.expeditionSupply.status, 'cut_off');
  assert.equal(army.morale, morale - 4);
});

test('sea supply requires an open landing and a connected departure coast', () => {
  const state = newGame('caesar'), army = state.armies.find(unit => unit.id === 'pompey');
  state.regions.find(place => place.id === 'sicilia').administrativeStatus = 'occupied';
  army.region = 'sicilia';
  assert.equal(armyExpeditionSupply(state, army).status, 'maritime_supply');
  for (const id of ['italiaS', 'africa']) state.regions.find(place => place.id === id).owner = 'caesar';
  assert.equal(armyExpeditionSupply(state, army).status, 'cut_off');
  state.regions.find(place => place.id === 'africa').owner = 'senate';
  assert.equal(armyExpeditionSupply(state, army).status, 'maritime_supply');
});

test('a second sea leg needs an occupied and guarded staging coast', () => {
  const state = newGame('senate'), army = state.armies.find(unit => unit.id === 'pompey');
  army.region = 'africa';
  state.regions.find(place => place.id === 'africa').administrativeStatus = 'occupied';
  state.regions.find(place => place.id === 'sicilia').administrativeStatus = 'occupied';
  state.regions.find(place => place.id === 'hispaniaS').owner = 'caesar';
  assert.equal(armyExpeditionSupply(state, army).status, 'cut_off');
  const guard = {...army, id: 'staging-guard', name: ['Port guard', '港口守军'], region: 'sicilia', men: 1500, move: null, siege: null};
  state.armies.push(guard);
  const quote = armyExpeditionSupply(state, army);
  assert.equal(quote.status, 'maritime_supply');
  assert.equal(quote.staging, 'sicilia');
  assert.equal(quote.treasury, 16);
  const faction = state.factions.senate, before = {food: faction.food, treasury: faction.treasury};
  advanceExpeditionSupply(state);
  assert.equal(army.expeditionSupply.status, 'partial');
  assert.deepEqual(army.seaSupplyCargo.shipments.map(cargo => cargo.leg), [1]);
  assert.equal(faction.treasury, before.treasury - quote.treasury - armyExpeditionSupply(state, guard).treasury);
  assert.equal(faction.food, before.food - quote.food - armyExpeditionSupply(state, guard).food);
  assert.equal(upgradeSave(structuredClone(state)).armies.find(unit => unit.id === army.id).seaSupplyCargo.shipments[0].leg, 1);
  state.month++;
  advanceExpeditionSupply(state);
  assert.equal(army.expeditionSupply.status, 'maritime_supply');
  guard.move = {to: 'italiaS', remaining: 1};
  assert.equal(armyExpeditionSupply(state, army).status, 'cut_off');
  guard.move = null;
  state.regions.find(place => place.id === 'sicilia').owner = 'caesar';
  assert.equal(armyExpeditionSupply(state, army).status, 'cut_off');
  state.regions.find(place => place.id === 'sicilia').owner = 'senate';
  guard.men = 20000;
  assert.equal(armyExpeditionSupply(state, army).status, 'cut_off');
  guard.men = 1500;
  state.regions.find(place => place.id === 'italiaS').owner = 'caesar';
  assert.equal(armyExpeditionSupply(state, army).status, 'cut_off');
});

test('three sea legs require both guarded ports and charge each leg every month', () => {
  const state = newGame('senate'), army = state.armies.find(unit => unit.id === 'pompey');
  army.region = 'hispaniaS';
  state.regions.find(place => place.id === 'hispaniaS').administrativeStatus = 'occupied';
  state.regions.find(place => place.id === 'hispaniaN').owner = 'caesar';
  for (const id of ['sicilia', 'africa']) {
    state.regions.find(place => place.id === id).administrativeStatus = 'occupied';
    state.armies.push({...army, id: `${id}-guard`, name: ['Port guard', '港口守军'], region: id, men: 1500, move: null, siege: null});
  }
  state.factions.senate.food = 100;
  state.factions.senate.treasury = 200;
  const quote = armyExpeditionSupply(state, army);
  assert.equal(quote.status, 'maritime_supply');
  assert.deepEqual(quote.seaRoute, ['italiaS', 'sicilia', 'africa', 'hispaniaS']);
  assert.equal(quote.staging, 'africa');
  assert.equal(quote.treasury, 3 * quote.seaLegTreasury + quote.foodHandlingTreasury);
  const before = structuredClone(state.factions.senate);
  const allQuotes = state.armies.filter(unit => unit.owner === 'senate').map(unit => armyExpeditionSupply(state, unit));
  advanceExpeditionSupply(state);
  assert.equal(state.factions.senate.food, before.food - allQuotes.reduce((sum, item) => sum + (item.status === 'maritime_supply' ? item.food : 0), 0));
  assert.equal(state.factions.senate.treasury, before.treasury - allQuotes.reduce((sum, item) => sum + (item.status === 'maritime_supply' ? item.treasury : item.status === 'local_purchase' ? item.treasury : 0), 0));
  assert.equal(army.expeditionSupply.status, 'partial');
  assert.equal(upgradeSave(structuredClone(state)).armies.find(unit => unit.id === army.id).seaSupplyCargo.shipments[0].leg, 1);
  state.month++;
  advanceExpeditionSupply(state);
  assert.equal(army.expeditionSupply.status, 'partial');
  assert.equal(army.seaSupplyCargo.shipments[0].leg, 2);
  state.month++;
  advanceExpeditionSupply(state);
  assert.equal(army.expeditionSupply.status, 'maritime_supply');
  const africaGuard = state.armies.find(unit => unit.id === 'africa-guard');
  africaGuard.move = {to: 'sicilia', remaining: 1};
  assert.equal(armyExpeditionSupply(state, army).status, 'cut_off');
  africaGuard.move = null;
  state.regions.find(place => place.id === 'sicilia').owner = 'caesar';
  assert.equal(armyExpeditionSupply(state, army).status, 'cut_off');
});

test('a lost staging guard blocks paid cargo and the shipment is lost after three months', () => {
  const state = newGame('senate'), army = state.armies.find(unit => unit.id === 'pompey');
  army.region = 'africa';
  state.regions.find(place => place.id === 'africa').administrativeStatus = 'occupied';
  state.regions.find(place => place.id === 'sicilia').administrativeStatus = 'occupied';
  state.regions.find(place => place.id === 'hispaniaS').owner = 'caesar';
  const guard = {...army, id: 'cargo-guard', name: ['Port guard', '港口守军'], region: 'sicilia', men: 1500, move: null, siege: null};
  state.armies.push(guard);
  advanceExpeditionSupply(state);
  const foodAfterDispatch = state.factions.senate.food;
  assert.equal(army.seaSupplyCargo.shipments[0].leg, 1);
  assert.equal(validPlayableCampaign(state), true);
  guard.move = {to: 'italiaS', remaining: 1};
  guard.men = 0;
  for (let blocked = 1; blocked <= 2; blocked++) {
    state.month++;
    advanceExpeditionSupply(state);
    assert.equal(army.seaSupplyCargo.shipments[0].blockedMonths, blocked);
    assert.equal(army.expeditionSupply.status, 'cut_off');
  }
  const recovered = upgradeSave(structuredClone(state));
  const restoredGuard = recovered.armies.find(unit => unit.id === guard.id);
  restoredGuard.move = null; restoredGuard.men = 1500;
  recovered.month++;
  advanceExpeditionSupply(recovered);
  assert.equal(recovered.armies.find(unit => unit.id === army.id).expeditionSupply.status, 'maritime_supply');
  assert.equal(recovered.armies.find(unit => unit.id === army.id).seaSupplyCargo.lastLoss, undefined);
  state.month++;
  advanceExpeditionSupply(state);
  assert.equal(army.seaSupplyCargo.shipments.length, 0);
  assert.deepEqual(army.seaSupplyCargo.lastLoss, {food: 2, reason: 'route_cut', year: state.year, month: state.month});
  assert.equal(state.factions.senate.food, foodAfterDispatch, 'lost cargo is not refunded');
  assert.equal(validPlayableCampaign(upgradeSave(structuredClone(state))), true);
  const corrupted = structuredClone(state);
  corrupted.armies.find(unit => unit.id === army.id).seaSupplyCargo.stockFood = 101;
  assert.equal(validPlayableCampaign(corrupted), false);
  assert.throws(() => upgradeSave(structuredClone(corrupted)), /Invalid sea supply cargo/);
  assert.ok(startupDiagnostics(corrupted).warnings.some(item => item.code === 'invalid-sea-supply-cargo'));
});

test('player can fund a multi-month sea reserve, then pause new shipments without stopping cargo', () => {
  const state = newGame('senate'), army = state.armies.find(unit => unit.id === 'pompey');
  army.region = 'hispaniaS';state.regions.find(place => place.id === 'hispaniaS').administrativeStatus = 'occupied';
  state.regions.find(place => place.id === 'hispaniaN').owner = 'caesar';
  for (const id of ['sicilia','africa']) {
    state.regions.find(place => place.id === id).administrativeStatus = 'occupied';
    state.armies.push({...army,id:`reserve-guard-${id}`,region:id,men:1500,move:null,siege:null});
  }
  state.factions.senate.food=100;state.factions.senate.treasury=200;
  const quote = armyExpeditionSupply(state,army);
  assert.equal(quote.status,'maritime_supply');assert.equal(quote.seaRoute.length,4);
  assert.equal(setSeaSupplyPlan(state,army.id,3).ok,true);
  assert.equal(setSeaSupplyPlan(state,army.id,4).ok,false);
  for (const other of state.armies) if(other!==army) other.expeditionSupply={status:'full',strainMonths:0,year:state.year,month:state.month};
  const before={food:state.factions.senate.food,treasury:state.factions.senate.treasury};
  advanceExpeditionSupply(state);
  assert.equal(army.seaSupplyCargo.shipments.length,3);
  assert.equal(state.factions.senate.food,before.food-3*quote.food);
  assert.equal(state.factions.senate.treasury,before.treasury-3*quote.treasury);
  const diverted=structuredClone(state),divertedArmy=diverted.armies.find(unit=>unit.id==='pompey');
  divertedArmy.region='roma';
  assert.equal(validPlayableCampaign(diverted),true,'paid cargo can remain in transit until the next supply tick after a move');
  const restored=upgradeSave(diverted);restored.month++;
  advanceExpeditionSupply(restored);
  assert.equal(restored.armies.find(unit=>unit.id==='pompey').seaSupplyCargo.shipments.length,0);
  assert.equal(restored.armies.find(unit=>unit.id==='pompey').seaSupplyCargo.lastLoss.reason,'army_moved');
  assert.equal(restored.armies.find(unit=>unit.id==='pompey').seaSupplyCargo.lastLoss.food,3*quote.food);
  const paid={food:state.factions.senate.food,treasury:state.factions.senate.treasury};
  assert.equal(setSeaSupplyPlan(state,army.id,3,true).ok,true);
  for (let month=0;month<2;month++) {
    state.month++;
    for (const other of state.armies) if(other!==army) other.expeditionSupply={status:'full',strainMonths:0,year:state.year,month:state.month};
    advanceExpeditionSupply(state);
    assert.deepEqual({food:state.factions.senate.food,treasury:state.factions.senate.treasury},paid);
  }
  assert.equal(army.seaSupplyCargo.shipments.length,0);
  assert.equal(army.seaSupplyCargo.stockFood,quote.food*2);
  assert.equal(validPlayableCampaign(state),true);
  assert.equal(upgradeSave(structuredClone(state)).armies.find(unit=>unit.id==='pompey').seaSupplyPlan.paused,true);
  const corrupt=structuredClone(state);corrupt.armies.find(unit=>unit.id==='pompey').seaSupplyPlan.reserveMonths=99;
  assert.equal(validSeaSupplyPlan(corrupt.armies.find(unit=>unit.id==='pompey')),false);
  assert.equal(validPlayableCampaign(corrupt),false);
  assert.throws(()=>upgradeSave(corrupt),/Invalid sea supply plan/);
  assert.ok(startupDiagnostics(corrupt).warnings.some(item=>item.code==='invalid-sea-supply-plan'));
});

test('hard AI uses the same bounded reserve rule when it can fund a guarded long route', () => {
  const state=newGame('caesar'),army=state.armies.find(unit=>unit.id==='pompey');state.difficulty='hard';
  army.region='hispaniaS';state.regions.find(place=>place.id==='hispaniaS').administrativeStatus='occupied';
  state.regions.find(place=>place.id==='hispaniaN').owner='caesar';
  for(const id of ['sicilia','africa']){
    state.regions.find(place=>place.id===id).administrativeStatus='occupied';
    state.armies.push({...army,id:`ai-reserve-guard-${id}`,region:id,men:1500,move:null,siege:null});
  }
  state.factions.senate.food=100;state.factions.senate.treasury=200;
  const quote=armyExpeditionSupply(state,army);assert.equal(quote.status,'maritime_supply');
  for(const other of state.armies)if(other!==army)other.expeditionSupply={status:'full',strainMonths:0,year:state.year,month:state.month};
  const before=state.factions.senate.treasury;advanceExpeditionSupply(state);
  assert.deepEqual(army.seaSupplyPlan,{reserveMonths:2,paused:false});
  assert.equal(army.seaSupplyCargo.shipments.length,2);
  assert.equal(state.factions.senate.treasury,before-quote.treasury*2);
  assert.equal(validPlayableCampaign(state),true);
});

test('a strained field army takes longer to march and the preview matches its order', () => {
  const state = newGame('caesar'), army = state.armies.find(unit => unit.id === 'xiii');
  assert.equal(previewMarch(state, army.id, 'italiaN').months, 1);
  army.region = 'roma';
  const cutOff = previewMarch(state, army.id, 'italiaN');
  assert.equal(cutOff.supplyDelay, 2);
  assert.equal(cutOff.months, 3);
  assert.equal(moveArmy(state, army.id, 'italiaN').ok, true);
  assert.equal(army.move.remaining, cutOff.months);
  army.move = null;
  army.region = 'gaul'; army.men = 12000;
  state.regions.find(region => region.id === 'gaul').administrativeStatus = 'occupied';
  state.regions.find(region => region.id === 'narbo').administrativeStatus = 'occupied';
  assert.equal(armyExpeditionSupply(state, army).status, 'partial');
  assert.equal(previewMarch(state, army.id, 'narbo').supplyDelay, 1);
});

test('AI seeks an actual integrated relief point after prolonged supply strain', () => {
  const state = newGame('senate'), army = state.armies.find(unit => unit.id === 'xiii');
  army.region = 'italiaN';
  army.expeditionSupply = {status: 'partial', strainMonths: 1, year: -49, month: 1};
  const forward = state.regions.find(region => region.id === 'italiaN');
  forward.owner = 'caesar'; forward.administrativeStatus = 'occupied'; forward.supply = 2;
  state.world.imperium = {enabled: false};
  tick(state);
  assert.equal(army.expeditionSupply.status, 'partial');
  assert.equal(army.expeditionSupply.strainMonths, 2);
  assert.equal(army.move?.to, 'cisalpine');
  assert.equal(state.world.lastSupplyRecovery[army.id], state.year * 12 + state.month);
});

test('AI follows a controlled two-leg relief route and reevaluates the destination', () => {
  const state = newGame('senate'), army = state.armies.find(unit => unit.id === 'xiii');
  const gaul = state.regions.find(place => place.id === 'gaul');
  const narbo = state.regions.find(place => place.id === 'narbo');
  army.region = gaul.id;
  gaul.supply = 2;
  narbo.supply = 2;
  gaul.administrativeStatus = 'occupied';
  narbo.administrativeStatus = 'occupied';
  state.world.imperium = {enabled: false};
  tick(state);
  assert.equal(army.expeditionSupply.status, 'partial');
  assert.equal(army.move?.to, 'narbo');
  army.move.remaining = 1;
  tick(state);
  assert.equal(army.region, 'narbo');
  assert.equal(army.expeditionSupply.status, 'partial');
  assert.equal(army.move?.to, 'cisalpine');
});

test('hard AI can find a funded five-leg retreat from an isolated eastern army', () => {
  const state = newGame('caesar'), army = state.armies.find(unit => unit.id === 'pompey');
  state.difficulty = 'hard';
  state.month = 6;
  state.wars = [];
  state.world.imperium = {enabled: false};
  state.factions.senate.treasury = 500;
  state.regions.find(region => region.id === 'syria').owner = 'parthia';
  for (const id of ['parthia', 'armenia', 'anatolia', 'achaia', 'epirus', 'illyricum']) {
    const place = state.regions.find(region => region.id === id);
    place.owner = 'senate';
    place.administrativeStatus = 'occupied';
  }
  army.region = 'parthia';
  assert.equal(armyExpeditionSupply(state, army).status, 'cut_off');
  const standard = structuredClone(state);
  standard.difficulty = 'standard';
  tick(standard);
  assert.equal(standard.world.lastSupplyRecovery?.[army.id], undefined);
  tick(state);
  assert.equal(army.expeditionSupply.status, 'cut_off');
  assert.equal(army.move?.to, 'armenia');
  assert.equal(state.regions.find(place => place.id === army.move.to).owner, 'senate');
  assert.equal(upgradeSave(structuredClone(state)).armies.find(unit => unit.id === army.id).move.to, 'armenia');
  army.move.remaining = 1;
  tick(state);
  assert.equal(army.region, 'armenia');
  assert.equal(army.move?.to, 'anatolia');
});

test('AI relief route does not cross an uncontrolled theater', () => {
  const state = newGame('senate'), army = state.armies.find(unit => unit.id === 'xiii');
  army.region = 'gaul';
  state.regions.find(place => place.id === 'gaul').supply = 2;
  state.regions.find(place => place.id === 'gaul').administrativeStatus = 'occupied';
  state.regions.find(place => place.id === 'narbo').owner = 'senate';
  state.wars = [];
  state.world.imperium = {enabled: false};
  tick(state);
  assert.equal(army.expeditionSupply.status, 'cut_off');
  assert.equal(army.move?.to, undefined);
});

test('AI uses a paid sea link to leave a strained island garrison', () => {
  const state = newGame('caesar'), army = state.armies.find(unit => unit.id === 'pompey');
  army.region = 'sicilia';
  const island = state.regions.find(place => place.id === 'sicilia');
  island.supply = 1; island.administrativeStatus = 'occupied';
  state.world.imperium = {enabled: false}; state.wars = [];
  state.factions.senate.treasury = 500;
  tick(state);
  assert.equal(army.expeditionSupply.status, 'partial');
  const fare = previewMarch(state, army.id, 'africa').seaCost;
  const control = upgradeSave(JSON.parse(JSON.stringify(state)));
  control.world.lastSupplyRecovery = {[army.id]: 999999};
  tick(state); tick(control);
  assert.equal(army.move?.sea, true);
  assert.ok(['africa', 'italiaS'].includes(army.move.to));
  assert.equal(state.regions.find(place => place.id === army.move.to).owner, 'senate');
  assert.equal(control.factions.senate.treasury - state.factions.senate.treasury, fare);
});

test('AI does not order a sea relief trip it cannot pay for', () => {
  const state = newGame('caesar'), army = state.armies.find(unit => unit.id === 'pompey');
  army.region = 'sicilia';
  const island = state.regions.find(place => place.id === 'sicilia');
  island.supply = 1; island.administrativeStatus = 'occupied';
  state.world.imperium = {enabled: false}; state.wars = [];
  state.factions.senate.treasury = -100;
  tick(state); tick(state);
  assert.equal(army.expeditionSupply.status, 'partial');
  assert.equal(army.move, null);
});
