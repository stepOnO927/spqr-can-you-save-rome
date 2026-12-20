import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {localEntity} from '../local-polities.js';
import {advanceVillages,startVillageProject} from '../local-villages.js';
import {inspectState} from '../inspector-diagnostics.js';
import {receivedMail,replyToLetter} from '../epistulae.js?v=world-main-merge-1';
import {startFoothold,advanceFootholds} from '../foothold.js';
import {appointLocalAdministrator,localAdministrator} from '../office-system.js?v=world-main-merge-1';
import {CHARACTER_CATALOG} from '../characters.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';

test('a surplus supports one dated village gathering without repeated notifications', () => {
  const state = newGame('caesar'), site = localEntity(state, 'ravenna-farms'), village = site.village;
  village.road = 1;
  state.month = 6;
  const food = village.storedFood, satisfaction = village.satisfaction;
  advanceVillages(state);
  assert.deepEqual(village.lastEvent, {kind: 'harvest', year: -49, month: 6});
  assert.equal(village.storedFood, food + village.foodProduction - village.foodNeed - 1);
  assert.equal(village.satisfaction, satisfaction + 2);
  const digest=state.mail.messages.find(mail=>mail.context?.kind==='village_digest');
  assert.ok(digest);
  assert.ok(digest.body[0].includes(`${site.name[0]} — harvest gathering`));
  assert.ok(digest.arrival>state.year*12+state.month);
  advanceVillages(state);
  assert.equal(village.satisfaction, satisfaction + 2);
  assert.equal(state.mail.messages.filter(mail=>mail.context?.kind==='village_digest').length,1);
  assert.equal(inspectState(state).filter(item => item.code.startsWith('invalid-village-event')).length, 0);
  assert.deepEqual(upgradeSave(structuredClone(state)).regions.find(region => region.id === site.theater).localEntities.find(entity => entity.id === site.id).village.lastEvent, village.lastEvent);
  village.lastEvent.kind = 'impossible';
  assert.ok(inspectState(state).some(item => item.code === 'invalid-village-event'));
});

test('another court does not receive private village developments',()=>{
  const state=newGame('senate'),site=localEntity(state,'ravenna-farms');
  site.village.road=1;state.month=6;advanceVillages(state);
  assert.equal(state.mail.messages.some(mail=>mail.context?.kind==='village_digest'&&mail.recipient==='senate'),false);
});

test('high tax complaints and road requests arise from actual village conditions', () => {
  const taxed = newGame('caesar'), farm = localEntity(taxed, 'ravenna-farms');
  farm.village.road = 1;
  farm.village.storedFood = 0;
  farm.village.satisfaction = 60;
  taxed.factions.caesar.tax = 'high';
  taxed.month = 6;
  advanceVillages(taxed);
  assert.equal(farm.village.lastEvent.kind, 'tax_complaint');
  assert.equal(farm.village.localIssue, 'tax_complaint');
  assert.equal(farm.village.satisfaction, 58);

  const roads = newGame('caesar'), hamlet = localEntity(roads, 'ravenna-farms');
  hamlet.village.storedFood = 0;
  roads.month = 6;
  advanceVillages(roads);
  assert.equal(hamlet.village.lastEvent.kind, 'road_request');
  assert.equal(hamlet.village.localIssue, 'road_request');
  assert.equal(startVillageProject(roads, hamlet.id, 'road').ok, true);
  for (const month of [7, 8, 9]) {roads.month = month; advanceVillages(roads);}
  assert.equal(hamlet.village.road, 1);
  assert.equal(hamlet.village.localIssue, null);
});

test('a dated road petition funds construction only with control and real resources', () => {
  const state=newGame('caesar'),site=localEntity(state,'ravenna-farms');
  site.village.storedFood=0;state.month=6;advanceVillages(state);
  const letter=state.mail.messages.find(mail=>mail.context?.kind==='village_petition');
  assert.equal(letter.context.issue,'road_request');
  assert.deepEqual(letter.senderName,site.village.leader);
  assert.ok(letter.arrival>-49*12+6);
  letter.delivery='received';
  const cash=state.factions.caesar.treasury,food=state.factions.caesar.food;
  state.factions.caesar.treasury=0;
  assert.equal(replyToLetter(state,letter.id,'fund_village_road',{startVillageProject}).reason,'resources');
  assert.equal(letter.responses.length,0);
  state.factions.caesar.treasury=cash;
  assert.equal(replyToLetter(state,letter.id,'fund_village_road',{startVillageProject}).ok,true);
  assert.equal(state.factions.caesar.treasury,cash-14);
  assert.equal(state.factions.caesar.food,food-2);
  assert.equal(site.village.project.kind,'road');
  assert.deepEqual(upgradeSave(structuredClone(state)).mail.messages.find(mail=>mail.id===letter.id).responses,letter.responses);
  for(const month of [7,8,9]){state.month=month;advanceVillages(state)}
  assert.equal(site.village.road,1);
  assert.equal(site.village.localIssue,null);
  assert.equal(receivedMail(state).filter(mail=>mail.context?.kind==='village_petition').length,1);
});

test('tax relief is local, paid, and rejected after a village changes hands', () => {
  const state=newGame('caesar'),site=localEntity(state,'ravenna-farms');
  site.village.road=1;site.village.storedFood=0;site.village.satisfaction=60;
  state.factions.caesar.tax='high';state.month=6;advanceVillages(state);
  const letter=state.mail.messages.find(mail=>mail.context?.issue==='tax_complaint');
  assert.ok(letter);letter.delivery='received';
  const treasury=state.factions.caesar.treasury,satisfaction=site.village.satisfaction;
  assert.equal(replyToLetter(state,letter.id,'relieve_village_tax',{}).ok,true);
  assert.equal(state.factions.caesar.treasury,treasury-5);
  assert.equal(site.village.satisfaction,satisfaction+8);
  assert.equal(site.village.localIssue,null);
  assert.equal(state.factions.caesar.tax,'high');
  const second=newGame('caesar'),other=localEntity(second,'ravenna-farms');
  other.village.road=1;other.village.storedFood=0;other.village.satisfaction=60;
  second.factions.caesar.tax='high';second.month=6;advanceVillages(second);
  const stale=second.mail.messages.find(mail=>mail.context?.issue==='tax_complaint');stale.delivery='received';
  second.regions.find(r=>r.id===other.theater).owner='senate';
  assert.equal(replyToLetter(second,stale.id,'relieve_village_tax',{}).reason,'changed_state');
  assert.equal(stale.responses.length,0);
});

test('a low-security family dispute sends one dated petition and paid mediation restores local conditions', () => {
  const state=newGame('caesar'),site=localEntity(state,'ravenna-farms'),v=site.village;
  Object.assign(v,{road:1,storedFood:0,satisfaction:50,security:50});
  state.month=6;advanceVillages(state);
  assert.equal(v.lastEvent.kind,'family_dispute');
  assert.equal(v.localIssue,'family_dispute');
  assert.deepEqual([v.satisfaction,v.security],[47,46]);
  const letter=state.mail.messages.find(mail=>mail.context?.issue==='family_dispute');
  assert.ok(letter);
  assert.deepEqual(letter.options,['mediate_village_dispute','decline']);
  assert.ok(letter.arrival>state.year*12+state.month);
  assert.equal(state.mail.messages.filter(mail=>mail.context?.kind==='village_digest').length,0);
  advanceVillages(state);
  assert.equal(state.mail.messages.filter(mail=>mail.context?.issue==='family_dispute').length,1);
  letter.delivery='received';
  const treasury=state.factions.caesar.treasury;
  state.factions.caesar.treasury=3;
  assert.equal(replyToLetter(state,letter.id,'mediate_village_dispute',{}).reason,'treasury');
  assert.equal(letter.responses.length,0);
  state.factions.caesar.treasury=treasury;
  assert.equal(replyToLetter(state,letter.id,'mediate_village_dispute',{}).ok,true);
  assert.equal(state.factions.caesar.treasury,treasury-4);
  assert.deepEqual([v.satisfaction,v.security,v.localIssue],[55,52,null]);
  const loaded=upgradeSave(structuredClone(state));
  assert.equal(localEntity(loaded,site.id).village.lastEvent.kind,'family_dispute');
  assert.equal(inspectState(loaded).filter(item=>item.code==='invalid-village-event').length,0);
  const stale=newGame('caesar'),other=localEntity(stale,'ravenna-farms');
  Object.assign(other.village,{road:1,storedFood:0,satisfaction:50,security:50});
  stale.month=6;advanceVillages(stale);
  const pending=stale.mail.messages.find(mail=>mail.context?.issue==='family_dispute');pending.delivery='received';
  stale.regions.find(region=>region.id===other.theater).owner='senate';
  assert.equal(replyToLetter(stale,pending.id,'mediate_village_dispute',{}).reason,'changed_state');
  const recovered=newGame('caesar'),quiet=localEntity(recovered,'ravenna-farms').village;
  quiet.localIssue='family_dispute';quiet.satisfaction=60;quiet.security=60;recovered.month=3;
  advanceVillages(recovered);
  assert.equal(quiet.localIssue,null);
});

test('a poorly guarded village can petition for a paid wall and the request expires when control changes', () => {
  const state=newGame('caesar'),site=localEntity(state,'ravenna-farms'),v=site.village;
  Object.assign(v,{storedFood:0,satisfaction:70,security:35,wall:0});
  state.month=6;advanceVillages(state);
  assert.equal(v.lastEvent.kind,'protection_request');
  assert.equal(v.localIssue,'protection_request');
  assert.equal(v.satisfaction,68);
  const letter=state.mail.messages.find(mail=>mail.context?.issue==='protection_request');
  assert.ok(letter);
  assert.deepEqual(letter.options,['fund_village_wall','decline']);
  assert.equal(state.mail.messages.some(mail=>mail.context?.kind==='village_digest'),false);
  letter.delivery='received';
  const treasury=state.factions.caesar.treasury,food=state.factions.caesar.food,militia=site.militia;
  const goods=state.markets.regions[site.theater].goods,timber=goods.timber.stock,stone=goods.stone.stock;
  state.factions.caesar.treasury=0;
  assert.equal(replyToLetter(state,letter.id,'fund_village_wall',{startVillageProject}).reason,'resources');
  assert.equal(letter.responses.length,0);
  state.factions.caesar.treasury=treasury;
  goods.timber.stock=0;
  assert.equal(replyToLetter(state,letter.id,'fund_village_wall',{startVillageProject}).reason,'materials');
  assert.equal(letter.responses.length,0);
  goods.timber.stock=timber;
  assert.equal(replyToLetter(state,letter.id,'fund_village_wall',{startVillageProject}).ok,true);
  assert.equal(state.factions.caesar.treasury,treasury-16);
  assert.equal(state.factions.caesar.food,food-2);
  assert.deepEqual([goods.timber.stock,goods.stone.stock],[timber-2,stone-1]);
  assert.deepEqual([goods.timber.usedForConstruction,goods.stone.usedForConstruction],[2,1]);
  assert.equal(v.project.kind,'wall');
  assert.deepEqual(v.project.materials,{timber:2,stone:1});
  for(const month of [7,8,9,10]){state.month=month;advanceVillages(state)}
  assert.equal(v.wall,1);
  assert.equal(v.localIssue,null);
  assert.equal(site.militia,militia+30);
  assert.ok(v.security>=47);
  assert.equal(inspectState(upgradeSave(structuredClone(state))).filter(item=>item.code==='invalid-village-event').length,0);
  const old=upgradeSave(structuredClone(state));
  const oldVillage=localEntity(old,site.id).village;
  oldVillage.project={kind:'wall',actor:'caesar',remaining:2};
  assert.equal(inspectState(old).filter(item=>item.code==='invalid-village-project').length,0);
  oldVillage.project={kind:'wall',actor:'caesar',remaining:2,materials:{timber:2,stone:99}};
  assert.ok(inspectState(old).some(item=>item.code==='invalid-village-project'));
  const stale=newGame('caesar'),other=localEntity(stale,'ravenna-farms');
  Object.assign(other.village,{storedFood:0,satisfaction:70,security:35,wall:0});
  stale.month=6;advanceVillages(stale);
  const pending=stale.mail.messages.find(mail=>mail.context?.issue==='protection_request');pending.delivery='received';
  stale.regions.find(region=>region.id===other.theater).owner='senate';
  assert.equal(replyToLetter(stale,pending.id,'fund_village_wall',{startVillageProject}).reason,'changed_state');
  assert.equal(pending.responses.length,0);
  const borderline=newGame('caesar'),small=localEntity(borderline,'ravenna-farms');
  Object.assign(small.village,{population:320,storedFood:0,satisfaction:31,security:35});
  borderline.month=6;advanceVillages(borderline);
  assert.notEqual(small.village.lastEvent?.kind,'protection_request');
  const actionable=newGame('caesar'),ready=localEntity(actionable,'ravenna-farms');
  Object.assign(ready.village,{population:320,storedFood:0,satisfaction:32,security:35});
  actionable.month=6;advanceVillages(actionable);
  assert.equal(ready.village.lastEvent?.kind,'protection_request');
  assert.equal(ready.village.satisfaction,30);
  assert.equal(startVillageProject(actionable,ready.id,'wall').ok,true);
});

function appointmentVillage() {
  const state=newGame('caesar'),site=localEntity(state,'ravenna-farms'),v=site.village;
  assert.equal(startFoothold(state,site.id).ok,true);
  advanceFootholds(state);
  Object.assign(v,{population:950,market:1,road:1,marketAccess:40,storedFood:0,satisfaction:70,security:70,shrine:0});
  state.month=6;
  advanceVillages(state);
  return {state,site,v,letter:state.mail.messages.find(mail=>mail.context?.issue==='appointment_request')};
}

test('a developed village petitions for an eligible local administrator and a paid appointment survives save transfer',()=>{
  const {state,site,v,letter}=appointmentVillage();
  assert.equal(v.lastEvent.kind,'appointment_request');
  assert.equal(v.localIssue,'appointment_request');
  assert.ok(letter);
  const nominated=letter.context.candidateId;
  assert.ok(CHARACTER_CATALOG[nominated]);
  assert.ok(letter.body[0].includes(CHARACTER_CATALOG[nominated].name[0]));
  assert.deepEqual(letter.options,['appoint_village_official','decline']);
  assert.equal(state.mail.messages.some(mail=>mail.context?.kind==='village_digest'),false);
  letter.delivery='received';
  const cash=state.factions.caesar.treasury;
  state.factions.caesar.treasury=4;
  assert.equal(replyToLetter(state,letter.id,'appoint_village_official',{appointLocalAdministrator}).reason,'treasury');
  assert.equal(letter.responses.length,0);
  state.factions.caesar.treasury=cash;
  assert.equal(replyToLetter(state,letter.id,'appoint_village_official',{appointLocalAdministrator}).ok,true);
  assert.equal(state.factions.caesar.treasury,cash-5);
  assert.equal(localAdministrator(state,site.id),nominated);
  assert.equal(v.localIssue,null);
  assert.equal(inspectState(state).filter(item=>item.code==='invalid-village-event').length,0);
  const loaded=upgradeSave(structuredClone(state));
  assert.equal(localAdministrator(loaded,site.id),nominated);
  assert.equal(localEntity(loaded,site.id).village.lastEvent.kind,'appointment_request');
  advanceVillages(state);
  assert.equal(state.mail.messages.filter(mail=>mail.context?.issue==='appointment_request').length,1);
});

test('an appointment petition cannot appoint a departed candidate or overrule lost control',()=>{
  const moved=appointmentVillage();
  assert.ok(moved.letter);
  moved.letter.delivery='received';
  moved.state.world.characters[moved.letter.context.candidateId].location='latium';
  assert.equal(replyToLetter(moved.state,moved.letter.id,'appoint_village_official',{appointLocalAdministrator}).reason,'unavailable');
  assert.equal(moved.letter.responses.length,0);
  assert.equal(localAdministrator(moved.state,moved.site.id),null);
  const conquered=appointmentVillage();
  conquered.letter.delivery='received';
  conquered.state.regions.find(region=>region.id===conquered.site.theater).owner='senate';
  assert.equal(replyToLetter(conquered.state,conquered.letter.id,'appoint_village_official',{appointLocalAdministrator}).reason,'changed_state');
  assert.equal(conquered.letter.responses.length,0);
  const appointed=appointmentVillage();
  appointed.letter.delivery='received';
  assert.equal(appointLocalAdministrator(appointed.state,appointed.site.id,appointed.letter.context.candidateId).ok,true);
  assert.equal(replyToLetter(appointed.state,appointed.letter.id,'appoint_village_official',{appointLocalAdministrator}).reason,'changed_state');
  assert.equal(appointed.letter.responses.length,0);
});

function disputedVillage(player='caesar') {
  const state=newGame(player),site=localEntity(state,'ravenna-farms'),v=site.village;
  site.legalSovereign='senate';site.administrativeStatus='occupied';site.resistance=50;
  Object.assign(v,{road:1,storedFood:0,satisfaction:65,security:65});
  state.month=6;advanceVillages(state);
  return {state,site,v,letter:state.mail.messages.find(mail=>mail.context?.issue==='political_dispute')};
}

test('an occupied village can fund a local political assembly without acquiring legal title',()=>{
  const {state,site,v,letter}=disputedVillage();
  assert.equal(v.lastEvent.kind,'political_dispute');
  assert.equal(v.localIssue,'political_dispute');
  assert.equal(v.satisfaction,63);
  assert.ok(letter);
  assert.deepEqual(letter.options,['fund_village_assembly','decline']);
  assert.match(letter.body[0],/does not transfer legal title/);
  assert.equal(state.mail.messages.some(mail=>mail.context?.kind==='village_digest'),false);
  letter.delivery='received';
  const treasury=state.factions.caesar.treasury;
  state.factions.caesar.treasury=5;
  assert.equal(replyToLetter(state,letter.id,'fund_village_assembly',{}).reason,'treasury');
  assert.equal(letter.responses.length,0);
  state.factions.caesar.treasury=treasury;
  assert.equal(replyToLetter(state,letter.id,'fund_village_assembly',{}).ok,true);
  assert.equal(state.factions.caesar.treasury,treasury-6);
  assert.equal(site.resistance,40);
  assert.deepEqual([v.satisfaction,v.security,v.localIssue],[67,67,null]);
  assert.equal(site.legalSovereign,'senate');
  assert.equal(site.controller,'caesar');
  const loaded=upgradeSave(structuredClone(state));
  assert.equal(localEntity(loaded,site.id).resistance,40);
  assert.equal(inspectState(loaded).filter(item=>item.code==='invalid-village-event').length,0);
});

test('an old political petition cannot execute after the village is integrated or changes hands',()=>{
  const integrated=disputedVillage();
  integrated.letter.delivery='received';
  integrated.site.legalSovereign='caesar';integrated.site.administrativeStatus='integrated';
  assert.equal(replyToLetter(integrated.state,integrated.letter.id,'fund_village_assembly',{}).reason,'changed_state');
  assert.equal(integrated.letter.responses.length,0);
  const conquered=disputedVillage();
  conquered.letter.delivery='received';
  conquered.state.regions.find(region=>region.id===conquered.site.theater).owner='senate';
  assert.equal(replyToLetter(conquered.state,conquered.letter.id,'fund_village_assembly',{}).reason,'changed_state');
  const foreign=disputedVillage('senate');
  assert.equal(foreign.letter,undefined);
  assert.equal(foreign.state.mail.messages.some(mail=>mail.context?.kind==='village_digest'),false);
});

test('a generated village elder retires once, with a regional successor and a summarized handover',()=>{
  const state=configureStartingDifficulty(newGame('caesar'),'standard',false,{localSeed:2});
  const site=localEntity(state,'generated-independent-village:gaul'),v=site.village;
  assert.ok(site.proceduralIndependentVillage);
  assert.ok(state.year-v.leaderBornYear>=50&&state.year-v.leaderBornYear<=67);
  const oldLeader=[...v.leader];
  Object.assign(v,{leaderBornYear:state.year-68,road:1,storedFood:0,satisfaction:80,security:80,market:0,shrine:0});
  state.month=6;advanceVillages(state);
  assert.equal(v.lastEvent.kind,'leader_retirement');
  assert.deepEqual(v.formerLeader,oldLeader);
  assert.notDeepEqual(v.leader,oldLeader);
  assert.deepEqual(v.leaderRetiredAt,{year:state.year,month:6});
  assert.ok(state.year-v.leaderBornYear>=42&&state.year-v.leaderBornYear<=53);
  const report=state.mail.messages.find(mail=>mail.context?.kind==='village_digest'&&mail.context.sites.includes(site.name[0]));
  assert.ok(report);
  assert.ok(report.body[0].includes(`${site.name[0]} — elder retirement`));
  assert.ok(report.body[0].includes(v.leader[0]));
  assert.equal(state.mail.messages.some(mail=>mail.context?.issue==='leader_retirement'),false);
  const successor=[...v.leader];
  advanceVillages(state);
  state.month=12;advanceVillages(state);
  assert.deepEqual(v.leader,successor);
  state.year+=26;state.month=6;
  Object.assign(v,{storedFood:0,satisfaction:80,security:80});
  advanceVillages(state);
  assert.equal(v.lastEvent.kind,'leader_retirement');
  assert.notDeepEqual(v.leader,successor);
  assert.equal(inspectState(upgradeSave(structuredClone(state))).filter(item=>item.code==='invalid-village-leader').length,0);
  const legacy=structuredClone(state),legacyVillage=localEntity(legacy,site.id).village;
  delete legacyVillage.leaderBornYear;
  const restored=upgradeSave(legacy);
  assert.equal(localEntity(restored,site.id).village.leaderBornYear,-49-(50+(site.seed%18)));
});
