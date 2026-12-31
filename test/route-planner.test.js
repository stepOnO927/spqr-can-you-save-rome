import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave,startExpedition,previewMarch,previewRoute,issueRouteOrder} from '../engine.js';
import {observeControl} from '../control-intelligence.js';
import {focusState} from '../national-focus.js';
import {proposeAgreement} from '../agreements.js';
import {planRoutes} from '../route-planner.js';
import {estimateMarchEdge,MARCH_CONFIG} from '../march-geography.js';

test('a summer march can reach the Armenian pass in winter while the alternative stays open',()=>{
 const s=newGame('caesar');s.month=7;
 const a=s.armies.find(a=>a.id==='xiii');a.region='syria';
 Object.assign(s.regions.find(r=>r.id==='syria'),{owner:'caesar',legalSovereign:'caesar',administrativeStatus:'integrated'});
 s.wars.push(['caesar','armenia'],['caesar','parthia']);observeControl(s);
 const plan=planRoutes(s,a.id,'armenia');
 const pass=plan.routes.find(r=>r.nodes.join('/')==='syria/parthia/armenia');
 assert.equal(pass.status,'blocked');
 assert.notEqual(plan.recommended.status,'blocked');
 assert.ok(pass.brief.risk.some(r=>r.kind==='season_blocked'&&r.theater==='armenia'));
 assert.equal(startExpedition(s,a.id,pass.nodes).ok,false);
 assert.equal(previewRoute(s,a.id,['parthia','armenia']).segments?.some(e=>e.from==='parthia'&&e.to==='armenia')??false,false);
 s.month=12;
 assert.equal(previewRoute(s,a.id,['parthia','armenia']).segments.at(-1).from,'parthia');
});

test('the eastern detour needs passage through arrival, even over a year boundary',()=>{
 const s=newGame('caesar');s.wars=[];s.month=12;
 const unit=s.armies.find(a=>a.id==='xiii');unit.region='syria';
 Object.assign(s.regions.find(r=>r.id==='syria'),{owner:'caesar',legalSovereign:'caesar',administrativeStatus:'integrated'});
 observeControl(s);
 let permit;
 for(const [host,theaters] of [['senate',['anatolia']],['armenia',['armenia']],['parthia',['parthia','media']]]){
  s.relations[['caesar',host].sort().join(':')]=70;
  const grant=proposeAgreement(s,'caesar',host,'military_access',{access:{permittedParty:'caesar',permittedTerritories:theaters}});
  assert.ok(grant.ok);
  if(host==='armenia')permit=grant.agreement;
 }
 const routes=state=>planRoutes(state,unit.id,'media');
 const detour=state=>routes(state).routes.find(r=>r.nodes.join('/')==='syria/anatolia/armenia/parthia/media');
 const initial=detour(s),[first,second]=initial.legs,months=first.months+second.months;
 assert.equal(first.months,previewMarch(s,unit.id,'anatolia').months);
 assert.equal(initial.legs.reduce((n,l)=>n+l.months,0),initial.months);
 const date=s.year*12+s.month+months;
 permit.expiresAt=date;
 const before=structuredClone(s),late=detour(s);
 assert.equal(late.status,'expiring');
 assert.equal(late.legs[1].status,'expiring');
 const warning=late.brief.risk.find(r=>r.kind==='expiring');
 assert.equal(warning.theater,'armenia');
 assert.equal(warning.arrivalYear*12+warning.arrivalMonth,date);
 assert.ok(warning.arrivalYear>s.year);
 assert.equal(startExpedition(s,unit.id,late.nodes).ok,false);
 assert.deepEqual(s,before,'no funds spent or orders changed while comparing or rejecting the detour');
 assert.deepEqual(routes(s).recommended.nodes,['syria','parthia','media']);
 assert.equal(detour(upgradeSave(structuredClone(s))).status,'expiring');
 permit.expiresAt++;
 assert.equal(detour(s).status,'treaty');
 assert.ok(startExpedition(s,unit.id,late.nodes).ok);
});

test('a separate subject right keeps a corridor open after passage expires',()=>{
 const s=newGame('senate');s.relations['egypt:senate']=70;
 const a=s.armies.find(a=>a.id==='pompey');a.region='syria';
 const client=proposeAgreement(s,'senate','egypt','client_kingdom').agreement;
 const passage=proposeAgreement(s,'senate','egypt','military_access').agreement;
 const route=()=>planRoutes(s,a.id,'egypt').recommended;
 passage.expiresAt=s.year*12+s.month+1;
 assert.equal(route().status,'treaty');
 assert.ok(previewRoute(s,a.id,['egypt']).ok);
 a.expeditionSupply={year:s.year,month:s.month,status:'partial'};
 const eta=previewMarch(s,a.id,'egypt').months;
 assert.equal(route().months,eta);
 assert.equal(previewRoute(s,a.id,['egypt']).months,eta);
 client.expiresAt=s.year*12+s.month+eta;
 assert.equal(route().status,'expiring');
 assert.equal(previewRoute(s,a.id,['egypt']).ok,false);
 client.expiresAt=passage.expiresAt;
 assert.equal(route().status,'expiring');
 assert.equal(issueRouteOrder(s,a.id,['egypt']).ok,false);
 assert.ok(!a.move);
});

test('Han frontier fees are reserved once and underfunded crossings cannot be recommended as funded',()=>{
 const s=newGame('han'),id='hanHexiGarrison',to='shanshanOasis';
 s.wars.push(['han','shanshan']);
 const route=()=>planRoutes(s,id,to).recommended;
 const f=s.factions.han;f.food=7;f.treasury=6;
 assert.equal(route().status,'requires_stores');
 assert.equal(startExpedition(s,id,route().nodes).ok,false);
 f.food=8;f.treasury=5;
 assert.equal(route().status,'requires_transport');
 f.treasury=6;
 const funded=route();
 assert.deepEqual(funded.frontierCost,previewRoute(s,id,[to]).frontierCost);
 assert.deepEqual(funded.frontierCost,{food:8,treasury:6});
 assert.equal(funded.months,previewMarch(s,id,to).months);
 assert.ok(startExpedition(s,id,funded.nodes).ok);
 assert.deepEqual([f.food,f.treasury],[0,0]);
});

test('an active sea transport modifier changes the affordable route and actual payment together',()=>{
 const s=newGame('caesar'),a=s.armies.find(a=>a.id==='xiii');
 a.region='italiaS';s.factions.caesar.treasury=6;
 const direct=()=>planRoutes(s,a.id,'sicilia').routes.find(r=>r.nodes.length===2);
 assert.equal(direct().status,'requires_transport');
 focusState(s,'caesar').modifiers.seaCost=-2;
 assert.equal(direct().seaCost,6);
 assert.equal(previewMarch(s,a.id,'sicilia').seaCost,6);
 assert.ok(startExpedition(s,a.id,direct().nodes).ok);
 assert.equal(s.factions.caesar.treasury,0);
});

test('route planner distinguishes legal passage from trade and scoped army access', () => {
  const state = newGame('numidia');
  const unit = state.armies.find(army => army.owner === 'numidia');
  const key = ['numidia', 'mauretania'].sort().join(':'); state.relations[key] = 60;
  assert.equal(planRoutes(state, unit.id, 'mauretania').recommended.status, 'requires_permission');
  assert.equal(proposeAgreement(state, 'numidia', 'mauretania', 'trade').ok, true);
  assert.equal(planRoutes(state, unit.id, 'mauretania').recommended.status, 'requires_permission');
  assert.equal(proposeAgreement(state, 'numidia', 'mauretania', 'military_access', {
    access: {permittedParty: 'numidia', permittedTerritories: ['mauretania']}
  }).ok, true);
  assert.equal(planRoutes(state, unit.id, 'mauretania').recommended.status, 'treaty');
});

test('unknown foreign control stays unknown even when actual ownership differs', () => {
  const state = newGame('numidia');
  const unit = state.armies.find(army => army.owner === 'numidia');
  state.regions.find(region => region.id === 'mauretania').owner = 'egypt';
  delete state.controlKnowledge.numidia.mauretania;
  const result = planRoutes(state, unit.id, 'mauretania');
  assert.equal(result.recommended.status, 'unconfirmed');
  assert.equal(result.recommended.legs[0].reportedOwner, null);
  assert.equal(JSON.stringify(result).includes('egypt'), false);
});

test('long-distance planner offers distinct first steps without creating new geography', () => {
  const state = newGame('caesar');
  const result = planRoutes(state, 'xiii', 'africa');
  assert.equal(result.ok, true);
  assert.ok(result.routes.length >= 2);
  assert.notEqual(result.routes[0].firstStep, result.routes[1].firstStep);
  assert.equal(result.routes.every(route => route.nodes[0] === 'cisalpine' && route.nodes.at(-1) === 'africa'), true);
  assert.equal(planRoutes(state, 'xiii', 'outside').reason, 'outside_scenario');
});

test('expedition brief ties objective and staging to the real route and own stores',()=>{
 const state=newGame('caesar'),route=planRoutes(state,'xiii','gaul').recommended;
 assert.equal(route.brief.objective,'gaul');
 assert.equal(route.brief.homeBase,'cisalpine');
 assert.equal(route.brief.armyMen,7200);
 assert.equal(route.brief.monthlyDepotFood,2);
 assert.ok(route.brief.staging.some(point=>point.theater==='cisalpine'&&point.kind==='integrated'));
 assert.deepEqual(route.brief.stops.map(stop=>stop.theater),route.nodes.slice(1));
 assert.equal(route.brief.stops.reduce((sum,stop)=>sum+stop.months,0),route.months);
 assert.deepEqual(route.brief.politicalAccess.map(leg=>leg.theater),route.nodes.slice(1));
 assert.equal(route.brief.seaCost,route.seaCost);
});

test('route threat advice uses delivered dated sightings, not live foreign armies',()=>{
 let state=newGame('caesar');
 const route=()=>planRoutes(state,'xiii','roma').routes.find(item=>item.nodes.join(',')==='cisalpine,italiaN,roma');
 const initial=route(),force=initial.brief.knownForces.find(item=>item.id==='italy');
 assert.deepEqual([force.theater,force.owner,force.hostile,force.month,force.strengthBand],['italiaN','senate',true,1,[3000,7000]]);
 assert.ok(initial.brief.risk.some(item=>item.kind==='reported_hostile_force'&&item.theater==='italiaN'));
 const report=state.knowledge.caesar.senate.sightings.italy;
 report.receivedYear=-48;report.receivedMonth=1;
 const undelivered=route();
 assert.equal(undelivered.brief.knownForces.length,0);
 assert.equal(initial.score-undelivered.score,4);
 delete report.receivedYear;delete report.receivedMonth;
 const enemy=state.armies.find(item=>item.id==='italy');
 enemy.region='egypt';enemy.men=50000;
 assert.deepEqual(route().brief.knownForces,initial.brief.knownForces,'unobserved live changes cannot alter the dated report');
 state.month=8;
 const older=route();
 assert.equal(older.brief.knownForces[0].age,7);
 assert.equal(older.brief.risk.some(item=>item.kind==='reported_hostile_force'),false);
 assert.equal(older.score,undelivered.score,'an old report no longer adds a pathfinding penalty');
 state=upgradeSave(structuredClone(state));
 assert.deepEqual(route().brief.knownForces,older.brief.knownForces);
});

test('expedition brief identifies modeled roads, river crossings, passes and sea legs',()=>{
 const state=newGame('caesar');
 const italy=planRoutes(state,'xiii','roma').routes.find(route=>route.nodes.join(',')==='cisalpine,italiaN,roma');
 assert.ok(italy);
 const crossing=italy.brief.marchSupply.legs[0],road=italy.brief.marchSupply.legs[1];
 assert.equal(crossing.river,'Rubicon');assert.equal(crossing.bridge,true);
 assert.equal(road.road,'Via Flaminia');assert.equal(road.river,'Tiber');assert.equal(road.bridge,true);
 const alpine=planRoutes(state,'xiii','narbo').routes.find(route=>route.nodes.join(',')==='cisalpine,narbo');
 assert.equal(alpine.brief.marchSupply.legs[0].pass,'Alpine approaches');
 const sea=planRoutes(state,'xiii','sicilia').routes.find(route=>route.legs.some(leg=>leg.sea));
 assert.ok(sea.brief.marchSupply.legs.some(leg=>leg.sea));
});

test('expedition brief forecasts real march food without inventing a supply refill',()=>{
 const state=newGame('caesar'),army=state.armies.find(unit=>unit.id==='xiii');
 const first=planRoutes(state,army.id,'gaul').recommended;
 const forecast=first.brief.marchSupply;
 assert.equal(forecast.carryingCapacity,Math.ceil(army.men/1000*MARCH_CONFIG.provisionCapacityPerThousand));
 assert.equal(forecast.carriedProvisions,army.provisions);
 assert.deepEqual(forecast.legs.map(leg=>leg.theater),first.nodes.slice(1));
 assert.equal(forecast.legs[0].food,estimateMarchEdge(state,army,first.nodes[0],first.nodes[1]).food);
 assert.equal(forecast.projectedFood,forecast.legs.reduce((total,leg)=>total+(leg.food||0),0));
 assert.equal(forecast.uncertainFood,false);
 army.provisions=0;
 const short=planRoutes(state,army.id,'gaul').recommended.brief;
 assert.equal(short.marchSupply.carriedProvisions,0);
 assert.ok(short.risk.some(item=>item.kind==='carried_provisions'&&item.theater===first.nodes[1]));
 assert.equal(state.factions.caesar.food,newGame('caesar').factions.caesar.food,'a forecast must not spend faction food');
});

test('a foreign leased depot changes the full-route ration exposure only while it has usable stock',()=>{
 const state=newGame('caesar'),army=state.armies.find(unit=>unit.id==='xiii');
 state.wars=[];army.men=6000;army.provisions=17;
 const narbo=state.regions.find(region=>region.id==='narbo');
 narbo.owner='senate';narbo.legalSovereign='senate';narbo.administrativeStatus='integrated';
 state.relations['caesar:senate']=70;
 assert.equal(proposeAgreement(state,'caesar','senate','military_access',{access:{permittedParty:'caesar',permittedTerritories:['narbo']}}).ok,true);
 const town=narbo.localEntities.find(entity=>entity.id==='massilia');
 town.access.caesar=state.year*12+state.month+20;
 town.foothold={owner:'caesar',level:1,stockFood:12,project:null};
 const compare=()=>planRoutes(state,army.id,'gaul').routes.find(route=>route.nodes.join(':')==='cisalpine:narbo:gaul').brief;
 const foodBefore=state.factions.caesar.food,stockBefore=town.foothold.stockFood;
 const stocked=compare();
 assert.equal(stocked.staging.find(point=>point.theater==='narbo').currentCapacity,null,'foreign host capacity stays hidden');
 // Both three-month legs consume five whole rations each month. Even
 // loading the full twelve-unit depot leaves this 6,000-man army one short.
 assert.deepEqual(stocked.marchSupply.legs.map(l=>l.food),[15,15]);
 assert.deepEqual([stocked.marchSupply.knownRations.status,stocked.marchSupply.knownRations.depotLoaded,stocked.marchSupply.knownRations.shortfall],['strained',12,1]);
 assert.equal(state.factions.caesar.food,foodBefore);assert.equal(town.foothold.stockFood,stockBefore,'a route estimate reserves no food');
 // At five food per month the missing unit costs 1,200 soldier-months.
 // Count a paid batch once across both legs, never once per depot.
 army.fieldRations=6000;
 const funded=compare().marchSupply;
 assert.deepEqual(funded.legs.map(l=>l.fieldUsed),[0,1200]);
 assert.deepEqual(funded.knownRations.field,{carried:6000,remaining:4800});
 assert.equal(funded.knownRations.status,'covered');
 town.foothold.stockFood=0;
 const unpaid=compare().marchSupply;
 assert.deepEqual(unpaid.legs.map(l=>l.fieldUsed),[0,3600]);
 assert.equal(unpaid.knownRations.shortfall,10);
 assert.equal(army.fieldRations,6000);
 army.provisions=0;state.factions.caesar.food=0;
 const both=compare().marchSupply;
 assert.deepEqual(both.legs.map(l=>l.fieldUsed),[6000,0]);
 assert.equal(both.knownRations.shortfall,25);
 assert.equal(both.knownRations.firstShortage,'narbo');
 state.factions.caesar.food=foodBefore;army.provisions=17;
 army.fieldRations=0;
 const empty=compare().marchSupply.knownRations;
 assert.deepEqual([empty.status,empty.firstShortage,empty.shortfall],['strained','gaul',13]);
 army.men=5000;army.provisions=14;
 assert.equal(compare().marchSupply.knownRations.shortfall,10);
 town.foothold.stockFood=12;
 const covered=compare().marchSupply.knownRations;
 assert.deepEqual([covered.status,covered.depotLoaded,covered.remaining],['covered',12,2]);
});

test('staging brief checks the army against current own capacity and recomputes after a change',()=>{
 const state=newGame('caesar'),narbo=state.regions.find(region=>region.id==='narbo');
 narbo.owner='caesar';narbo.administrativeStatus='integrated';narbo.supply=1;
 const first=planRoutes(state,'xiii','gaul').routes.find(route=>route.nodes.includes('narbo'));
 const strained=first.brief.staging.find(point=>point.theater==='narbo');
 assert.equal(strained.currentCapacity,1000);
 assert.equal(strained.projectedLoad,12600);
 assert.equal(strained.currentSupply,'partial');
 narbo.supply=13;
 const revised=planRoutes(state,'xiii','gaul').routes.find(route=>route.nodes.includes('narbo'));
 const supplied=revised.brief.staging.find(point=>point.theater==='narbo');
 assert.equal(supplied.currentCapacity,13000);
 assert.equal(supplied.currentSupply,'full');
});

test('an isolated store is not offered as a staging supply point',()=>{
 const state=newGame('caesar'),narbo=state.regions.find(region=>region.id==='narbo');
 narbo.administrativeStatus='occupied';
 const massilia=narbo.localEntities.find(entity=>entity.id==='massilia');
 massilia.foothold={owner:'caesar',level:1,stockFood:4,project:null};
 const route=planRoutes(state,'xiii','gaul').routes.find(item=>item.nodes.includes('narbo'));
 assert.ok(route);
 assert.ok(route.brief.outposts.some(post=>post.entityId==='massilia'&&post.storedFood===4));
 assert.equal(route.brief.staging.some(point=>point.theater==='narbo'),false);
 massilia.access.caesar=state.year*12+state.month+12;
 const connected=planRoutes(state,'xiii','gaul').routes.find(item=>item.nodes.includes('narbo'));
 assert.ok(connected.brief.staging.some(point=>point.theater==='narbo'&&point.depotId==='massilia'));
});

test('an occupied starting point traces an own rear base without treating the destination as home',()=>{
 const state=newGame('caesar'),army=state.armies.find(unit=>unit.id==='xiii');
 army.region='narbo';
 state.regions.find(region=>region.id==='narbo').administrativeStatus='occupied';
 const route=planRoutes(state,army.id,'gaul').routes.find(item=>item.nodes.join(',')==='narbo,gaul');
 assert.ok(route);
 assert.equal(route.brief.homeBase,'cisalpine');
 for(const region of state.regions)if(region.owner==='caesar')region.administrativeStatus='occupied';
 state.regions.find(region=>region.id==='gaul').owner='caesar';
 state.regions.find(region=>region.id==='gaul').administrativeStatus='integrated';
 const forward=planRoutes(state,army.id,'gaul').routes.find(item=>item.nodes.join(',')==='narbo,gaul');
 assert.equal(forward.brief.homeBase,null);
});

test('a sea link alone does not turn a distant integrated theater into a land home base',()=>{
 const state=newGame('senate'),army=state.armies.find(unit=>unit.id==='pompey');
 army.region='sicilia';
 state.regions.find(region=>region.id==='sicilia').administrativeStatus='occupied';
 const route=planRoutes(state,army.id,'africa').recommended;
 assert.equal(route.brief.homeBase,null);
});

test('foreign current supply changes do not leak into distant route briefs',()=>{
 const state=newGame('numidia'),unit=state.armies.find(army=>army.owner==='numidia');
 const before=planRoutes(state,unit.id,'mauretania');
 const foreign=state.regions.find(region=>region.id==='mauretania');
 foreign.supply=1;foreign.fort=5;foreign.food=999;
 const after=planRoutes(state,unit.id,'mauretania');
 assert.deepEqual(after,before);
 assert.equal(after.recommended.brief.homeBase,'numidia');
 assert.ok(after.recommended.brief.risk.some(item=>item.kind==='support_unconfirmed'));
 assert.equal(after.recommended.brief.destinationSupply,null);
});

test('an owned destination brief prices a guarded two-leg sea supply route',()=>{
 const state=newGame('senate'),army=state.armies.find(unit=>unit.id==='pompey');
 army.region='italiaS';
 state.regions.find(region=>region.id==='sicilia').administrativeStatus='occupied';
 state.regions.find(region=>region.id==='africa').administrativeStatus='occupied';
 state.regions.find(region=>region.id==='hispaniaS').owner='caesar';
 const withoutRoute=planRoutes(state,army.id,'africa').recommended;
 const without=withoutRoute.brief;
 assert.equal(without.destinationSupply.status,'cut_off');
 assert.equal(withoutRoute.status,'supply_risk');
 assert.ok(without.risk.some(item=>item.kind==='destination_supply'&&item.theater==='africa'));
 state.armies.push({...army,id:'route-stage-guard',name:['Port guard','港口守军'],region:'sicilia',men:1500,move:null,siege:null});
 const guardedRoute=planRoutes(state,army.id,'africa').recommended;
 const withGuard=guardedRoute.brief;
 assert.equal(withGuard.destinationSupply.status,'maritime_supply');
 assert.ok(!withGuard.risk.some(item=>item.kind==='destination_supply'));
 assert.equal(withGuard.destinationSupply.staging,'sicilia');
 assert.equal(withGuard.destinationSupply.treasury,16);
 assert.equal(withGuard.destinationSupply.food,2);
});

test('an owned destination brief names every guarded sea port and its costs',()=>{
 const state=newGame('senate'),army=state.armies.find(unit=>unit.id==='pompey');
 army.region='italiaS';
 state.regions.find(region=>region.id==='hispaniaN').owner='caesar';
 for(const id of ['sicilia','africa','hispaniaS'])state.regions.find(region=>region.id===id).administrativeStatus='occupied';
 for(const id of ['sicilia','africa'])state.armies.push({...army,id:`${id}-route-guard`,name:['Port guard','港口守军'],region:id,men:1500,move:null,siege:null});
 state.factions.senate.food=100;state.factions.senate.treasury=200;
 const routes=planRoutes(state,army.id,'hispaniaS');
 assert.equal(routes.ok,true);
 const destinationSupply=routes.recommended.brief.destinationSupply;
 assert.equal(destinationSupply.status,'maritime_supply');
 assert.deepEqual(destinationSupply.seaRoute,['italiaS','sicilia','africa','hispaniaS']);
 assert.equal(destinationSupply.treasury,3*destinationSupply.seaLegTreasury+destinationSupply.foodHandlingTreasury);
 assert.ok(!routes.recommended.brief.risk.some(item=>item.kind==='destination_supply'));
});

test('expedition brief lists only own outposts and known administrative work',()=>{
 const state=newGame('caesar'),narbo=state.regions.find(region=>region.id==='narbo');
 narbo.owner='caesar';narbo.administrativeStatus='occupied';
 narbo.localEntities.push({id:'route-test-outpost',foothold:{owner:'caesar',level:2,stockFood:5}});
 const route=planRoutes(state,'xiii','gaul').routes.find(item=>item.nodes.includes('narbo'));
 assert.ok(route);
 assert.ok(route.brief.administration.some(item=>item.theater==='narbo'&&item.status==='occupied'));
 assert.ok(route.brief.outposts.some(item=>item.entityId==='route-test-outpost'&&item.storedFood===5));
 const foreign=state.regions.find(region=>region.id==='gaul');
 foreign.localEntities.push({id:'hidden-outpost',foothold:{owner:'senate',level:4,stockFood:999}});
 const privateBrief=planRoutes(state,'xiii','gaul').routes.find(item=>item.nodes.includes('narbo')).brief;
 assert.equal(JSON.stringify(privateBrief).includes('hidden-outpost'),false);
 assert.equal(JSON.stringify(privateBrief).includes('999'),false);
});
