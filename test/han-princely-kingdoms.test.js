import test from 'node:test';
import assert from 'node:assert/strict';
import {newHanGame,loadHanSave,tick} from '../han/engine.js?v=world-main-merge-1';
import {princelyKingdom,princelyCommunities,princelySuccessionCandidates,petitionPrincelySuccession,supportPrincelyHousehold,advancePrincelyKingdoms,provisionPrincelyCommunity,respondPrincelyCommunityPetition,grantPrincelyPatronage,fundPrincelyRelief} from '../han/princely-kingdoms.js';

test('new Han campaigns seed bounded satellite villages by difficulty without making new states',()=>{
 const counts={beginner:0,standard:1,hard:2,expert:2};
 for(const [difficulty,count] of Object.entries(counts)){
  const s=newHanGame('han',{seed:500,difficulty}),entry=princelyKingdom(s,'chu'),villages=princelyCommunities(entry);
  assert.equal(entry.dependentSatellites.length,count);
  assert.equal(villages.length,2+count);
  assert.equal(new Set(villages.map(village=>village.id)).size,villages.length);
  assert.equal(new Set(villages.map(village=>village.name[0])).size,villages.length);
  for(const village of villages){
   assert.equal(village.parentRegion,'chu');assert.equal(village.affiliation,'han');assert.equal(village.record,'fictional');
   assert.ok(village.population>=350&&village.population<=(village===entry.dependentCommunity?1200:850));
   assert.ok(village.foodStock>=0&&village.foodStock<=12);
   assert.equal(s.factions[village.id],undefined);
  }
  assert.equal(s.regions.find(site=>site.id==='chu').owner,'han');
  assert.deepEqual(entry.dependentSatellites,princelyKingdom(newHanGame('han',{seed:500,difficulty}),'chu').dependentSatellites);
  assert.deepEqual(entry.dependentSatellites,princelyKingdom(loadHanSave(JSON.parse(JSON.stringify(s))),'chu').dependentSatellites);
 }
 const patterns=new Set(Array.from({length:30},(_,seed)=>princelyKingdom(newHanGame('han',{seed,difficulty:'standard'}),'chu').dependentSatellites.length));
 assert.deepEqual([...patterns].sort(),[0,1]);
});

test('satellite villages share finite Han food, court petitions, and old-save compatibility',()=>{
 const s=newHanGame('han',{seed:500}),entry=princelyKingdom(s,'chu'),satellite=entry.dependentSatellites[0];
 entry.householdTreasury=3;
 const before={hanGrain:s.factions.han.grain,food:satellite.foodStock,core:entry.dependentCommunity.foodStock};
 assert.equal(provisionPrincelyCommunity(s,'chu',satellite.id).ok,true);
 assert.equal(s.factions.han.grain,before.hanGrain-2);
 assert.equal(satellite.foodStock,before.food+2);
 assert.equal(entry.dependentCommunity.foodStock,before.core);
 assert.equal(provisionPrincelyCommunity(s,'chu',satellite.id).reason,'recent');
 satellite.security=35;satellite.watchPost=false;satellite.pendingPetition={kind:'watch',requested:{year:s.year,month:s.month}};
 assert.match(hanCourtHtml(s,0),/data-community-petition="royal-community:chu:satellite-1"/);
 const funds=s.factions.han.treasury;
 assert.equal(respondPrincelyCommunityPetition(s,'chu',satellite.id,'fund').ok,true);
 assert.equal(s.factions.han.treasury,funds-8);assert.equal(satellite.watchPost,true);
 assert.equal(princelyKingdom(loadHanSave(JSON.parse(JSON.stringify(s))),'chu').dependentSatellites[0].watchPost,true);
 const legacy=JSON.parse(JSON.stringify(s));delete legacy.princelyCommunityVersion;
 for(const kingdom of Object.values(legacy.princelyKingdoms))delete kingdom.dependentSatellites;
 const restored=loadHanSave(legacy);
 assert.equal(princelyCommunities(princelyKingdom(restored,'chu')).length,2);
 assert.equal(restored.princelyCommunityVersion,undefined);
 const forged=JSON.parse(JSON.stringify(s));forged.princelyKingdoms.chu.dependentSatellites[0]={id:'foreign',parentRegion:'wrong',affiliation:'independent',record:'historical',population:999999,foodStock:99,security:-5,pendingPetition:{kind:'watch',requested:{year:s.year+2,month:1}}};
 const clean=princelyKingdom(loadHanSave(forged),'chu').dependentSatellites[0];
 assert.equal(clean.id,satellite.id);assert.equal(clean.parentRegion,'chu');assert.equal(clean.affiliation,'han');assert.equal(clean.record,'fictional');
 assert.equal(clean.population,850);assert.equal(clean.foodStock,12);assert.equal(clean.security,0);assert.equal(clean.pendingPetition,null);
 const captured=JSON.parse(JSON.stringify(s));captured.regions.find(site=>site.id==='chu').owner='wusun';captured.princelyKingdoms.chu.dependentSatellites=[1,'invalid',null];
 assert.doesNotThrow(()=>loadHanSave(captured),'a malformed inactive village array cannot crash save loading');
});
import {hanCourtHtml} from '../han/court-ui.js';
import {applyEffects,focusById} from '../han/focus.js?v=world-main-merge-1';

test('three poor harvests let a new satellite request finite irrigation works',()=>{
 const s=newHanGame('han',{seed:500}),site=s.regions.find(place=>place.id==='chu'),village=princelyKingdom(s,'chu').dependentSatellites[0];
 site.grain=0;site.loyalty=70;village.population=850;village.foodStock=8;village.security=80;village.watchPost=true;
 s.persons[village.elderId].competence=50;
 for(const month of [2,3,4]){s.month=month;advancePrincelyKingdoms(s)}
 assert.equal(village.poorHarvestMonths,3);
 assert.equal(village.pendingPetition.kind,'irrigation');
 assert.match(hanCourtHtml(s,0),/Start irrigation · 2 months · 10 treasury \+ 2 grain/);
 const treasury=s.factions.han.treasury,grain=s.factions.han.grain;
 assert.deepEqual(respondPrincelyCommunityPetition(s,'chu',village.id,'fund'),{ok:true,decision:'fund',kind:'irrigation',cost:10,grainCost:2,communityId:village.id});
 assert.equal(s.factions.han.treasury,treasury-10);assert.equal(s.factions.han.grain,grain-2);
 assert.equal(village.irrigation,false);assert.equal(village.irrigationWork.remaining,2);
 assert.equal(princelyKingdom(loadHanSave(JSON.parse(JSON.stringify(s))),'chu').dependentSatellites[0].irrigationWork.remaining,2);
 assert.equal(respondPrincelyCommunityPetition(s,'chu',village.id,'fund').reason,'petition');
 advancePrincelyKingdoms(s);assert.equal(village.irrigationWork.remaining,2);
 s.month=5;site.siege={army:'test'};advancePrincelyKingdoms(s);
 assert.equal(village.irrigationWork.remaining,2);assert.equal(village.lastBalance.harvest,1);
 site.siege=null;s.month=6;advancePrincelyKingdoms(s);
 assert.equal(village.irrigationWork.remaining,1);assert.equal(village.lastBalance.harvest,1);
 advancePrincelyKingdoms(s);assert.equal(village.irrigationWork.remaining,1);
 s.month=7;advancePrincelyKingdoms(s);
 assert.equal(village.irrigation,true);assert.equal(village.irrigationWork,null);assert.equal(village.lastBalance.harvest,2);assert.equal(village.poorHarvestMonths,0);
 assert.equal(s.regions.find(place=>place.id==='chu').owner,'han');
});

test('irrigation petitions obey treasury, grain, siege and court decision bounds',()=>{
 const s=newHanGame('han',{seed:500}),site=s.regions.find(place=>place.id==='chu'),village=princelyKingdom(s,'chu').dependentSatellites[0];
 village.pendingPetition={kind:'irrigation',requested:{year:s.year,month:s.month}};village.poorHarvestMonths=3;
 s.factions.han.treasury=9;
 assert.equal(respondPrincelyCommunityPetition(s,'chu',village.id,'fund').reason,'treasury');
 s.factions.han.treasury=10;s.factions.han.grain=1;
 assert.equal(respondPrincelyCommunityPetition(s,'chu',village.id,'fund').reason,'grain');
 s.factions.han.grain=2;site.siege={army:'test'};
 assert.equal(respondPrincelyCommunityPetition(s,'chu',village.id,'fund').reason,'siege');
 site.siege=null;
 const satisfaction=village.satisfaction;
 assert.equal(respondPrincelyCommunityPetition(s,'chu',village.id,'decline').ok,true);
 assert.equal(village.satisfaction,satisfaction-3);assert.equal(village.irrigation,false);
 assert.equal(respondPrincelyCommunityPetition(s,'chu',village.id,'fund').reason,'petition');
 const forged=JSON.parse(JSON.stringify(s));forged.princelyKingdoms.chu.dependentCommunity.pendingPetition={kind:'irrigation',requested:{year:s.year,month:s.month}};
 forged.princelyKingdoms.chu.dependentSatellites[0].poorHarvestMonths=999;
 const loaded=loadHanSave(forged);
 assert.equal(loaded.princelyKingdoms.chu.dependentCommunity.pendingPetition,null);
 assert.equal(loaded.princelyKingdoms.chu.dependentSatellites[0].poorHarvestMonths,12);
 forged.princelyKingdoms.chu.dependentSatellites[0].irrigationWork={started:{year:s.year+1,month:1},remaining:999};
 assert.equal(princelyKingdom(loadHanSave(forged),'chu').dependentSatellites[0].irrigationWork,null);
});

test('Han AI can fund satellite irrigation without notifying a foreign player',()=>{
 const s=newHanGame('wusun',{seed:500}),site=s.regions.find(place=>place.id==='chu'),village=princelyKingdom(s,'chu').dependentSatellites[0];
 village.pendingPetition={kind:'irrigation',requested:{year:s.year,month:s.month}};village.poorHarvestMonths=3;village.foodStock=8;village.security=80;village.watchPost=true;
 const control=loadHanSave(JSON.parse(JSON.stringify(s)));
 control.princelyKingdoms.chu.dependentSatellites[0].pendingPetition=null;control.princelyKingdoms.chu.dependentSatellites[0].poorHarvestMonths=0;
 const notices=s.log.length;
 advancePrincelyKingdoms(s);advancePrincelyKingdoms(control);
 assert.equal(village.irrigation,false);assert.equal(village.irrigationWork.remaining,2);assert.equal(village.lastPetitionDecision.kind,'irrigation');
 assert.equal(s.factions.han.treasury,control.factions.han.treasury-10);assert.equal(s.factions.han.grain,control.factions.han.grain-2);
 assert.equal(s.log.length,notices);assert.equal(site.owner,'han');
});

test('new Han villages have seeded fictional elders with stable portraits and saved identity',()=>{
 const s=newHanGame('han',{seed:500}),villages=princelyCommunities(princelyKingdom(s,'chu'));
 assert.equal(villages.length,3);
 assert.equal(new Set(villages.map(village=>village.elderId)).size,3);
 for(const village of villages){
  const elder=s.persons[village.elderId];
  assert.equal(elder.role,'village_elder');assert.equal(elder.record,'fictional');assert.equal(elder.villageId,village.id);
  assert.equal(elder.faction,'han');assert.equal(elder.homeland,'chu');
  assert.ok(elder.competence>=45&&elder.competence<=80);assert.ok(elder.loyalty>=45&&elder.loyalty<=80);
  assert.ok(elder.appearanceSeed!=null||elder.portraitSeed!=null);
  assert.deepEqual(elder,s.persons[princelyCommunities(princelyKingdom(newHanGame('han',{seed:500}),'chu')).find(item=>item.id===village.id).elderId]);
 }
 const restored=loadHanSave(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(princelyCommunities(princelyKingdom(restored,'chu')).map(village=>village.elderId),villages.map(village=>village.elderId));
 const legacy=JSON.parse(JSON.stringify(s));delete legacy.princelyCommunityVersion;
 for(const kingdom of Object.values(legacy.princelyKingdoms))for(const village of princelyCommunities(kingdom)){delete legacy.persons[village.elderId];delete legacy.genealogy[village.elderId];delete village.elderId;delete village.elderSerial}
 assert.ok(princelyCommunities(princelyKingdom(loadHanSave(legacy),'chu')).every(village=>village.elderId==null));
});

test('capable satellite elders improve local harvest but cannot create imperial grain',()=>{
 const s=newHanGame('han',{seed:500}),strong=princelyKingdom(s,'chu').dependentSatellites[0];
 const control=loadHanSave(JSON.parse(JSON.stringify(s))),weak=princelyKingdom(control,'chu').dependentSatellites[0];
 s.regions.find(site=>site.id==='chu').grain=4;control.regions.find(site=>site.id==='chu').grain=4;
 strong.security=80;weak.security=80;
 s.persons[strong.elderId].competence=70;control.persons[weak.elderId].competence=69;
 const imperial=s.factions.han.grain;
 advancePrincelyKingdoms(s);advancePrincelyKingdoms(control);
 assert.equal(strong.lastBalance.harvest,weak.lastBalance.harvest+1);
 assert.equal(s.factions.han.grain,imperial,'local subsistence does not manufacture or withdraw imperial grain');
 assert.equal(s.regions.find(site=>site.id==='chu').owner,'han');
});

test('dead or forged elders are replaced locally and foreign courts cannot read Han village petitions',()=>{
 const s=newHanGame('han',{seed:500}),village=princelyKingdom(s,'chu').dependentSatellites[0],oldId=village.elderId;
 s.persons[oldId].alive=false;s.persons[oldId].death=s.year;
 advancePrincelyKingdoms(s);
 assert.notEqual(village.elderId,oldId);assert.equal(s.persons[oldId].alive,false);
 assert.equal(s.persons[village.elderId].villageId,village.id);
 const forged=JSON.parse(JSON.stringify(s));forged.persons[village.elderId].role='emperor';
 const loaded=loadHanSave(forged),newId=princelyKingdom(loaded,'chu').dependentSatellites[0].elderId;
 assert.notEqual(newId,village.elderId);assert.equal(loaded.persons[newId].role,'village_elder');
 const foreign=newHanGame('wusun',{seed:500}),foreignVillage=princelyKingdom(foreign,'chu').dependentSatellites[0];
 foreignVillage.pendingPetition={kind:'watch',requested:{year:foreign.year,month:foreign.month}};
 assert.doesNotMatch(hanCourtHtml(foreign,0),/data-community-petition=/);
});

test('Han kingdoms have princes and appointed chancellors without becoming foreign states',()=>{
 const s=newHanGame('han',{seed:49});
 for(const [region,princeId] of [['huaiyang','liu-qin'],['chu','liu-xiao'],['dongping','liu-yu']]){
  const site=s.regions.find(r=>r.id===region),entry=princelyKingdom(s,region);
  assert.equal(site.owner,'han');assert.equal(entry.princeId,princeId);
  assert.equal(entry.imperialCourt,'han');assert.equal(entry.militaryCommand,'imperial');assert.equal(entry.foreignRelations,'imperial');
  assert.equal(s.persons[site.administratorId].title[0],'Kingdom chancellor');
  assert.notEqual(site.administratorId,princeId);
 }
 assert.equal(princelyKingdom(s,'zhao').princeId,null,'an unattested prince is not invented');
 assert.equal(s.factions.huaiyang,undefined);
 assert.deepEqual(princelyKingdom(s,'chu').recorded,{year:-49,month:1});
});

test('a forged non-Liu prince cannot replace the recorded royal household',()=>{
 const s=newHanGame('han',{seed:49});
 s.persons['shi-gao'].role='prince';s.persons['shi-gao'].fief='chu';
 s.princelyKingdoms.chu.princeId='shi-gao';
 const loaded=loadHanSave(JSON.parse(JSON.stringify(s)));
 assert.equal(princelyKingdom(loaded,'chu').princeId,'liu-xiao');
});

test('court patronage and royal relief spend separate treasuries, change loyalty and survive saves',()=>{
 let s=newHanGame('han',{seed:49}),site=s.regions.find(r=>r.id==='chu'),entry=princelyKingdom(s,'chu');
 const court=s.factions.han.treasury,loyalty=entry.loyalty,local=site.loyalty;
 assert.equal(grantPrincelyPatronage(s,'chu').ok,true);
 assert.equal(s.factions.han.treasury,court-12);assert.equal(entry.householdTreasury,6);
 assert.equal(entry.loyalty,loyalty+7);assert.equal(site.loyalty,local+3);
 assert.equal(grantPrincelyPatronage(s,'chu').reason,'recent');
 assert.equal(fundPrincelyRelief(s,'chu').ok,true);
 assert.equal(entry.householdTreasury,3);assert.equal(site.loyalty,local+9);
 assert.equal(fundPrincelyRelief(s,'chu').reason,'recent');
 s=loadHanSave(JSON.parse(JSON.stringify(s)));entry=princelyKingdom(s,'chu');
 assert.equal(entry.householdTreasury,3);assert.equal(entry.lastPatronage.year,-49);
 assert.equal(entry.lastRelief.month,1);
 assert.equal(s.persons[s.regions.find(r=>r.id==='chu').administratorId].title[0],'Kingdom chancellor');
});

test('a fallen or converted kingdom has no active royal privilege and cannot spend Han money',()=>{
 const s=newHanGame('han',{seed:49}),site=s.regions.find(r=>r.id==='chu');
 site.owner='wusun';const before=s.factions.han.treasury;
 assert.equal(princelyKingdom(s,'chu'),null);assert.equal(grantPrincelyPatronage(s,'chu').ok,false);
 assert.equal(s.factions.han.treasury,before);
 site.owner='han';site.kind='commandery';
 assert.equal(princelyKingdom(s,'chu'),null);
 const zhao=s.regions.find(r=>r.id==='zhao');
 applyEffects(s,'han',focusById('han','han_f3'));
 assert.equal(zhao.kind,'commandery');assert.equal(princelyKingdom(s,'zhao'),null);
});

test('royal households receive bounded monthly grants and low local loyalty erodes prince loyalty',()=>{
 const s=newHanGame('han',{seed:49}),site=s.regions.find(r=>r.id==='chu'),entry=princelyKingdom(s,'chu');
 site.loyalty=35;const before=entry.loyalty;
 tick(s);
 assert.equal(entry.loyalty,before-1);
 assert.ok(entry.householdTreasury>=0&&entry.householdTreasury<=2);
 assert.equal(entry.princeId,'liu-xiao');
});

test('a vacant Han kingdom can petition a real Liu-lineage character without inventing a historical prince',()=>{
 let s=newHanGame('han',{seed:49});
 assert.deepEqual(princelySuccessionCandidates(s,'zhao').map(p=>p.id),['fictional-liu-shang']);
 const before=s.factions.han.treasury;
 assert.equal(petitionPrincelySuccession(s,'zhao','shi-gao').reason,'candidate');
 assert.equal(petitionPrincelySuccession(s,'zhao','fictional-liu-shang').ok,true);
 assert.equal(s.factions.han.treasury,before-8);
 assert.equal(petitionPrincelySuccession(s,'zhao','fictional-liu-shang').reason,'occupied_or_pending');
 s=loadHanSave(JSON.parse(JSON.stringify(s)));
 assert.equal(princelyKingdom(s,'zhao').princeId,null);
 tick(s);tick(s);
 assert.equal(princelyKingdom(s,'zhao').princeId,null);
 tick(s);
 assert.equal(princelyKingdom(s,'zhao').princeId,'fictional-liu-shang');
 assert.equal(s.persons['fictional-liu-shang'].fief,'zhao');
 assert.equal(s.regions.find(r=>r.id==='zhao').owner,'han');
 assert.equal(s.persons[s.regions.find(r=>r.id==='zhao').administratorId].title[0],'Kingdom chancellor');
 assert.equal(princelyKingdom(s,'zhao').militaryCommand,'imperial');
});

test('a succession petition lapses if its candidate dies or the kingdom is lost',()=>{
 const s=newHanGame('han',{seed:49});
 assert.equal(petitionPrincelySuccession(s,'zhao','fictional-liu-shang').ok,true);
 s.persons['fictional-liu-shang'].alive=false;
 tick(s);tick(s);tick(s);
 assert.equal(princelyKingdom(s,'zhao').princeId,null);
 assert.equal(s.persons['fictional-liu-shang'].fief,undefined);
 const second=newHanGame('han',{seed:49});
 assert.equal(petitionPrincelySuccession(second,'zhao','fictional-liu-shang').ok,true);
 second.regions.find(r=>r.id==='zhao').owner='xiongnu';
 tick(second);tick(second);tick(second);
 assert.equal(princelyKingdom(second,'zhao'),null);
 assert.equal(second.persons['fictional-liu-shang'].fief,undefined);
 second.regions.find(r=>r.id==='zhao').owner='han';
 tick(second);
 assert.equal(princelyKingdom(second,'zhao').pendingSuccession,null,'a lost kingdom does not revive an old petition');
 assert.equal(princelyKingdom(second,'zhao').princeId,null);
});

test('royal household faction strengths vary with the seed and survive old-save migration',()=>{
 const first=newHanGame('han',{seed:49}),repeat=newHanGame('han',{seed:49}),other=newHanGame('han',{seed:50});
 const groups=princelyKingdom(first,'huaiyang').householdFactions;
 assert.deepEqual(groups,princelyKingdom(repeat,'huaiyang').householdFactions);
 assert.notDeepEqual(groups,princelyKingdom(other,'huaiyang').householdFactions);
 for(const value of Object.values(groups))assert.ok(Number.isInteger(value)&&value>=30&&value<=70);
 const old=JSON.parse(JSON.stringify(first)),treasury=old.factions.han.treasury;
 delete old.princelyKingdoms.huaiyang.householdFactions;
 old.princelyKingdoms.chu.householdFactions=7;
 const migrated=loadHanSave(old);
 assert.equal(migrated.factions.han.treasury,treasury);
 assert.equal(migrated.regions.find(r=>r.id==='huaiyang').owner,'han');
 assert.ok(princelyKingdom(migrated,'huaiyang').householdFactions.courtStewards>=30);
 assert.ok(princelyKingdom(migrated,'chu').householdFactions.localRetainers>=30);
});

test('supporting court stewards and local retainers spends the correct treasury and changes loyalty',()=>{
 let s=newHanGame('han',{seed:49}),entry=princelyKingdom(s,'chu'),court=s.factions.han.treasury,loyalty=entry.loyalty;
 const courtStrength=entry.householdFactions.courtStewards;
 assert.equal(supportPrincelyHousehold(s,'chu','outsider').reason,'faction');
 assert.equal(supportPrincelyHousehold(s,'chu','courtStewards').ok,true);
 assert.equal(s.factions.han.treasury,court-8);
 assert.equal(entry.householdFactions.courtStewards,Math.min(100,courtStrength+12));
 assert.equal(entry.loyalty,loyalty+2);
 assert.equal(supportPrincelyHousehold(s,'chu','localRetainers').reason,'recent');
 s=loadHanSave(JSON.parse(JSON.stringify(s)));entry=princelyKingdom(s,'chu');
 assert.equal(entry.lastHouseholdSupport.faction,'courtStewards');
 assert.equal(supportPrincelyHousehold(s,'chu','courtStewards').reason,'recent');
 const huaiyang=princelyKingdom(s,'huaiyang'),site=s.regions.find(r=>r.id==='huaiyang');
 assert.equal(grantPrincelyPatronage(s,'huaiyang').ok,true);
 const beforeFunds=huaiyang.householdTreasury,beforeLocal=site.loyalty,beforeRoyal=huaiyang.loyalty;
 assert.equal(supportPrincelyHousehold(s,'huaiyang','localRetainers').ok,true);
 assert.equal(huaiyang.householdTreasury,beforeFunds-3);
 assert.equal(site.loyalty,Math.min(100,beforeLocal+5));
 assert.equal(huaiyang.loyalty,beforeRoyal-2);
 assert.equal(princelyKingdom(s,'zhao').householdFactions,undefined);
 assert.equal(supportPrincelyHousehold(s,'zhao','courtStewards').reason,'vacant');
});

test('household balance affects monthly royal loyalty without transferring command or title',()=>{
 const base=newHanGame('han',{seed:49}),court=loadHanSave(JSON.parse(JSON.stringify(base))),local=loadHanSave(JSON.parse(JSON.stringify(base)));
 for(const s of [court,local])s.regions.find(r=>r.id==='huaiyang').loyalty=60;
 Object.assign(princelyKingdom(court,'huaiyang').householdFactions,{courtStewards:80,localRetainers:20});
 Object.assign(princelyKingdom(local,'huaiyang').householdFactions,{courtStewards:20,localRetainers:80});
 tick(court);tick(local);
 assert.equal(princelyKingdom(court,'huaiyang').loyalty-princelyKingdom(local,'huaiyang').loyalty,2);
 for(const s of [court,local]){
  assert.equal(s.regions.find(r=>r.id==='huaiyang').owner,'han');
  assert.equal(princelyKingdom(s,'huaiyang').militaryCommand,'imperial');
  assert.equal(princelyKingdom(s,'huaiyang').foreignRelations,'imperial');
 }
});

test('seeded dependent communities remain local Han settlements and old saves gain bounded records',()=>{
 const first=newHanGame('han',{seed:49}),repeat=newHanGame('han',{seed:49}),other=newHanGame('han',{seed:50});
 const community=princelyKingdom(first,'chu').dependentCommunity;
 assert.deepEqual(community,princelyKingdom(repeat,'chu').dependentCommunity);
 assert.notDeepEqual(community,princelyKingdom(other,'chu').dependentCommunity);
 assert.equal(community.parentRegion,'chu');assert.equal(community.affiliation,'han');assert.equal(community.record,'fictional');
 assert.ok(community.population>=350&&community.population<=1200);
 assert.ok(community.foodStock>=0&&community.foodStock<=12);
 assert.equal(first.factions[community.id],undefined,'a dependent village is not another country');
 const name=[...community.name];tick(first);assert.deepEqual(community.name,name,'the village name does not change with the month');
 const old=JSON.parse(JSON.stringify(first));delete old.princelyKingdoms.chu.dependentCommunity;
 old.princelyKingdoms.huaiyang.dependentCommunity={id:'foreign-state',parentRegion:'wrong',population:999999,foodStock:99,satisfaction:900,security:-10};
 const loaded=loadHanSave(old);
 assert.equal(princelyKingdom(loaded,'chu').dependentCommunity.parentRegion,'chu');
 assert.equal(loaded.regions.find(r=>r.id==='chu').owner,'han');
 const bounded=princelyKingdom(loaded,'huaiyang').dependentCommunity;
 assert.equal(bounded.id,'royal-community:huaiyang');assert.equal(bounded.parentRegion,'huaiyang');
 assert.equal(bounded.population,1200);assert.equal(bounded.foodStock,12);
 assert.equal(bounded.satisfaction,100);assert.equal(bounded.security,0);
});

test('community grain comes from real Han reserves, consumes food monthly and survives saves',()=>{
 let s=newHanGame('han',{seed:49}),entry=princelyKingdom(s,'chu');
 assert.equal(provisionPrincelyCommunity(s,'chu').reason,'resources');
 assert.equal(grantPrincelyPatronage(s,'chu').ok,true);
 const grain=s.factions.han.grain,funds=entry.householdTreasury,food=entry.dependentCommunity.foodStock;
 assert.equal(provisionPrincelyCommunity(s,'chu').ok,true);
 assert.equal(s.factions.han.grain,grain-2);assert.equal(entry.householdTreasury,funds-3);
 assert.equal(entry.dependentCommunity.foodStock,food+2);
 assert.equal(provisionPrincelyCommunity(s,'chu').reason,'recent');
 s=loadHanSave(JSON.parse(JSON.stringify(s)));entry=princelyKingdom(s,'chu');
 assert.equal(entry.dependentCommunity.foodStock,food+2);
 tick(s);
 assert.equal(entry.dependentCommunity.lastBalance.eaten,entry.dependentCommunity.population>=800?2:1);
 assert.ok(entry.dependentCommunity.foodStock>=0&&entry.dependentCommunity.foodStock<=12);
 const low=newHanGame('han',{seed:49}),lowSite=low.regions.find(r=>r.id==='chu'),lowCommunity=princelyKingdom(low,'chu').dependentCommunity;
 lowCommunity.security=1;lowSite.unrest=40;tick(low);
 assert.equal(lowCommunity.security,0);
 assert.ok(lowCommunity.lastBalance.harvest<=2,'unsafe settlement harvest is reduced');
 const before=s.factions.han.grain;s.regions.find(r=>r.id==='chu').owner='wusun';
 assert.equal(provisionPrincelyCommunity(s,'chu').reason,'vacant');
 assert.equal(s.factions.han.grain,before);
});

test('AI Han provisions a hungry dependent community with the same finite resources without leaking its village',()=>{
 const s=newHanGame('wusun',{seed:49}),baseline=loadHanSave(JSON.parse(JSON.stringify(s)));
 const entry=princelyKingdom(s,'chu'),control=princelyKingdom(baseline,'chu');
 entry.householdTreasury=4;control.householdTreasury=4;
 entry.dependentCommunity.foodStock=0;control.dependentCommunity.foodStock=5;
 const messages=s.log.length;
 assert.equal(provisionPrincelyCommunity(s,'chu').reason,'authority');
 advancePrincelyKingdoms(s);advancePrincelyKingdoms(baseline);
 assert.equal(s.factions.han.grain,baseline.factions.han.grain-2);
 assert.equal(entry.householdTreasury,control.householdTreasury-3);
 assert.equal(entry.lastCommunityProvision.month,s.month);
 assert.equal(s.log.length,messages,'the foreign player does not receive a private Han village notice');
 const poor=newHanGame('wusun',{seed:49});
 princelyKingdom(poor,'chu').householdTreasury=4;princelyKingdom(poor,'chu').dependentCommunity.foodStock=0;
 poor.factions.han.grain=1;advancePrincelyKingdoms(poor);
 assert.equal(princelyKingdom(poor,'chu').lastCommunityProvision,undefined);
});

test('each kingdom keeps two distinct seeded Han communities across old-save upgrades',()=>{
 const s=newHanGame('han',{seed:49}),entry=princelyKingdom(s,'chu');
 const first=JSON.parse(JSON.stringify(entry.dependentCommunity)),outer=JSON.parse(JSON.stringify(entry.dependentOutpost));
 assert.equal(outer.id,'royal-community:chu:outer');
 assert.equal(outer.parentRegion,'chu');assert.equal(outer.affiliation,'han');assert.equal(outer.record,'fictional');
 assert.notDeepEqual(outer.name,first.name);
 assert.ok(outer.population>=350&&outer.population<=850);
 assert.equal(s.factions[outer.id],undefined);
 const repeat=princelyKingdom(newHanGame('han',{seed:49}),'chu');
 assert.deepEqual(repeat.dependentOutpost,outer);
 const old=JSON.parse(JSON.stringify(s));delete old.princelyKingdoms.chu.dependentOutpost;
 const upgraded=princelyKingdom(loadHanSave(old),'chu');
 assert.deepEqual(upgraded.dependentCommunity,first,'the older village and its resources survive upgrade');
 assert.deepEqual(upgraded.dependentOutpost,outer,'the second village is deterministic');
 const forged=JSON.parse(JSON.stringify(s));
 forged.princelyKingdoms.chu.dependentOutpost={id:'foreign',parentRegion:'wrong',affiliation:'independent',record:'historical',population:9000,foodStock:99,satisfaction:-5,security:999};
 const bounded=princelyKingdom(loadHanSave(forged),'chu').dependentOutpost;
 assert.equal(bounded.id,outer.id);assert.equal(bounded.parentRegion,'chu');assert.equal(bounded.affiliation,'han');assert.equal(bounded.record,'fictional');
 assert.equal(bounded.population,850);assert.equal(bounded.foodStock,12);assert.equal(bounded.satisfaction,0);assert.equal(bounded.security,100);
});

test('the second community has separate subsistence and spends actual royal and Han reserves',()=>{
 let s=newHanGame('han',{seed:49}),entry=princelyKingdom(s,'chu');
 assert.equal(grantPrincelyPatronage(s,'chu').ok,true);
 const grain=s.factions.han.grain,funds=entry.householdTreasury,firstFood=entry.dependentCommunity.foodStock,outerFood=entry.dependentOutpost.foodStock;
 assert.equal(provisionPrincelyCommunity(s,'chu','royal-community:chu:outer').ok,true);
 assert.equal(entry.dependentCommunity.foodStock,firstFood);
 assert.equal(entry.dependentOutpost.foodStock,outerFood+2);
 assert.equal(s.factions.han.grain,grain-2);assert.equal(entry.householdTreasury,funds-3);
 assert.equal(provisionPrincelyCommunity(s,'chu').reason,'recent','one household cannot provision both villages at once');
 assert.equal(provisionPrincelyCommunity(s,'chu','royal-community:chu:forged').reason,'community');
 s=loadHanSave(JSON.parse(JSON.stringify(s)));entry=princelyKingdom(s,'chu');
 assert.equal(entry.dependentOutpost.foodStock,outerFood+2);
 tick(s);
 for(const community of [entry.dependentCommunity,entry.dependentOutpost]){
  assert.equal(community.lastBalance.eaten,community.population>=800?2:1);
  assert.ok(community.foodStock>=0&&community.foodStock<=12);
 }
});

test('foreign-controlled campaign Han AI can aid its hungry outer settlement without an information leak',()=>{
 const s=newHanGame('wusun',{seed:49}),entry=princelyKingdom(s,'chu');
 entry.householdTreasury=4;entry.dependentCommunity.foodStock=8;entry.dependentOutpost.foodStock=0;
 const beforeGrain=s.factions.han.grain,beforeLog=s.log.length;
 advancePrincelyKingdoms(s);
 assert.equal(entry.lastCommunityProvision.month,s.month);
 assert.equal(s.factions.han.grain,beforeGrain-2);
 assert.ok(entry.dependentOutpost.foodStock>=2);
 assert.equal(s.log.length,beforeLog);
});

test('seeded household factions have persistent fictional people with distinct local offices and portraits',()=>{
 const s=newHanGame('han',{seed:49}),entry=princelyKingdom(s,'chu');
 const ids=Object.values(entry.householdOfficerIds);
 assert.equal(ids.length,2);assert.equal(new Set(ids).size,2);
 for(const group of ['courtStewards','localRetainers']){
  const id=entry.householdOfficerIds[group],person=s.persons[id];
  assert.equal(person.householdGroup,group);assert.equal(person.householdRegion,'chu');
  assert.equal(person.role,'household_officer');assert.equal(person.faction,'han');assert.equal(person.record,'fictional');
  assert.equal(person.homeland,'chu');assert.ok(Number.isSafeInteger(person.appearanceSeed));
  assert.equal(s.genealogy[id].id,id);
 }
 const repeat=princelyKingdom(newHanGame('han',{seed:49}),'chu');
 assert.deepEqual(entry.householdOfficerIds,repeat.householdOfficerIds);
 assert.deepEqual(s.persons[ids[0]].name,newHanGame('han',{seed:49}).persons[ids[0]].name);
 const saved=loadHanSave(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(princelyKingdom(saved,'chu').householdOfficerIds,entry.householdOfficerIds);
 assert.deepEqual(saved.persons[ids[1]].name,s.persons[ids[1]].name);
});

test('household support affects its named officer and a deceased leader is replaced without changing Han rule',()=>{
 const s=newHanGame('han',{seed:49}),entry=princelyKingdom(s,'chu');
 const court=s.persons[entry.householdOfficerIds.courtStewards],local=s.persons[entry.householdOfficerIds.localRetainers];
 const courtBefore=court.loyalty,localBefore=local.loyalty;
 assert.equal(supportPrincelyHousehold(s,'chu','courtStewards').ok,true);
 assert.equal(court.loyalty,courtBefore+4);assert.equal(local.loyalty,localBefore-2);
 const previous=entry.householdOfficerIds.localRetainers;local.alive=false;local.death=s.year;
 const oldSave=JSON.parse(JSON.stringify(s));
 delete oldSave.princelyKingdoms.chu.householdOfficerIds;
 delete oldSave.princelyKingdoms.chu.householdOfficerSerials;
 const restored=loadHanSave(JSON.parse(JSON.stringify(s))),replacement=princelyKingdom(restored,'chu').householdOfficerIds.localRetainers;
 assert.notEqual(replacement,previous);assert.equal(restored.persons[replacement].alive,true);
 assert.equal(restored.persons[previous].alive,false);assert.equal(restored.regions.find(r=>r.id==='chu').owner,'han');
 assert.equal(princelyKingdom(restored,'chu').militaryCommand,'imperial');
 const legacy=princelyKingdom(loadHanSave(oldSave),'chu');
 assert.equal(legacy.householdOfficerIds.courtStewards,entry.householdOfficerIds.courtStewards,'old saves relink their existing leader without duplicating the person');
 const forged=JSON.parse(JSON.stringify(s)),emperor=forged.throne.orthodox,role=forged.persons[emperor].role;
 forged.princelyKingdoms.chu.householdOfficerIds.courtStewards=emperor;
 const safe=loadHanSave(forged);
 assert.notEqual(princelyKingdom(safe,'chu').householdOfficerIds.courtStewards,emperor);
 assert.equal(safe.persons[emperor].role,role);
});

test('a capable named household leader influences group strength without moving territory',()=>{
 const base=newHanGame('han',{seed:49}),skilled=loadHanSave(JSON.parse(JSON.stringify(base))),weak=loadHanSave(JSON.parse(JSON.stringify(base)));
 const a=princelyKingdom(skilled,'chu'),b=princelyKingdom(weak,'chu');
 skilled.persons[a.householdOfficerIds.courtStewards].competence=80;
 weak.persons[b.householdOfficerIds.courtStewards].competence=45;
 skilled.persons[a.householdOfficerIds.courtStewards].loyalty=60;
 weak.persons[b.householdOfficerIds.courtStewards].loyalty=60;
 advancePrincelyKingdoms(skilled);advancePrincelyKingdoms(weak);
 assert.equal(a.householdFactions.courtStewards,b.householdFactions.courtStewards+1);
 assert.equal(skilled.regions.find(r=>r.id==='chu').owner,'han');
 assert.equal(a.foreignRelations,'imperial');
});

test('low-security village petitions reach the Han court and a funded watch post uses finite treasury',()=>{
 const s=newHanGame('han',{seed:49}),site=s.regions.find(r=>r.id==='chu'),entry=princelyKingdom(s,'chu'),village=entry.dependentCommunity;
 site.loyalty=50;site.unrest=0;village.security=45;
 advancePrincelyKingdoms(s);
 assert.equal(village.pendingPetition.kind,'watch');
 const html=hanCourtHtml(s,0);
 assert.match(html,/Village petitions/);assert.match(html,/Fund watch post · 8 treasury/);
 assert.match(html,/royal-community:chu/);
 assert.equal(respondPrincelyCommunityPetition(s,'chu','royal-community:chu:forged','fund').reason,'petition');
 site.siege={attacker:'wusun'};assert.equal(respondPrincelyCommunityPetition(s,'chu',village.id,'fund').reason,'siege');site.siege=null;
 const before={treasury:s.factions.han.treasury,security:village.security,satisfaction:village.satisfaction,loyalty:site.loyalty};
 assert.equal(respondPrincelyCommunityPetition(s,'chu',village.id,'fund').ok,true);
 assert.equal(s.factions.han.treasury,before.treasury-8);
 assert.equal(village.security,before.security+12);assert.equal(village.satisfaction,before.satisfaction+3);
 assert.equal(site.loyalty,before.loyalty+1);assert.equal(village.watchPost,true);assert.equal(village.pendingPetition,null);
 const saved=loadHanSave(JSON.parse(JSON.stringify(s))),restored=princelyKingdom(saved,'chu').dependentCommunity;
 assert.equal(restored.watchPost,true);assert.equal(restored.lastPetitionDecision.decision,'fund');
 saved.regions.find(r=>r.id==='chu').loyalty=50;saved.regions.find(r=>r.id==='chu').unrest=0;restored.security=50;
 advancePrincelyKingdoms(saved);assert.equal(restored.security,51,'the built post improves security each month');
});

test('an underfed dependent village petitions for finite public grain even with a vacant prince',()=>{
 const s=newHanGame('han',{seed:49}),site=s.regions.find(r=>r.id==='zhao'),entry=princelyKingdom(s,'zhao'),village=entry.dependentCommunity;
 assert.equal(entry.princeId,null);
 site.grain=0;village.foodStock=0;village.security=80;village.watchPost=true;
 advancePrincelyKingdoms(s);
 assert.equal(village.pendingPetition.kind,'food');
 assert.match(hanCourtHtml(s,0),/Send grain relief · 4 treasury \+ 2 grain/);
 s.factions.han.grain=1;
 assert.equal(respondPrincelyCommunityPetition(s,'zhao',village.id,'fund').reason,'grain','the request cannot mint public grain');
 s.factions.han.grain=2;
 const before={treasury:s.factions.han.treasury,grain:s.factions.han.grain,food:village.foodStock,satisfaction:village.satisfaction,loyalty:site.loyalty};
 const result=respondPrincelyCommunityPetition(s,'zhao',village.id,'fund');
 assert.equal(result.ok,true);assert.equal(result.kind,'food');
 assert.equal(s.factions.han.treasury,before.treasury-4);assert.equal(s.factions.han.grain,0);
 assert.equal(village.foodStock,before.food+2);assert.equal(village.satisfaction,before.satisfaction+5);assert.equal(site.loyalty,before.loyalty+1);
 assert.equal(village.pendingPetition,null);assert.equal(village.lastPetitionDecision.kind,'food');
 const loaded=loadHanSave(JSON.parse(JSON.stringify(s)));
 assert.equal(princelyKingdom(loaded,'zhao').dependentCommunity.foodStock,village.foodStock);
 assert.equal(princelyKingdom(loaded,'zhao').dependentCommunity.lastPetitionDecision.kind,'food');
 advancePrincelyKingdoms(loaded);
 assert.equal(princelyKingdom(loaded,'zhao').dependentCommunity.pendingPetition,null,'one decision cannot be repeated in the same year');
});

test('declined grain relief reduces local confidence and Han AI can answer its own village',()=>{
 const s=newHanGame('han',{seed:49}),site=s.regions.find(r=>r.id==='chu'),village=princelyKingdom(s,'chu').dependentOutpost;
 site.grain=0;village.population=850;village.foodStock=0;village.security=80;village.watchPost=true;
 advancePrincelyKingdoms(s);
 assert.equal(village.pendingPetition.kind,'food');
 const before={grain:s.factions.han.grain,satisfaction:village.satisfaction,loyalty:site.loyalty};
 assert.equal(respondPrincelyCommunityPetition(s,'chu',village.id,'decline').ok,true);
 assert.equal(s.factions.han.grain,before.grain);assert.equal(village.satisfaction,before.satisfaction-4);assert.equal(site.loyalty,before.loyalty-1);
 advancePrincelyKingdoms(s);assert.equal(village.pendingPetition,null);

 const foreign=newHanGame('wusun',{seed:49}),otherSite=foreign.regions.find(r=>r.id==='chu'),other=princelyKingdom(foreign,'chu').dependentCommunity;
 for(const kingdom of Object.values(foreign.princelyKingdoms))for(const community of [kingdom.dependentCommunity,kingdom.dependentOutpost]){community.foodStock=8;community.security=80;community.watchPost=true}
 otherSite.grain=0;other.population=1000;other.foodStock=0;
 const control=loadHanSave(JSON.parse(JSON.stringify(foreign)));princelyKingdom(control,'chu').dependentCommunity.foodStock=8;
 const logs=foreign.log.length;
 advancePrincelyKingdoms(foreign);advancePrincelyKingdoms(control);
 assert.equal(other.pendingPetition,null);assert.equal(other.lastPetitionDecision.kind,'food');
 assert.equal(other.foodStock,2);assert.equal(foreign.factions.han.grain,control.factions.han.grain-2);assert.equal(foreign.factions.han.treasury,control.factions.han.treasury-4);
 assert.equal(foreign.log.length,logs,'a foreign player receives no private Han village report');
});

test('declining a village petition costs satisfaction and cannot instantly create another request',()=>{
 const s=newHanGame('han',{seed:49}),entry=princelyKingdom(s,'chu'),village=entry.dependentOutpost;
 village.security=40;advancePrincelyKingdoms(s);
 assert.equal(village.pendingPetition.kind,'watch');
 const before={treasury:s.factions.han.treasury,satisfaction:village.satisfaction};
 assert.equal(respondPrincelyCommunityPetition(s,'chu',village.id,'decline').ok,true);
 assert.equal(s.factions.han.treasury,before.treasury);assert.equal(village.satisfaction,before.satisfaction-3);
 assert.equal(village.watchPost,false);assert.equal(village.pendingPetition,null);
 advancePrincelyKingdoms(s);assert.equal(village.pendingPetition,null);
 s.year++;advancePrincelyKingdoms(s);assert.equal(village.pendingPetition.kind,'watch');
 s.factions.han.treasury=0;assert.equal(respondPrincelyCommunityPetition(s,'chu',village.id,'fund').reason,'treasury');
 assert.equal(village.pendingPetition.kind,'watch');
 const forged=JSON.parse(JSON.stringify(s));forged.princelyKingdoms.chu.dependentOutpost.pendingPetition.requested.year=s.year+2;
 assert.equal(princelyKingdom(loadHanSave(forged),'chu').dependentOutpost.pendingPetition,null);
 s.regions.find(r=>r.id==='chu').owner='wusun';
 assert.equal(respondPrincelyCommunityPetition(s,'chu',village.id,'fund').reason,'kingdom');
 advancePrincelyKingdoms(s);assert.equal(village.pendingPetition,null,'losing the kingdom removes the court request');
});

test('a foreign-player campaign lets Han AI fund its own low-security village without disclosing it',()=>{
 const s=newHanGame('wusun',{seed:49}),control=loadHanSave(JSON.parse(JSON.stringify(s)));
 for(const state of [s,control])for(const entry of Object.values(state.princelyKingdoms))for(const community of [entry.dependentCommunity,entry.dependentOutpost]){community.security=80;community.watchPost=true}
 const village=princelyKingdom(s,'chu').dependentCommunity,other=princelyKingdom(control,'chu').dependentCommunity;
 village.watchPost=false;village.security=40;other.watchPost=false;
 const logs=s.log.length;s.factions.han.treasury=100;control.factions.han.treasury=100;
 assert.equal(respondPrincelyCommunityPetition(s,'chu',village.id,'fund').reason,'authority');
 advancePrincelyKingdoms(s);advancePrincelyKingdoms(control);
 assert.equal(village.watchPost,true);assert.equal(other.watchPost,false);
 assert.equal(s.factions.han.treasury,control.factions.han.treasury-8);
 assert.equal(s.log.length,logs,'foreign players do not receive a private Han petition');
 const poor=newHanGame('wusun',{seed:49}),p=princelyKingdom(poor,'chu').dependentCommunity;
 for(const entry of Object.values(poor.princelyKingdoms))for(const community of [entry.dependentCommunity,entry.dependentOutpost]){community.security=80;community.watchPost=true}
 p.security=40;p.watchPost=false;poor.factions.han.treasury=0;advancePrincelyKingdoms(poor);
 assert.equal(p.watchPost,false);assert.equal(p.pendingPetition.kind,'watch');
});
