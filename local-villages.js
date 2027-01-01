import {localEntity, villageDevelopment} from './local-polities.js';
import {sendLetter} from './epistulae.js?v=world-main-merge-1';
import {localAdministrator, localAdministratorCandidates} from './office-system.js?v=world-main-merge-1';
import {CHARACTER_CATALOG} from './characters.js?v=world-main-merge-1';
import {nextVillageLeader} from './local-generation.js?v=world-main-merge-1';

const clamp = value => Math.max(0, Math.min(100, value));
// A household puts its own harvest and rents back into its dependent village.
// The surrounding province neither pays for nor owns the resulting works.
function householdPatron(state, site) {
  if (!site?.proceduralVillage || site.proceduralCityVillage || !site.sponsor || site.controller !== site.sponsor) return null;
  const chief = localEntity(state,site.sponsor);
  if (chief?.type !== 'strongman' || !chief.procedural || chief.theater !== site.theater ||
      chief.controller !== chief.id || chief.independentFactionId || chief.siege || site.siege ||
      state.world?.localRulers?.[chief.ruler?.id]?.alive === false) return null;
  return chief;
}

export function validEstateBudget(chief) {
  const b=chief?.lastEstateBudget;
  if (b===undefined) return true;
  if (!b || chief.type!=='strongman' || !chief.procedural || !Number.isInteger(b.year) ||
      ![3,6,9,12].includes(b.month) || !Number.isInteger(b.income) || b.income<0 || b.income>3) return false;
  if (b.kind===undefined) return b.spent===undefined && b.food===undefined;
  return typeof b.kind==='string' && Object.hasOwn(projects,b.kind) && b.kind!=='workshop' &&
    b.spent===projects[b.kind].treasury && b.food===projects[b.kind].food;
}

export function advanceHouseholdEstates(state) {
  if (state.dlc || ![3,6,9,12].includes(state.month)) return;
  for (const region of state.regions) for (const site of region.localEntities || []) {
    const chief = householdPatron(state,site), v = site.village;
    if (!chief || !v || chief.id === state.player || state.factions[chief.id]) continue;
    const prior = chief.lastEstateBudget;
    if (prior?.year === state.year && prior.month === state.month) continue;
    // Rents require functioning farms and a two-month civilian reserve. A
    // developed market contributes only with a road and actual market access.
    const producing = v.population >= 350 && v.security >= 45 && v.satisfaction >= 50 &&
      v.storedFood >= 2*v.foodNeed && v.foodProduction+v.irrigation+v.agriculture >= v.foodNeed;
    const rents = producing ? 1 + Number(v.population >= 600 && (v.agriculture || v.irrigation) > 0)
      + Number(v.market > 0 && v.road > 0 && v.marketAccess >= 70) : 0;
    const income = Math.min(rents,Math.max(0,Math.ceil(chief.population/100)-chief.treasury));
    chief.treasury += income;
    const budget = chief.lastEstateBudget = {year:state.year,month:state.month,income};
    if (v.project || chief.food < 6 || (chief.strategy < 3 && state.month !== 6)) continue;
    const plans = [];
    if (v.foodNeed > v.foodProduction + v.irrigation + v.agriculture) plans.push('agriculture');
    if (v.satisfaction < 55) plans.push('well','shrine');
    if (!v.irrigation && !v.agriculture && v.population >= 600) plans.push('irrigation');
    if (!v.wall && v.security < 60) plans.push('wall');
    if (!v.road) plans.push('road');
    if (v.road && !v.market) plans.push('market');
    if (!v.granary && v.foodNeed >= 4) plans.push('granary');
    for (const kind of plans) {
      const quote = villageProjectQuote(state,site.id,kind,chief.id);
      if (!quote.ok || chief.treasury < quote.treasury + 4) continue;
      const result = startVillageProject(state,site.id,kind,chief.id);
      if (result.ok) Object.assign(budget,{kind,spent:quote.treasury,food:quote.food});
      break;
    }
  }
}

function villageAuthority(state, entity, actor) {
  if(entity.controller!==actor)return false;
  if(entity.sponsor===actor && householdPatron(state,entity))return true;
  const region=state.regions.find(r=>r.id===entity.theater);
  if(region?.owner===actor)return true;
  const city=entity.proceduralCityVillage&&localEntity(state,entity.sponsor);
  return !!(city&&city.type==='city_state'&&city.theater===entity.theater&&city.id===actor&&city.controller===actor&&entity.legalSovereign===actor);
}
function villageBudget(state, entity, actor) {
  if (state.factions[actor]) return state.factions[actor];
  if (entity.sponsor===actor && !entity.proceduralCityVillage) return householdPatron(state,entity);
  const city = entity.proceduralCityVillage && entity.sponsor === actor && localEntity(state, actor);
  return city?.type === 'city_state' && city.controller === actor ? city : null;
}
function syncCityBudget(state, entity, actor) {
  if(!entity.proceduralCityVillage||state.localCampaign?.id!==actor)return;
  const city=localEntity(state,actor),faction=state.factions[actor];
  if(city&&faction){city.treasury=faction.treasury;city.food=faction.food}
}
function villageEvent(state, region, entity) {
  if (state.month !== 6 && state.month !== 12) return;
  const village = entity.village;
  if (village.lastEvent?.year === state.year && village.lastEvent.month === state.month) return;
  const options = [];
  if (village.storedFood >= village.foodNeed * 3 && village.satisfaction >= 45) options.push('harvest');
  if (state.factions[entity.proceduralCityVillage?entity.controller:region.owner]?.tax === 'high' && village.satisfaction <= 70) options.push('tax_complaint');
  if (village.market > 0 && village.marketAccess >= 60) options.push('merchants');
  if (village.shrine > 0 && village.storedFood >= village.foodNeed * 2) options.push('festival');
  if (village.road < 1 && village.security >= 40 && !village.localIssue) options.push('road_request');
  if (village.population >= 350 && village.satisfaction <= 55 && village.security <= 60 && !village.localIssue) options.push('family_dispute');
  if (village.population >= 300 && village.satisfaction >= 32 && village.security >= 30 && village.security <= 39 && !village.wall && !village.project && !village.localIssue) options.push('protection_request');
  if (village.population >= 500 && village.satisfaction >= 45 && village.satisfaction <= 75 && village.security >= 50 && (entity.resistance || 0) >= 40 && entity.legalSovereign !== entity.controller && ['occupied', 'administered'].includes(entity.administrativeStatus) && !village.localIssue) options.push('political_dispute');
  if (entity.proceduralIndependentVillage && Number.isInteger(village.leaderBornYear) && state.year - village.leaderBornYear >= 68 && !village.localIssue) options.push('leader_retirement');
  const appointmentCandidates = villageAuthority(state,entity,state.player) && village.population >= 900 && village.market && village.road && village.security >= 45 && village.satisfaction >= 45 && !village.localIssue && !localAdministrator(state, entity.id)
    ? localAdministratorCandidates(state, entity.id, state.player).sort((a, b) => state.world.characters[b].loyalty - state.world.characters[a].loyalty || a.localeCompare(b)) : [];
  if (appointmentCandidates.length) options.push('appointment_request');
  const choices = options.filter(kind => kind !== village.lastEvent?.kind || kind === 'leader_retirement' && village.lastEvent.year !== state.year);
  if (!choices.length) return;
  village.eventSeed = (Math.imul((village.eventSeed ?? ((entity.seed ?? 0) ^ 0x85ebca6b)) >>> 0, 1664525) + 1013904223) >>> 0;
  const kind = choices[village.eventSeed % choices.length];
  if (kind === 'harvest' || kind === 'festival') {village.storedFood--; village.satisfaction = clamp(village.satisfaction + (kind === 'harvest' ? 2 : 3));}
  if (kind === 'tax_complaint') {village.satisfaction = clamp(village.satisfaction - 2); village.localIssue = 'tax_complaint';}
  if (kind === 'merchants') {entity.treasury++; village.marketAccess = clamp(village.marketAccess + 1);}
  if (kind === 'road_request') village.localIssue = 'road_request';
  if (kind === 'family_dispute') {village.satisfaction = clamp(village.satisfaction - 3); village.security = clamp(village.security - 4); village.localIssue = 'family_dispute';}
  if (kind === 'protection_request') {village.satisfaction = clamp(village.satisfaction - 2); village.localIssue = 'protection_request';}
  if (kind === 'political_dispute') {village.satisfaction = clamp(village.satisfaction - 2); village.localIssue = 'political_dispute';}
  if (kind === 'leader_retirement') {
    village.formerLeader = [...village.leader];
    village.leader = nextVillageLeader(entity.theater, village.formerLeader, village.eventSeed);
    village.leaderBornYear = state.year - (42 + village.eventSeed % 12);
    village.leaderRetiredAt = {year: state.year, month: state.month};
    village.satisfaction = clamp(village.satisfaction - 1);
  }
  if (kind === 'appointment_request') village.localIssue = 'appointment_request';
  village.lastEvent = {kind, year: state.year, month: state.month};
  if (['road_request', 'tax_complaint', 'family_dispute', 'protection_request', 'appointment_request', 'political_dispute'].includes(kind) && villageAuthority(state,entity,state.player)) {
    const previous = village.lastPetitionAt;
    const now = state.year * 12 + state.month;
    if (!previous || now - (previous.year * 12 + previous.month) >= 12) {
      const road = kind === 'road_request', dispute = kind === 'family_dispute', protection = kind === 'protection_request', appointment = kind === 'appointment_request', political = kind === 'political_dispute';
      const candidateId = appointment ? appointmentCandidates[0] : null;
      const candidateName = CHARACTER_CATALOG[candidateId]?.name||state.world.dynasties?.catalog?.[candidateId]?.name;
      const sent = sendLetter(state, {senderInstitution:state.player,senderFaction:state.player,recipient:state.player,
        source:region.id,...(entity.proceduralCityVillage?{destination:region.id}:{}),category:'government',priority:'important',
        subject:road?[`Road petition from ${entity.name[0]}`,`${entity.name[1]}修路请愿`]:dispute?[`Family dispute in ${entity.name[0]}`,`${entity.name[1]}家族纠纷`]:protection?[`Protection petition from ${entity.name[0]}`,`${entity.name[1]}请求保护`]:appointment?[`Administrator petition from ${entity.name[0]}`,`${entity.name[1]}地方官任命请愿`]:political?[`Local council dispute in ${entity.name[0]}`,`${entity.name[1]}地方议事纠纷`]:[`Tax petition from ${entity.name[0]}`,`${entity.name[1]}税负请愿`],
        body:road?[`The residents ask for a road. Funding a three-month project costs 14 treasury and 2 food; it improves market access and regional supply.`,`村民请求修路。三个月工程需14国库、2粮食；完工后改善市场通达与战区补给。`]:dispute?[`Two households dispute local rights while satisfaction and security are low. Four treasury funds mediation by the village council; this improves satisfaction and security without changing legal title.`,`村中两户因地方权益发生纠纷，满意度和治安均偏低。支付四国库可由村社议事会调解，改善满意度与治安，不改变法理归属。`]:protection?[`Local security is weak and the settlement has no wall. Funding a four-month wall project costs 16 treasury, 2 food, 2 local timber and 1 local stone; completion raises security and organizes 30 local militia without changing legal title.`,`地方治安薄弱，村庄没有围墙。四个月筑墙工程需16国库、2粮食、当地2批木材和1批石材；完工提高治安并组织30名地方民兵，不改变法理归属。`]:appointment?[`The market village requests a resident administrator. ${candidateName[0]} is currently eligible in this region. Appointment costs 5 treasury and improves village security and satisfaction over time; eligibility will be checked again when you reply.`,`这个集市村庄请求派驻地方官。${candidateName[1]}目前符合本地任职条件。任命需5国库，之后逐步改善治安和满意度；回信时会重新核对资格。`]:political?[`The occupied village council disputes who may administer local affairs. Six treasury funds a witnessed assembly, easing local resistance and unrest. It does not transfer legal title or recognize annexation.`,`占领下的村社议事会对地方管理权发生争执。支付六国库召开见证议事会，可缓和地方抵抗与不满；不会转移法理归属或承认吞并。`]:[`The village asks for relief from high taxes. A local grant costs 5 treasury and improves satisfaction; it does not change the realm-wide tax policy.`,`村民请求缓解高税负。地方补助需5国库并提高满意度；不会改变全国税率。`],
        options:road?['fund_village_road','decline']:dispute?['mediate_village_dispute','decline']:protection?['fund_village_wall','decline']:appointment?['appoint_village_official','decline']:political?['fund_village_assembly','decline']:['relieve_village_tax','decline'],
        context:{kind:'village_petition',villageId:entity.id,issue:kind,region:region.id,...(candidateId?{candidateId}:{})}});
      if (sent.ok) {const official=localAdministrator(state,entity.id);sent.letter.senderName=[...(CHARACTER_CATALOG[official]?.name||village.leader)]; village.lastPetitionAt={year:state.year,month:state.month};}
    }
  }
  return kind;
}
const projects = Object.freeze({
  granary: {treasury: 8, food: 2, months: 2},
  irrigation: {treasury: 10, food: 2, months: 3},
  market: {treasury: 12, food: 2, months: 3},
  well: {treasury: 7, food: 1, months: 2},
  road: {treasury: 14, food: 2, months: 3},
  wall: {treasury: 16, food: 2, months: 4, materials: {timber: 2, stone: 1}},
  shrine: {treasury: 9, food: 1, months: 2},
  agriculture: {treasury: 12, food: 2, months: 3},
  workshop: {treasury: 18, food: 2, months: 4, materials: {timber: 2, iron: 1}}
});

export function validVillageProjectMaterials(project) {
  if (project?.materials === undefined) return project?.kind !== 'workshop'; // Older wall projects predate material-backed construction.
  const expected = projects[project.kind]?.materials || {}, actual = project.materials;
  return !!projects[project.kind] && actual && typeof actual === 'object' && !Array.isArray(actual)
    && Object.keys(actual).length === Object.keys(expected).length
    && Object.entries(expected).every(([good, amount]) => actual[good] === amount);
}

export function migrateVillageRecords(state) {
  const retired = new Set();
  for (const region of state.regions || []) for (const entity of region.localEntities || []) {
    if (entity.type !== 'village' || !entity.village) continue;
    for (const kind of ['market', 'well', 'road', 'wall', 'shrine', 'agriculture', 'workshop']) entity.village[kind] ??= 0;
    entity.village.marketAccess ??= 50;
    if (entity.proceduralIndependentVillage) entity.village.leaderBornYear ??= -49 - (50 + ((entity.seed >>> 0) % 18));
    if (typeof entity.controller === 'string' && entity.controller.endsWith('_claimant') && !state.factions?.[entity.controller])
      retired.add(entity.controller);
  }
  // Earlier campaigns could be saved between a late settlement and the
  // next harvest. Repair only a recorded, concluded claimant dispute.
  for (const command of retired) {
    const parent = command.slice(0, -'_claimant'.length);
    if (state.factions?.[parent] && !state.world?.disputes?.[parent]?.war &&
        state.world?.disputeHistory?.some(d => d.faction === parent &&
          ['civil_war_victory', 'civil_war_defeat', 'negotiated_settlement'].includes(d.outcome)))
      retireVillageCommand(state, command, parent);
  }
  return state;
}

export function villageProjectQuote(state, id, kind, actor = state.player) {
  const entity = localEntity(state, id), village = entity?.village, plan = projects[kind];
  if (entity?.type !== 'village' || !village || !plan) return {ok: false, reason: 'unavailable'};
  if (!villageAuthority(state,entity,actor)) return {ok: false, reason: 'control'};
  if (village.project) return {ok: false, reason: 'busy'};
  if (village[kind] >= (['granary', 'irrigation', 'agriculture'].includes(kind) ? 2 : 1)) return {ok: false, reason: 'maximum'};
  if (village.satisfaction < 30 || village.security < 30) return {ok: false, reason: 'unrest'};
  if (kind === 'workshop' && (village.population < 700 || !village.market || !village.road)) return {ok: false, reason: 'development'};
  const budget = villageBudget(state,entity,actor);
  if (!budget || budget.treasury < plan.treasury || budget.food < plan.food) return {ok: false, reason: 'resources'};
  const stock = state.markets?.regions?.[entity.theater]?.goods;
  const missingMaterials = Object.entries(plan.materials || {}).filter(([good, amount]) => !Number.isFinite(stock?.[good]?.stock) || stock[good].stock < amount);
  if (missingMaterials.length) return {ok: false, reason: 'materials', materials: {...plan.materials}, missingMaterials: missingMaterials.map(([good]) => good)};
  return {ok: true, ...plan, kind};
}

export function startVillageProject(state, id, kind, actor = state.player) {
  const quote = villageProjectQuote(state, id, kind, actor);
  if (!quote.ok) return quote;
  const entity = localEntity(state, id), village = entity.village, budget = villageBudget(state,entity,actor);
  budget.treasury -= quote.treasury;
  budget.food -= quote.food;
  syncCityBudget(state,entity,actor);
  for (const [good, amount] of Object.entries(quote.materials || {})) {
    const item = state.markets.regions[localEntity(state, id).theater].goods[good];
    item.stock -= amount;
    item.usedForConstruction = (item.usedForConstruction || 0) + amount;
  }
  village.project = {kind, actor, remaining: quote.months, ...(quote.materials ? {materials: {...quote.materials}} : {})};
  return quote;
}

// Each court considers its own controlled villages and pays the same project
// quote as the player. A half-yearly decision selects at most one project.
export function chooseAIVillageProject(state, actor) {
  const faction = state.factions[actor] || localEntity(state,actor);
  if (!faction || faction.treasury < 20 || faction.food < 8) return null;
  const atWar = state.wars.some(war => war.includes(actor));
  const candidates = [];
  for (const region of state.regions) for (const entity of region.localEntities || []) {
    if (entity.type !== 'village' || !entity.village || !villageAuthority(state,entity,actor)) continue;
    const v = entity.village;
    const shortage = Math.max(0, v.foodNeed - v.foodProduction - v.irrigation - v.agriculture);
    // The February/August works review falls outside the dry months.
    // Carry the last paid relief receipt into the next investment decision.
    const cart=region.localEntities.find(t=>t.type==='provincial_town'&&t.controller===actor)?.grainCart;
    const age=cart&&(state.year-cart.year)*12+state.month-cart.month;
    // A small top-up is cheaper than new canals. Prioritize a village
    // that needed a full month's ration or still cannot cover one month.
    const exposed=cart?.villageId===entity.id&&cart.actor===actor&&age>=0&&age<6&&
      (cart.food>=v.foodNeed||v.storedFood<v.foodNeed);
    const plans = [
      ['agriculture', shortage ? 100 + shortage * 10 : 0],
      ['irrigation', shortage ? 95 + shortage * 10 : exposed ? 100 : 0],
      ['road', v.localIssue === 'road_request' ? 95 : !v.road && (v.marketAccess < 65 || v.market) ? 60 : 0],
      ['wall', v.localIssue === 'protection_request' ? 105 : atWar && v.security < 60 ? 85 : 0],
      ['well', v.satisfaction < 50 ? 80 : 0],
      ['granary', !v.granary && v.population >= 600 ? 70 : 0],
      ['market', !v.market && v.road && v.population >= 650 ? 55 : 0],
      ['workshop', atWar && v.market && v.road && (state.markets?.regions?.[region.id]?.goods?.weapons?.stock ?? Infinity) < 3 ? 75 : 0],
      ['shrine', !v.shrine && v.satisfaction < 65 ? 50 : 0]
    ];
    for (const [kind, priority] of plans) if (priority && villageProjectQuote(state, entity.id, kind, actor).ok) candidates.push({id: entity.id, kind, priority});
  }
  candidates.sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id) || a.kind.localeCompare(b.kind));
  return candidates[0] || null;
}

// City courts govern dependent villages with their own finite treasury and food.
// Easier courts deliberate less often; all difficulty levels react to shortages.
export function advanceAICityHinterlands(state) {
  if (state.dlc) return;
  const interval = ['hard','expert'].includes(state.difficulty) ? 6 : 12;
  for (const region of state.regions) for (const city of region.localEntities || []) {
    if (city.type !== 'city_state' || city.controller !== city.id || city.id === state.player || state.factions[city.id]) continue;
    if (state.month % interval === 2) {
      const project = chooseAIVillageProject(state,city.id);
      if (project) startVillageProject(state,project.id,project.kind,city.id);
    }
    if (city.food >= Math.max(8,Math.ceil(city.population/3000)+2) || state.month % (interval / 2) !== 2) continue;
    const supplies=(region.localEntities||[]).filter(site=>site.proceduralCityVillage&&site.sponsor===city.id)
      .map(site=>({site,quote:villageFoodQuote(state,site.id,city.id)})).filter(item=>item.quote.ok)
      .sort((a,b)=>b.quote.food-a.quote.food||a.site.id.localeCompare(b.site.id));
    if (supplies[0]) takeVillageFood(state,supplies[0].site.id,city.id);
  }
}

// A regional dry spring is fixed by the opening and the crop year. Reading
// a forecast must neither reroll the weather nor advance the battle stream.
export function farmYield(state, region, site, month=state.month) {
  const v=site.village, works=v.irrigation+v.agriculture;
  if (!site.proceduralIndependentVillage || month<3 || month>7 ||
      !region.localEntities.some(e=>e.type==='provincial_town')) return v.foodProduction+works;
  let n=state.world?.localGeneration?.seed??site.seed;
  for (const c of region.id) n=Math.imul(n^c.charCodeAt(0),16777619);
  n=Math.imul(n^state.year,0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b)>>>0;
  // Fields and canals keep producing even when rain-fed output fails.
  if (n>=0x40000000) return v.foodProduction+works;
  return Math.min(v.foodProduction,n<0x20000000 ? 0 : 1)+works;
}

const civicReserve=town=>Math.max(4,Math.ceil(town.population/1000));

// After consumption the council can buy a small autumn surplus. The
// village keeps two months of food. No national food or taxes are created.
function buyHarvest(state,region,site) {
  if (state.month!==10 || !site.proceduralIndependentVillage || site.siege ||
      !villageAuthority(state,site,region.owner)) return;
  const town=region.localEntities.find(e=>e.type==='provincial_town'&&e.controller===region.owner);
  if (!town || town.siege || town.resistance>=60 || !['integrated','administered'].includes(town.administrativeStatus) ||
      town.lastGrainPurchase===state.year || town.grainCart?.year===state.year&&town.grainCart.month===state.month) return;
  const v=site.village;
  const food=Math.min(3,v.storedFood-2*v.foodNeed,civicReserve(town)+8-town.food,town.treasury-4);
  if (!Number.isSafeInteger(food)||food<=0||!Number.isSafeInteger(site.treasury)) return;
  v.storedFood-=food;
  town.food+=food;
  town.treasury-=food;
  site.treasury+=food;
  town.lastGrainPurchase=state.year;
}

// A provincial granary can send one paid cart a month. This moves finite
// stores between two sites, without drawing from or crediting national food.
export function townGrainQuote(state, townId, villageId, actor=state.player) {
  const town=localEntity(state,townId), target=localEntity(state,villageId), v=target?.village;
  if (town?.type!=='provincial_town'||target?.type!=='village'||!v||town.theater!==target.theater)
    return {ok:false,reason:'unavailable'};
  const host=state.regions.find(r=>r.id===town.theater);
  if (!state.factions[actor]||host?.owner!==actor||town.controller!==actor||!villageAuthority(state,target,actor)
    || !['integrated','administered'].includes(town.administrativeStatus)||town.resistance>=60||town.siege||target.siege)
    return {ok:false,reason:'control'};
  if (town.grainCart?.year===state.year&&town.grainCart.month===state.month) return {ok:false,reason:'dispatched'};
  const reserve=civicReserve(town);
  const need=Math.min(12+8*v.granary,2*v.foodNeed)-v.storedFood;
  if (need<=0) return {ok:false,reason:'supplied'};
  const food=Math.min(4,need,town.food-reserve);
  if (!Number.isSafeInteger(food)||food<1||!(state.factions[actor].treasury>=1)) return {ok:false,reason:'resources'};
  return {ok:true,food,treasury:1};
}

export function sendTownGrain(state, townId, villageId, actor=state.player) {
  const quote=townGrainQuote(state,townId,villageId,actor);
  if (!quote.ok) return quote;
  const town=localEntity(state,townId), village=localEntity(state,villageId).village;
  state.factions[actor].treasury-=quote.treasury;
  town.food-=quote.food;
  village.storedFood+=quote.food;
  if (village.localIssue==='shortage'&&village.storedFood>=village.foodNeed) village.localIssue=null;
  town.grainCart={year:state.year,month:state.month,actor,villageId,food:quote.food};
  return quote;
}

export function relieveAIVillages(state,actor,{autoplayPlayer=false}={}) {
  const court=state.factions[actor];
  if (!court || actor===state.player&&!autoplayPlayer || court.treasury<10) return;
  const needs=[];
  for (const region of state.regions) {
    if (region.owner!==actor) continue;
    const town=region.localEntities?.find(e=>e.type==='provincial_town'&&e.controller===actor);
    if (!town) continue;
    if (town.grainCart?.actor===actor && town.grainCart.year===state.year && town.grainCart.month===state.month) return;
    for (const site of region.localEntities) {
      const v=site.village;
      if (!v || site.controller!==actor || v.storedFood>=2*v.foodNeed) continue;
      const monthly=Math.max(2,Math.ceil(v.population/350));
      const projected=v.storedFood+farmYield(state,region,site,state.month%12+1)-monthly;
      if (v.storedFood>=monthly && projected>=monthly) continue;
      const quote=townGrainQuote(state,town.id,site.id,actor);
      if (!quote.ok) continue;
      const cover=Math.min(v.storedFood,projected)/monthly;
      needs.push({town,site,cover});
    }
  }
  // Spend one courier fee on the least secure supply first.
  needs.sort((a,b)=>a.cover-b.cover||a.site.village.satisfaction-b.site.village.satisfaction||a.site.id.localeCompare(b.site.id));
  const first=needs[0];
  if (first) sendTownGrain(state,first.town.id,first.site.id,actor);
}

export function villageFoodQuote(state, id, actor = state.player, {emergency = false, fieldDemand} = {}) {
  const entity = localEntity(state, id), village = entity?.village;
  if (entity?.type !== 'village' || !village) return {ok: false, reason: 'unavailable'};
  if (!villageAuthority(state,entity,actor)) return {ok: false, reason: 'control'};
  const reserve = Math.max(village.foodNeed, Math.ceil(village.population / 350)) * 2;
  const development=villageDevelopment(village);
  const field = fieldDemand !== undefined;
  if (field && (emergency || !Number.isSafeInteger(fieldDemand) || fieldDemand < 1)) return {ok: false, reason: 'unavailable'};
  const budget=villageBudget(state,entity,actor);
  const price = village.market > 0 ? 1 : 2;
  const limit = development.tradingPost ? 5 : development.marketTown ? 4 : village.marketAccess >= 70 ? 3 : 2;
  const available = Math.min(limit, Math.max(0, village.storedFood - reserve));
  if (field && available && !(budget?.treasury >= price)) return {ok: false, reason: 'resources'};
  const food = emergency ? 2 : field && available ? Math.min(available, fieldDemand, Math.floor(budget.treasury / price)) : available;
  if (food < 1 || village.storedFood < food) return {ok: false, reason: 'local_need'};
  const treasury = emergency ? 0 : food * price;
  if (!budget || !emergency && budget.treasury < treasury) return {ok: false, reason: 'resources'};
  return {ok: true, food, treasury, emergency};
}

export function takeVillageFood(state, id, actor = state.player, options = {}) {
  const quote = villageFoodQuote(state, id, actor, options);
  if (!quote.ok) return quote;
  const entity = localEntity(state, id), village = entity.village;
  village.storedFood -= quote.food;
  const budget=villageBudget(state,entity,actor);
  budget.treasury -= quote.treasury;
  // Field contracts feed the soldiers directly. National and city stores
  // never receive a second copy of the ration.
  if (options.fieldDemand === undefined) budget.food += quote.food;
  syncCityBudget(state,entity,actor);
  if (quote.emergency) {
    village.satisfaction = clamp(village.satisfaction - 18);
    village.security = clamp(village.security - 4);
    const region = state.regions.find(r => r.id === entity.theater);
    if(entity.proceduralCityVillage&&state.factions[actor])state.factions[actor].stability=clamp(state.factions[actor].stability-3);
    else region.loyalty = clamp(region.loyalty - 3);
    village.localIssue = 'requisition';
  } else village.satisfaction = clamp(village.satisfaction + 1);
  return quote;
}

function changeVillageControl(state, entity, controller) {
  const village = entity.village;
  const occupationShock = Math.max(4, 10 - village.wall * 3 - (villageDevelopment(village).fortified ? 3 : 0));
  entity.controller = controller;
  entity.militaryOccupier = controller === entity.legalSovereign ? null : controller;
  entity.administrativeStatus = controller !== entity.legalSovereign ? 'occupied'
    : entity.proceduralCityVillage ? 'local_dependency' : 'integrated';
  village.project = null;
  if (state.world?.localAdministrators) delete state.world.localAdministrators[entity.id];
  village.satisfaction = clamp(village.satisfaction - occupationShock);
  village.security = clamp(village.security - occupationShock);
  village.localIssue = 'occupation';
}

// A treaty settles the host's directly administered farms on ratification.
// Client settlements and third-party occupations require separate authority.
export function restoreHostVillages(state, region, formerHost) {
  for (const entity of region.localEntities || []) {
    if (entity.type !== 'village' || !entity.village || entity.sponsor || entity.controller !== formerHost) continue;
    changeVillageControl(state, entity, region.owner);
  }
}

// A temporary command may disappear after this month's village tick.
// Settle its holdings now, without another harvest or a second project tick.
export function retireVillageCommand(state, retired, successor) {
  if (!retired || !state.factions[successor] || retired === successor) return;
  for (const region of state.regions) for (const entity of region.localEntities || []) {
    if (entity.type !== 'village' || !entity.village) continue;
    if (entity.lastHostOwner === retired) entity.lastHostOwner = region.owner;
    if (entity.legalSovereign === retired) entity.legalSovereign = successor;
    if (entity.controller !== retired) continue;
    const patron = entity.sponsor && region.localEntities.find(site => site.id === entity.sponsor);
    // An independent village follows the actual host, even if a third
    // party conquered it. A city dependency stays with its own council.
    const controller = entity.proceduralCityVillage && patron ? patron.controller : region.owner;
    changeVillageControl(state, entity, controller === retired ? successor : controller);
    if (patron) entity.lastPatronController = patron.controller;
  }
}

// Control can change after the village economy has already advanced this month.
// Reconcile ownership without advancing projects, population or food a second time.
export function reconcileCityHinterlands(state) {
  if (state.dlc) return;
  for (const region of state.regions) for (const entity of region.localEntities || []) {
    if (!entity.proceduralCityVillage || !entity.village) continue;
    const patron = region.localEntities.find(site => site.id === entity.sponsor && site.type === 'city_state');
    if (!patron) continue;
    const previous = entity.lastPatronController;
    entity.lastHostOwner = region.owner;
    entity.lastPatronController = patron.controller;
    if (previous === patron.controller || entity.controller !== previous) continue;

    changeVillageControl(state, entity, patron.controller);
  }
}

export function advanceVillages(state) {
  if (state.dlc) return;
  reconcileCityHinterlands(state);
  const reports=[];
  for (const region of state.regions) for (const entity of region.localEntities || []) {
    if (entity.type !== 'village' || !entity.village) continue;
    const village = entity.village;
    const patron=entity.sponsor&&!entity.proceduralCityVillage?localEntity(state,entity.sponsor):null;
    const hostChanged=!!entity.sponsor&&!entity.proceduralCityVillage&&entity.lastHostOwner!==region.owner;
    const patronChanged=!!patron&&entity.lastPatronController!==patron.controller;
    if(entity.sponsor&&!entity.proceduralCityVillage){entity.lastHostOwner=region.owner;entity.lastPatronController=patron?.controller??entity.lastPatronController}
    if (!entity.proceduralCityVillage&&(hostChanged||patronChanged||!entity.sponsor&&entity.controller !== region.owner)&&state.factions[region.owner]) {
      const occupier=hostChanged||!entity.sponsor?region.owner:patron.controller;
      changeVillageControl(state, entity, occupier);
    }
    if (village.project) {
      village.project.remaining--;
      if (village.project.remaining <= 0) {
        const completed = village.project.kind;
        village[completed]++;
        if (completed === 'market') village.marketAccess = clamp(village.marketAccess + 20);
        if (completed === 'road') { village.marketAccess = clamp(village.marketAccess + 15); region.supply++; if (village.localIssue === 'road_request') village.localIssue = null; }
        if (completed === 'well') village.satisfaction = clamp(village.satisfaction + 6);
        if (completed === 'wall') { village.security = clamp(village.security + 12); entity.militia += 30; if (village.localIssue === 'protection_request') village.localIssue = null; }
        if (completed === 'shrine') village.satisfaction = clamp(village.satisfaction + 5);
        if (completed === 'workshop') state.markets.regions[region.id].goods.weapons.production++;
        village.satisfaction = clamp(village.satisfaction + 4);
        village.project = null;
      }
    }
    village.foodNeed = Math.max(2, Math.ceil(village.population / 350));
    const production = farmYield(state,region,entity,state.month);
    if (state.month===3 && production<village.foodProduction+village.irrigation+village.agriculture &&
        villageAuthority(state,entity,state.player)) {
      state.log.unshift({year:state.year,month:state.month,
        en:`${entity.name[0]} expects a dry season through July. Monthly grain: ${production} produced, ${village.foodNeed} needed. Check the town granary.`,
        zh:`${entity.name[1]}预计旱情持续至七月，每月产粮 ${production}，需粮 ${village.foodNeed}。可查看同区城仓，酌情拨粮。`});
    }
    const capacity = 12 + village.granary * 8;
    village.storedFood = Math.min(capacity, village.storedFood + production) - village.foodNeed;
    if (village.storedFood < 0) {
      village.storedFood = 0;
      village.population = Math.max(0, village.population - 2);
      village.satisfaction = clamp(village.satisfaction - 6);
      village.security = clamp(village.security - 2);
      village.localIssue = 'shortage';
    } else if (production > village.foodNeed && village.storedFood >= village.foodNeed * 2 && village.satisfaction >= 60) {
      if (state.month % 3 === 0) village.population += 1 + (village.granary > 0 && village.irrigation > 0 ? 1 : 0) + (village.well > 0 ? 1 : 0);
      if (village.localIssue === 'shortage') village.localIssue = null;
    }
    if (village.localIssue==='shortage' && village.storedFood>=village.foodNeed && production>=village.foodNeed &&
        entity.proceduralIndependentVillage && region.localEntities.some(e=>e.type==='provincial_town'))
      village.localIssue=null;
    if (state.month % 3 === 0 && village.storedFood >= village.foodNeed * 2 && village.localIssue === 'requisition') {
      village.satisfaction = clamp(village.satisfaction + 1);
      if (village.satisfaction >= 60) village.localIssue = null;
    }
    if (state.month % 3 === 0 && village.localIssue === 'tax_complaint' && state.factions[entity.proceduralCityVillage?entity.controller:region.owner]?.tax !== 'high') {
      village.satisfaction = clamp(village.satisfaction + 1);
      if (village.satisfaction >= 65) village.localIssue = null;
    }
    if (state.month % 3 === 0 && village.shrine > 0 && village.storedFood >= village.foodNeed * 2) village.satisfaction = clamp(village.satisfaction + 1);
    if (state.month % 3 === 0 && localAdministrator(state, entity.id)) {
      village.security = clamp(village.security + 2);
      village.satisfaction = clamp(village.satisfaction + 1);
      if (village.localIssue === 'occupation' && village.security >= 60 && village.satisfaction >= 60) village.localIssue = null;
    }
    if (state.month % 3 === 0 && village.localIssue === 'family_dispute' && village.security >= 60 && village.satisfaction >= 60) village.localIssue = null;
    if (state.month % 3 === 0 && village.localIssue === 'protection_request' && (village.wall || village.security >= 55)) village.localIssue = null;
    const appointmentReady=entity.proceduralCityVillage?villageAuthority(state,entity,entity.controller)&&village.population>=900&&village.market&&village.road:entity.foothold?.owner===entity.controller&&(entity.foothold?.level||0)>=1;
    if (village.localIssue === 'appointment_request' && (localAdministrator(state, entity.id) || !appointmentReady)) village.localIssue = null;
    if (village.localIssue === 'political_dispute' && ((entity.resistance || 0) <= 25 || entity.legalSovereign === entity.controller || !['occupied', 'administered'].includes(entity.administrativeStatus))) village.localIssue = null;
    buyHarvest(state,region,entity);
    const event=villageEvent(state, region, entity);
    if (event && !['tax_complaint','road_request','family_dispute','protection_request','appointment_request','political_dispute'].includes(event) && villageAuthority(state,entity,state.player)) reports.push({name:entity.name,kind:event,officialName:CHARACTER_CATALOG[localAdministrator(state,entity.id)]?.name||null,leaderName:event==='leader_retirement'?village.leader:null});
  }
  if(reports.length){
    const en={harvest:'harvest gathering',merchants:'merchant arrival',festival:'community festival',leader_retirement:'elder retirement'};
    const zh={harvest:'丰收聚会',merchants:'商人抵达',festival:'社区节庆',leader_retirement:'村长退休'};
    const cityHome=state.localCampaign?.id===state.player?localEntity(state,state.player)?.theater:null;
    const sent=sendLetter(state,{senderInstitution:state.player,senderFaction:state.player,recipient:state.player,category:'government',priority:'routine',
      ...(cityHome?{source:cityHome,destination:cityHome}:{}),
      subject:['Village developments','村落近况'],
      body:[`Local reports for this half-year: ${reports.map(item=>`${item.name[0]} — ${en[item.kind]}${item.leaderName?`; ${item.leaderName[0]} now chairs the village`:''}${item.officialName?` (reported by ${item.officialName[0]})`:''}`).join('; ')}.`,`本半年村落近况：${reports.map(item=>`${item.name[1]}——${zh[item.kind]}${item.leaderName?`；${item.leaderName[1]}接任`:''}${item.officialName?`（${item.officialName[1]}呈报）`:''}`).join('；')}。`],
      options:['acknowledge'],context:{kind:'village_digest',year:state.year,month:state.month,sites:reports.map(item=>item.name[0])}});
    if(sent.ok&&reports.length===1&&reports[0].officialName)sent.letter.senderName=[...reports[0].officialName];
  }
}
