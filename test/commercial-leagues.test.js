import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {proposeCommercialLeague,answerCommercialLeagueOffer,advanceCommercialLeagueOffers,advanceCommercialLeagues,leaveCommercialLeague,proposeCommercialLeaguesAI,commercialLeagueTradeAccess,dissolveCommercialLeague,setCommercialImportFocus,commercialImportFocus} from '../commercial-leagues.js?v=city-league-2';
import {commercialLeagueCouncilHtml} from '../commercial-league-council-ui.js?v=world-main-merge-1';
import {quoteTrade,placeTradeOrder,advanceMarkets} from '../trade-markets.js?v=world-main-merge-1';
import {militaryAccessStatus,nonMilitaryAccessStatus} from '../border-access.js?v=world-main-merge-1';
import {syncCommercialLeagueLetters,syncCommercialLeagueCargoLetters,replyToLetter} from '../epistulae.js?v=world-main-merge-1';
import {knownOrganizations,organizationMapColor} from '../map-lab/organization-map.js';
import {observeDiplomacy} from '../diplomatic-knowledge.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {inspectState} from '../inspector-diagnostics.js';
import {configureStartingDifficulty} from '../difficulty.js';
import {startLocalCampaign,localCampaignCity} from '../local-campaign.js';
import {commercialContact} from '../commercial-leagues.js?v=city-league-2';
import {localCityMarket} from '../local-city-markets.js';
import {rememberTreatyCopy} from '../treaty-observation.js?v=treaty-observation-1';

const roll=()=>.5;
function arrange(leader='caesar'){
 const s=newGame('caesar'),members=['caesar','egypt','numidia'].filter(id=>id!==leader);
 for(const [a,b] of [['caesar','egypt'],['caesar','numidia'],['egypt','numidia']])s.relations[[a,b].sort().join(':')]=35;
 s.world.diplomaticKnowledge[leader]||={};
 for(const id of members)s.world.diplomaticKnowledge[leader][`contact:${id}`]={id:`contact:${id}`,kind:'agreement',status:'active',parties:[leader,id],year:s.year,month:s.month};
 return {s,members};
}
function advance(s,n=1){for(let i=0;i<n;i++){s.month++;if(s.month>12){s.month=1;s.year++}advanceCommercialLeagueOffers(s,roll)}}
function advanceTrade(s,n=1){for(let i=0;i<n;i++){s.month++;if(s.month>12){s.month=1;s.year++}advanceCommercialLeagues(s)}}

test('a player city may lead a three-party trading league without acquiring theater sovereignty',()=>{
 const s=configureStartingDifficulty(newGame('caesar'),'standard',false,{localSeed:6});
 startLocalCampaign(s,'generated:anatolia');
 const city=localCampaignCity(s),host=s.regions.find(region=>region.id===city.theater),hostOwner=host.owner;
 assert.equal(city.controller,s.player);
 assert.equal(s.regions.some(region=>region.owner===s.player),false);
 assert.equal(commercialContact(s,s.player,'armenia'),true);
 assert.equal(commercialContact(s,s.player,'galatia'),true);
 for(const other of ['armenia','galatia'])s.relations[[s.player,other].sort().join(':')]=40;
 const treasury=city.treasury;
 const proposal=proposeCommercialLeague(s,s.player,['armenia','galatia'],{name:'League of Xanthion Roads'});
 assert.equal(proposal.ok,true,JSON.stringify(proposal));
 assert.equal(city.treasury,treasury-3);
 advance(s,4);
 const league=s.world.commercialLeagues[0];
 assert.ok(league);
 assert.deepEqual(league.parties,[s.player,'armenia','galatia']);
 assert.equal(setCommercialImportFocus(s,league.id,s.player,'iron').ok,true);
 assert.match(commercialLeagueCouncilHtml(s,'en',id=>id,x=>x),/value="iron" selected/);
 assert.equal(setCommercialImportFocus(s,league.id,s.player,'food').ok,true);
 assert.match(commercialLeagueCouncilHtml(s,'en',id=>id,x=>x),/value="food" selected/);
 assert.equal(city.treasury,treasury-6);
 assert.equal(s.factions[s.player].treasury,city.treasury);
 assert.equal(host.owner,hostOwner);
 assert.equal(militaryAccessStatus(s,s.player,'armenia','armenia').allowed,false);
 assert.equal(commercialLeagueTradeAccess(s,s.player,'armenia'),true);
 assert.equal(validPlayableCampaign(s),true);
 assert.equal(upgradeSave(structuredClone(s)).world.commercialLeagues[0].parties[0],s.player);
 s.wars=[];s.month=6;city.food=40;s.factions[s.player].food=40;
 s.factions.armenia.food=20;s.factions.galatia.food=28;
 advanceCommercialLeagues(s);
 assert.equal(league.transfers.length,1);
 const cargo=league.transfers[0];
 assert.equal(cargo.from,s.player);
 assert.equal(city.food,37);
 assert.equal(s.factions[s.player].food,city.food);
 assert.equal(validPlayableCampaign(s),true);
 assert.equal(inspectState(s).some(item=>item.code==='invalid-commercial-league-cargo'),false);
 advanceTrade(s,cargo.remaining);
 assert.equal(cargo.status,'delivered');
 assert.equal(s.factions[s.player].treasury,city.treasury);
 assert.equal(host.owner,hostOwner);
 s.month=9;city.food=15;s.factions[s.player].food=15;
 s.factions.armenia.food=40;s.factions.galatia.food=28;
 const beforeBuying=city.treasury;
 advanceCommercialLeagues(s);
 const incoming=league.transfers.at(-1);
 assert.equal(incoming.to,s.player);
 assert.equal(city.treasury,beforeBuying-2);
 advanceTrade(s,incoming.remaining);
 assert.equal(incoming.status,'delivered');
 assert.equal(city.food,18);
 assert.equal(s.factions[s.player].food,city.food);
});

test('a playable city trades its own finite goods without using its host theater inventory',()=>{
 for(const direction of ['import','export']){
  const s=configureStartingDifficulty(newGame('caesar'),'standard',false,{localSeed:6});
  startLocalCampaign(s,'generated:anatolia');
  const city=localCampaignCity(s),cityMarket=localCityMarket(s,s.player);
  for(const other of ['armenia','galatia'])s.relations[[s.player,other].sort().join(':')]=40;
  assert.equal(proposeCommercialLeague(s,s.player,['armenia','galatia']).ok,true);
  advance(s,4);const league=s.world.commercialLeagues[0];
  s.month=6;s.wars=[];
  cityMarket.lastTick=s.year*12+s.month;
  for(const member of league.parties)s.factions[member].food=28;
  const good=direction==='import'?'iron':'timber',source=direction==='import'?'armenia':s.player,buyer=direction==='import'?s.player:'armenia';
  for(const region of s.regions.filter(region=>league.parties.includes(region.owner)))s.markets.regions[region.id].goods[good].stock=0;
  cityMarket.goods[good].stock=0;
  if(source===s.player)cityMarket.goods[good].stock=12;
  else s.markets.regions.armenia.goods[good].stock=12;
  const hostStock=s.markets.regions[city.theater].goods[good].stock;
  const buyerStock=buyer===s.player?cityMarket.goods[good].stock:s.markets.regions.armenia.goods[good].stock;
  const sellerTreasury=s.factions[source].treasury,buyerTreasury=s.factions[buyer].treasury;
  assert.equal(setCommercialImportFocus(s,league.id,buyer,good).ok,true);
  advanceCommercialLeagues(s);
  const cargo=league.transfers[0];
  assert.equal(cargo?.commodity,good);assert.equal(cargo.from,source);assert.equal(cargo.to,buyer);
  assert.equal(cityMarket.goods[good].stock,direction==='export'?11:0);
  assert.equal(s.markets.regions[city.theater].goods[good].stock,hostStock);
  assert.equal(s.factions[buyer].treasury,buyerTreasury-cargo.price);
  assert.equal(validPlayableCampaign(s),true);
  const forged=structuredClone(s);localCityMarket(forged,forged.player).goods[good].stock=-1;
  assert.equal(validPlayableCampaign(forged),false);
  assert.ok(inspectState(forged).some(item=>item.code==='invalid-local-city-market'));
  const restored=upgradeSave(structuredClone(s));
  assert.equal(validPlayableCampaign(restored),true);
  assert.equal(localCityMarket(restored,restored.player).goods[good].stock,cityMarket.goods[good].stock);
  advanceTrade(s,cargo.remaining);
  assert.equal(cargo.status,'delivered');
  assert.equal((buyer===s.player?cityMarket:s.markets.regions.armenia).goods[good].stock>=buyerStock+1,true);
  assert.equal(s.factions[source].treasury,sellerTreasury+cargo.price);
  assert.equal(s.regions.find(region=>region.id===city.theater).owner,'senate');
 }
});

test('commercial league requires contact, separate consent and real dues',()=>{
 const {s,members}=arrange(),before=Object.fromEntries(['caesar',...members].map(id=>[id,s.factions[id].treasury]));
 assert.equal(proposeCommercialLeague(s,'caesar',['egypt','egypt']).ok,false);
 assert.equal(proposeCommercialLeague(s,'caesar',members,{name:123}).reason,'name');
 const result=proposeCommercialLeague(s,'caesar',members,{name:'League of Three Ports'});
 assert.ok(result.ok,JSON.stringify(result));
 assert.equal(s.factions.caesar.treasury,before.caesar-3);
 assert.equal(s.world.commercialLeagues.length,0);
 advance(s,4);
 const c=s.world.commercialLeagues[0];
 assert.equal(c.name,'League of Three Ports');
 assert.deepEqual(c.foundingMembers,['caesar','egypt','numidia']);
 assert.equal(c.charter.militaryObligations,'none');
 assert.equal(c.charter.trade,'mutual_market_access_and_quarterly_surplus_transfer');
 assert.equal(c.reserve,9);
 assert.equal(s.factions.caesar.treasury,before.caesar-6);
 assert.equal(s.factions.egypt.treasury,before.egypt-3);
 assert.equal(s.factions.numidia.treasury,before.numidia-3);
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(knownOrganizations(restored,'caesar').find(x=>x.id===c.id)?.name,c.name);
 const legacy=structuredClone(s);legacy.world.commercialLeagues[0].charter.trade='quarterly_surplus_transfer';legacy.world.commercialLeagues[0].charter.purpose='mutual_food_trade';
 assert.equal(upgradeSave(legacy).world.commercialLeagues[0].charter.trade,c.charter.trade);
 assert.equal(organizationMapColor(['egypt'],knownOrganizations(restored,'caesar').find(x=>x.id===c.id)),'#9673b6');
});

test('player invitation arrives as a letter and requires explicit reply and confirmation',()=>{
 const {s,members}=arrange('egypt'),before=s.factions.caesar.treasury;
 assert.ok(proposeCommercialLeague(s,'egypt',members).ok);
 advance(s,2);syncCommercialLeagueLetters(s);
 const letter=s.mail.messages.find(m=>m.context?.kind==='commercial_league_offer');
 assert.match(letter?.body[0]||'',/measured civilian market good/);
 assert.equal(letter?.delivery,'received');
 assert.ok(replyToLetter(s,letter.id,'accept_commercial_league',{answerCommercialLeagueOffer}).ok);
 assert.equal(s.factions.caesar.treasury,before);
 advance(s,2);
 assert.equal(s.world.commercialLeagues.length,0);
 advance(s,2);syncCommercialLeagueLetters(s);
 assert.equal(s.world.commercialLeagues[0]?.parties.includes('caesar'),true);
 assert.equal(s.factions.caesar.treasury,before-3);
 assert.ok(s.mail.messages.some(m=>m.context?.kind==='commercial_league_result'));
});

test('quarterly league cargo uses a lawful real route and pays only on arrival',()=>{
 const {s,members}=arrange();assert.ok(proposeCommercialLeague(s,'caesar',members).ok);advance(s,4);
 const c=s.world.commercialLeagues[0];s.month=6;s.wars=[];
 s.factions.caesar.food=40;s.factions.egypt.food=20;s.factions.numidia.food=28;
 const before={supplier:s.factions.caesar.treasury,buyer:s.factions.egypt.treasury,reserve:c.reserve};
 advanceCommercialLeagues(s);
 assert.equal(c.transfers.length,1);
 const cargo=c.transfers[0];assert.equal(cargo.status,'transit');assert.ok(cargo.route.length>2);assert.ok(cargo.remaining>1);
 assert.equal(s.factions.caesar.food,37);assert.equal(s.factions.egypt.food,20);
 assert.equal(s.factions.caesar.treasury,before.supplier);
 assert.equal(s.factions.egypt.treasury,before.buyer-2);
 assert.equal(c.reserve,before.reserve-cargo.transport);
 assert.equal(validPlayableCampaign(s),true);
 assert.equal(inspectState(s).some(item=>item.code==='invalid-commercial-league-cargo'),false);
 assert.equal(upgradeSave(structuredClone(s)).world.commercialLeagues[0].transfers[0].remaining,cargo.remaining);
 const broken=structuredClone(s);broken.world.commercialLeagues[0].transfers[0].route[1]='missing-theater';
 assert.equal(validPlayableCampaign(broken),false);
 assert.ok(inspectState(broken).some(item=>item.code==='invalid-commercial-league-cargo'));
 const travelMonths=cargo.remaining;
 advanceCommercialLeagues(s);assert.equal(cargo.remaining,travelMonths,'same month cannot advance cargo twice');
 advanceTrade(s,travelMonths-1);assert.equal(cargo.status,'transit');assert.equal(s.factions.egypt.food,20);
 advanceTrade(s);assert.equal(cargo.status,'delivered');assert.equal(s.factions.egypt.food,23);assert.equal(s.factions.caesar.treasury,before.supplier+2);
 assert.equal(c.transfers.length,1);
 syncCommercialLeagueCargoLetters(s);
 assert.match(s.mail.messages.find(m=>m.id===cargo.mailId)?.body[0]||'',/3 food.*paid to us/);
});

test('a war-blocked league route cannot dispatch and an interrupted cargo loses finite food',()=>{
 const {s,members}=arrange();assert.ok(proposeCommercialLeague(s,'caesar',members).ok);advance(s,4);
 const c=s.world.commercialLeagues[0];s.month=6;s.factions.caesar.food=40;s.factions.egypt.food=20;s.factions.numidia.food=28;
 for(const market of Object.values(s.markets.regions))for(const good of ['timber','iron','horses'])market.goods[good].stock=0;
 const reserve=c.reserve,buyer=s.factions.egypt.treasury;
 advanceCommercialLeagues(s);assert.equal(c.transfers.length,0);assert.equal(s.factions.caesar.food,40);assert.equal(c.reserve,reserve);
 s.wars=[];advanceCommercialLeagues(s);const cargo=c.transfers[0];assert.equal(cargo.status,'transit');
 s.wars.push(['caesar','senate']);advanceTrade(s,3);
 assert.equal(cargo.status,'lost');assert.equal(s.factions.caesar.food,37);assert.equal(s.factions.egypt.food,20);
 assert.equal(s.factions.egypt.treasury,buyer);assert.equal(c.reserve,reserve-cargo.transport);
});

test('a league sends finite timber at the origin price and credits only the destination on arrival',()=>{
 const {s,members}=arrange();assert.ok(proposeCommercialLeague(s,'caesar',members).ok);advance(s,4);
 s.month=6;s.wars=[];
 for(const id of ['caesar','egypt','numidia'])s.factions[id].food=28;
 const origin=s.regions.find(region=>region.owner==='caesar').id,destination=s.regions.find(region=>region.owner==='egypt').id;
 for(const region of s.regions.filter(region=>region.owner==='caesar'))s.markets.regions[region.id].goods.timber.stock=0;
 for(const region of s.regions.filter(region=>region.owner==='egypt'))s.markets.regions[region.id].goods.timber.stock=0;
 s.markets.regions[origin].goods.timber.stock=12;
 const before={buyer:s.factions.egypt.treasury,seller:s.factions.caesar.treasury,reserve:s.world.commercialLeagues[0].reserve};
 advanceCommercialLeagues(s);
 const cargo=s.world.commercialLeagues[0].transfers[0];
 assert.equal(cargo.commodity,'timber');assert.equal(cargo.quantity,1);
 assert.equal(cargo.origin,origin);assert.equal(cargo.destination,destination);
 assert.equal(s.markets.regions[origin].goods.timber.stock,11);
 assert.equal(s.markets.regions[destination].goods.timber.stock,0);
 assert.equal(s.factions.egypt.treasury,before.buyer-cargo.price);
 assert.equal(s.factions.caesar.treasury,before.seller);
 assert.equal(s.world.commercialLeagues[0].reserve,before.reserve-cargo.transport);
 assert.equal(validPlayableCampaign(s),true);
 assert.equal(inspectState(s).some(item=>item.code==='invalid-commercial-league-cargo'),false);
 const loaded=upgradeSave(structuredClone(s));
 assert.equal(loaded.world.commercialLeagues[0].transfers[0].commodity,'timber');
 const corrupt=structuredClone(s);corrupt.world.commercialLeagues[0].transfers[0].quantity=200;
 assert.equal(validPlayableCampaign(corrupt),false);
 assert.ok(inspectState(corrupt).some(item=>item.code==='invalid-commercial-league-cargo'));
 const wrongRoute=structuredClone(s);wrongRoute.world.commercialLeagues[0].transfers[0].route={};
 assert.equal(validPlayableCampaign(wrongRoute),false);
 assert.ok(inspectState(wrongRoute).some(item=>item.code==='invalid-commercial-league-cargo'));
 advanceTrade(s,cargo.remaining);
 assert.equal(cargo.status,'delivered');
 assert.equal(s.markets.regions[destination].goods.timber.stock,1);
 assert.equal(s.factions.caesar.treasury,before.seller+cargo.price);
 syncCommercialLeagueCargoLetters(s);
 const report=s.mail.messages.find(message=>message.id===cargo.mailId);
 assert.equal(report?.context?.kind,'commercial_league_cargo_report');
 assert.equal(report?.created.year,s.year);assert.equal(report?.created.month,s.month);
 assert.match(report?.body[0]||'',/timber.*paid to us/);
 const count=s.mail.messages.length;
 syncCommercialLeagueCargoLetters(s);
 assert.equal(s.mail.messages.length,count);
 assert.equal(upgradeSave(structuredClone(s)).world.commercialLeagues[0].transfers[0].mailId,cargo.mailId);
});

test('a blocked material convoy loses the prepaid stock but refunds its buyer',()=>{
 const {s,members}=arrange();assert.ok(proposeCommercialLeague(s,'caesar',members).ok);advance(s,4);
 s.month=6;s.wars=[];
 for(const id of ['caesar','egypt','numidia'])s.factions[id].food=28;
 const origin=s.regions.find(region=>region.owner==='caesar').id;
 for(const region of s.regions.filter(region=>region.owner==='caesar'))s.markets.regions[region.id].goods.timber.stock=0;
 for(const region of s.regions.filter(region=>region.owner==='egypt'))s.markets.regions[region.id].goods.timber.stock=0;
 s.markets.regions[origin].goods.timber.stock=12;
 const buyer=s.factions.egypt.treasury;
 advanceCommercialLeagues(s);
 const cargo=s.world.commercialLeagues[0].transfers[0];
 assert.equal(cargo.commodity,'timber');
 s.regions.find(region=>region.id===cargo.route[1]).owner='parthia';
 s.wars.push(['caesar','parthia']);
 advanceTrade(s,3);
 assert.equal(cargo.status,'lost');
 assert.equal(s.markets.regions[origin].goods.timber.stock,11);
 assert.equal(s.factions.egypt.treasury,buyer);
 syncCommercialLeagueCargoLetters(s);
 assert.match(s.mail.messages.find(message=>message.id===cargo.mailId)?.body[0]||'',/lost en route/);
 assert.match(s.mail.messages.find(message=>message.id===cargo.mailId)?.body[1]||'',/库存无法收回/);
});

test('iron and horses use the same measured cargo rule and respect export bans',()=>{
 for(const commodity of ['iron','horses']){
  const {s,members}=arrange();assert.ok(proposeCommercialLeague(s,'caesar',members).ok);advance(s,4);
  s.month=6;s.wars=[];
  for(const id of ['caesar','egypt','numidia'])s.factions[id].food=28;
  const origin=s.regions.find(region=>region.owner==='caesar').id;
  for(const region of s.regions.filter(region=>members.includes(region.owner)||region.owner==='caesar'))for(const good of ['timber','iron','horses'])s.markets.regions[region.id].goods[good].stock=0;
  s.markets.regions[origin].goods[commodity].stock=12;
  s.markets.exportRestrictions.caesar=[commodity];
  advanceCommercialLeagues(s);
  assert.equal(s.world.commercialLeagues[0].transfers.length,0);
  s.markets.exportRestrictions.caesar=[];
  advanceCommercialLeagues(s);
  assert.equal(s.world.commercialLeagues[0].transfers[0].commodity,commodity);
  assert.equal(s.markets.regions[origin].goods[commodity].stock,11);
 }
});

test('a member import focus prioritizes a real scarce good over routine food and survives saves',()=>{
 const {s,members}=arrange();assert.ok(proposeCommercialLeague(s,'caesar',members).ok);advance(s,4);
 const league=s.world.commercialLeagues[0];s.month=6;s.wars=[];
 s.factions.caesar.food=40;s.factions.egypt.food=20;s.factions.numidia.food=28;
 for(const region of s.regions.filter(region=>league.parties.includes(region.owner)))s.markets.regions[region.id].goods.iron.stock=0;
 const origin=s.regions.find(region=>region.owner==='caesar').id;
 s.markets.regions[origin].goods.iron.stock=12;
 assert.equal(commercialImportFocus(league,'egypt'),'auto');
 assert.equal(setCommercialImportFocus(s,league.id,'parthia','iron').reason,'membership');
 assert.equal(setCommercialImportFocus(s,league.id,'egypt','gold').reason,'focus');
 const treasury=s.factions.egypt.treasury;
 assert.equal(setCommercialImportFocus(s,league.id,'egypt','iron').ok,true);
 assert.equal(s.factions.egypt.treasury,treasury);
 assert.match(commercialLeagueCouncilHtml({...s,player:'egypt'},'en',id=>id,x=>x),/value="iron" selected/);
 advanceCommercialLeagues(s);
 const cargo=league.transfers[0];
 assert.equal(cargo.commodity,'iron');assert.equal(cargo.to,'egypt');
 assert.equal(s.factions.caesar.food,40);assert.equal(s.factions.egypt.food,20);
 const loaded=upgradeSave(structuredClone(s));
 assert.equal(commercialImportFocus(loaded.world.commercialLeagues[0],'egypt'),'iron');
 assert.equal(validPlayableCampaign(loaded),true);
 const forged=structuredClone(s);forged.world.commercialLeagues[0].importFocus.egypt='gold';
 assert.equal(validPlayableCampaign(forged),false);
 assert.ok(inspectState(forged).some(item=>item.code==='invalid-commercial-import-focus'));
});

test('grain and silk import choices use measured markets and their actual names',()=>{
 for(const commodity of ['grain','silk']){
  const {s,members}=arrange();assert.ok(proposeCommercialLeague(s,'caesar',members).ok);advance(s,4);
  const league=s.world.commercialLeagues[0];s.month=6;s.wars=[];
  s.factions.caesar.food=40;s.factions.egypt.food=20;
  for(const region of s.regions.filter(region=>league.parties.includes(region.owner)))s.markets.regions[region.id].goods[commodity].stock=0;
  const origin=s.regions.find(region=>region.owner==='caesar').id;
  s.markets.regions[origin].goods[commodity].stock=12;
  assert.equal(setCommercialImportFocus(s,league.id,'egypt',commodity).ok,true);
  assert.match(commercialLeagueCouncilHtml({...s,player:'egypt'},'en',id=>id,x=>x),new RegExp(`value="${commodity}" selected`));
  advanceCommercialLeagues(s);
  const cargo=league.transfers[0];assert.equal(cargo.commodity,commodity);assert.equal(cargo.to,'egypt');
  assert.equal(s.markets.regions[origin].goods[commodity].stock,11);
  assert.equal(validPlayableCampaign(upgradeSave(structuredClone(s))),true);
 }
});

test('a convoy reaches a distant blocked leg before waiting, then resumes with its saved cargo',()=>{
 const {s,members}=arrange();assert.ok(proposeCommercialLeague(s,'caesar',members).ok);advance(s,4);
 const c=s.world.commercialLeagues[0];s.month=6;s.wars=[];
 s.factions.caesar.food=40;s.factions.egypt.food=20;s.factions.numidia.food=28;
 advanceCommercialLeagues(s);
 const cargo=c.transfers[0],buyer=s.factions.egypt.treasury;
 assert.ok(cargo.route.indexOf('syria')>=3);
 s.regions.find(region=>region.id==='syria').owner='parthia';
 s.wars.push(['caesar','parthia']);
 advanceTrade(s);
 assert.equal(cargo.leg,1,'a future closed border does not freeze the departure leg');
 s.regions.find(region=>region.id==='cisalpine').owner='senate';
 advanceTrade(s);
 assert.equal(cargo.blockedMonths,0,'losing the coast after departure cannot recall cargo already inland');
 for(let i=0;i<30&&cargo.leg<cargo.route.indexOf('syria')-1;i++)advanceTrade(s);
 assert.equal(cargo.status,'transit');
 const before={leg:cargo.leg,remaining:cargo.remaining};
 advanceTrade(s);
 assert.equal(cargo.leg,before.leg);
 assert.equal(cargo.remaining,before.remaining);
 assert.equal(cargo.blockedMonths,1);
 assert.equal(s.factions.egypt.food,20);
 const loaded=upgradeSave(structuredClone(s));
 assert.equal(validPlayableCampaign(loaded),true);
 assert.equal(loaded.world.commercialLeagues[0].transfers[0].leg,cargo.leg);
 const malformed=structuredClone(loaded);malformed.world.commercialLeagues[0].transfers[0].leg=999;
 assert.equal(validPlayableCampaign(malformed),false);
 assert.ok(inspectState(malformed).some(item=>item.code==='invalid-commercial-league-cargo'));
 s.wars=[];
 for(let i=0;i<30&&cargo.status==='transit';i++)advanceTrade(s);
 assert.equal(cargo.status,'delivered');
 assert.equal(s.factions.egypt.food,23);
 assert.equal(s.factions.egypt.treasury,buyer);
});

test('cargo from older saves keeps its whole-route transit rule',()=>{
 const {s,members}=arrange();assert.ok(proposeCommercialLeague(s,'caesar',members).ok);advance(s,4);
 s.month=6;s.wars=[];s.factions.caesar.food=40;s.factions.egypt.food=20;s.factions.numidia.food=28;
 advanceCommercialLeagues(s);
 const cargo=s.world.commercialLeagues[0].transfers[0];delete cargo.leg;delete cargo.legRemaining;
 assert.equal(validPlayableCampaign(s),true);
 assert.equal(inspectState(s).some(item=>item.code==='invalid-commercial-league-cargo'),false);
 const loaded=upgradeSave(structuredClone(s)),legacy=loaded.world.commercialLeagues[0].transfers[0];
 advanceTrade(loaded,legacy.remaining);
 assert.equal(legacy.status,'delivered');
 assert.equal(loaded.factions.egypt.food,23);
});

test('a winter sea crossing takes longer without changing the prepaid cargo',()=>{
 const summer=arrange().s,winter=arrange().s;
 for(const s of [summer,winter]){
  assert.ok(proposeCommercialLeague(s,'caesar',['egypt','numidia']).ok);advance(s,4);
  s.wars=[];s.factions.numidia.food=40;s.factions.egypt.food=20;s.factions.caesar.food=28;
 }
 summer.month=6;winter.month=12;
 advanceCommercialLeagues(summer);advanceCommercialLeagues(winter);
 const warm=summer.world.commercialLeagues[0].transfers[0],cold=winter.world.commercialLeagues[0].transfers[0];
 assert.ok(warm.route.length>2);assert.deepEqual(cold.route,warm.route);
 assert.ok(cold.route.some((id,i)=>i>0&&['sicilia','africa'].includes(id)));
 assert.ok(cold.remaining>warm.remaining,`winter ${cold.remaining} vs summer ${warm.remaining}`);
 assert.equal(winter.factions.numidia.food,37);assert.equal(winter.factions.egypt.food,20);
 assert.equal(validPlayableCampaign(winter),true);
});

test('a league opens real commodity markets among members but never army transit',()=>{
 const s=newGame('armenia');s.wars=[];
 for(const [a,b] of [['armenia','parthia'],['armenia','galatia'],['galatia','parthia']])s.relations[[a,b].sort().join(':')]=40;
 s.world.diplomaticKnowledge.armenia||={};
 for(const id of ['parthia','galatia'])s.world.diplomaticKnowledge.armenia[`contact:${id}`]={id:`contact:${id}`,kind:'agreement',status:'active',parties:['armenia',id],year:s.year,month:s.month};
 const request={seller:'parthia',buyer:'armenia',origin:'parthia',destination:'armenia',commodity:'horses',quantity:1};
 assert.equal(quoteTrade(s,request).reason,'access');
 assert.equal(proposeCommercialLeague(s,'armenia',['parthia','galatia']).ok,true);
 advance(s,4);const league=s.world.commercialLeagues[0];assert.ok(league);
 assert.equal(commercialLeagueTradeAccess(s,'armenia','parthia'),true);
 s.borderPolicies.parthia.commercial='closed';
 assert.equal(nonMilitaryAccessStatus(s,'armenia','parthia','parthia','commercial').basis,'commercial_league');
 assert.equal(militaryAccessStatus(s,'armenia','parthia','parthia').allowed,false);
 const quote=quoteTrade(s,request);assert.equal(quote.ok,true,quote.reason);
 const source=s.markets.regions.parthia.goods.horses.stock;
 const buyerMoney=s.factions.armenia.treasury,sellerMoney=s.factions.parthia.treasury;
 const baseline=upgradeSave(structuredClone(s));
 const placed=placeTradeOrder(s,request);assert.equal(placed.ok,true,placed.reason);
 assert.equal(s.markets.regions.parthia.goods.horses.stock,source-1);
 assert.equal(s.factions.armenia.treasury,buyerMoney-quote.total);
 assert.equal(s.factions.parthia.treasury,sellerMoney);
 assert.equal(validPlayableCampaign(s),true);
 const loaded=upgradeSave(structuredClone(s));assert.equal(commercialLeagueTradeAccess(loaded,'armenia','parthia'),true);
 for(let i=0;i<quote.months;i++){for(const game of [loaded,baseline]){game.month++;if(game.month>12){game.month=1;game.year++}advanceMarkets(game)}}
 assert.equal(loaded.markets.shipments[0].status,'delivered');
 assert.equal(loaded.markets.regions.armenia.goods.horses.stock,baseline.markets.regions.armenia.goods.horses.stock+1);
 assert.equal(loaded.factions.parthia.treasury,sellerMoney+quote.price);
 assert.equal(dissolveCommercialLeague(loaded,league.id).ok,true);
 assert.equal(commercialLeagueTradeAccess(loaded,'armenia','parthia'),false);
 assert.equal(nonMilitaryAccessStatus(loaded,'armenia','parthia','parthia','commercial').allowed,false);
 assert.equal(quoteTrade(loaded,request).reason,'access');
});

test('foreign league remains invisible until a dated report and withdrawal dissolves it',()=>{
 const {s,members}=arrange();assert.ok(proposeCommercialLeague(s,'caesar',members).ok);advance(s,4);
 const c=s.world.commercialLeagues[0];
 assert.equal(knownOrganizations(s,'armenia').find(x=>x.id===c.id),undefined);
 observeDiplomacy(s);
 const report=knownOrganizations(s,'armenia').find(x=>x.id===c.id);
 if(report){assert.equal(report.reserve,undefined);assert.equal(report.source,'frontier')}
 assert.equal(setCommercialImportFocus(s,c.id,'caesar','timber').ok,true);
 assert.ok(leaveCommercialLeague(s,c.id,'caesar').ok);
 assert.equal(c.importFocus.caesar,undefined);
 assert.equal(validPlayableCampaign(s),true);
 assert.equal(c.status,'dissolved');
 assert.equal(knownOrganizations(s,'caesar').find(x=>x.id===c.id&&x.status==='active'),undefined);
});

test('AI courts can initiate a league but cannot enroll a human without consent',()=>{
 const {s,members}=arrange('egypt');s.difficulty='standard';s.month=7;
 proposeCommercialLeaguesAI(s,()=>0);
 const offer=s.world.commercialLeagueOffers.find(o=>o.leader==='egypt');
 assert.deepEqual(offer?.members,members);
 assert.equal(offer.humanRecipient,'caesar');
 advance(s,2);
 assert.equal(offer.phase,'awaiting_player');
 assert.ok(answerCommercialLeagueOffer(s,offer.id,'refuse').ok);
 advance(s,2);
 assert.equal(offer.status,'refused');
 assert.equal(s.world.commercialLeagues.some(c=>c.parties.includes('caesar')),false);
});

function tradePaper(s,a,b,viewers){
 const paper={id:'trade:'+a+':'+b,parties:[a,b],kind:'agreement',type:'trade',status:'active'};
 rememberTreatyCopy(s,paper,viewers);
 return paper.id;
}

test('a successful expired charter prompts a paid invitation, never automatic renewal',()=>{
 const {s,members}=arrange();s.difficulty='expert';s.wars=[];
 assert.ok(proposeCommercialLeague(s,'caesar',members).ok);
 advance(s,4);
 const c=s.world.commercialLeagues[0];
 s.factions.caesar.food=40;s.factions.egypt.food=20;s.factions.numidia.food=28;
 advanceTrade(s,36);
 assert.equal(c.status,'dissolved');
 assert.ok(c.transfers.some(t=>t.status==='delivered'));
 assert.equal(s.month,5);
 const proposals=state=>state.world.commercialLeagueOffers.filter(x=>x.leader==='caesar'&&x.status==='pending');
 const review=state=>proposeCommercialLeaguesAI(state,()=>.99,{autoplayPlayer:true});
 for(const change of ['no cargo','vote','year','war','ordinary']){
  const copy=structuredClone(s),old=copy.world.commercialLeagues[0];
  if(change==='no cargo')old.transfers=[];
  if(change==='vote')old.dissolution={reason:'council_vote'};
  if(change==='year')copy.year++;
  if(change==='war')copy.wars.push(['caesar','egypt']);
  if(change==='ordinary')copy.difficulty='standard';
  review(copy);assert.equal(proposals(copy).length,0,change);
 }
 const before=s.factions.caesar.treasury;
 review(s);review(s);
 assert.equal(proposals(s).length,1);
 assert.deepEqual(proposals(s)[0].members.slice().sort(),members.slice().sort());
 assert.equal(s.factions.caesar.treasury,before-3);
 assert.equal(c.status,'dissolved');
 assert.equal(s.world.commercialLeagues.length,1);
});

test('a trading court needs two known active partners to initiate outside July and pays its own courier',()=>{
 const {s}=arrange('egypt');s.month=3;s.difficulty='expert';
 const propose=()=>proposeCommercialLeaguesAI(s,()=>.99);
 const offers=()=>s.world.commercialLeagueOffers.filter(o=>o.leader==='egypt');
 tradePaper(s,'egypt','numidia',['egypt']);
 tradePaper(s,'egypt','caesar',['caesar']);
 propose();assert.equal(offers().length,0,'another court’s copy grants no knowledge');
 const id=tradePaper(s,'egypt','caesar',['egypt']);
 const paper=s.world.diplomaticKnowledge.egypt[id];
 paper.receivedMonth=4;propose();assert.equal(offers().length,0);
 paper.receivedMonth=3;paper.expiresAt=s.year*12+s.month;propose();assert.equal(offers().length,0);
 delete paper.expiresAt;
 s.difficulty='standard';
 proposeCommercialLeaguesAI(s,()=>0);
 assert.equal(offers().length,0,'ordinary courts review their trade plans in July');
 s.difficulty='expert';
 const funds=s.factions.egypt.treasury;
 propose();propose();
 assert.equal(offers().length,1);
 assert.equal(s.factions.egypt.treasury,funds-3);
 advance(s,2);
 assert.equal(offers()[0].phase,'awaiting_player');
 assert.ok(answerCommercialLeagueOffer(s,offers()[0].id,'refuse').ok);
 advance(s,2);
 assert.equal(offers()[0].status,'refused');
 advance(s,8);propose();assert.equal(offers().length,1,'refusal reached the leader only eight months ago');
 advance(s,4);propose();assert.equal(offers().length,2);
 assert.equal(s.factions.egypt.treasury,funds-6);
 assert.equal(s.world.commercialLeagues.length,0);
});

test('a recipient weighs its own trade agreement without guaranteeing acceptance or bypassing dues',()=>{
 for(const [recipientCopy,draw,funds,expected] of [[false,.73,50,'refused'],[true,.73,50,'accepted'],[true,.95,50,'refused'],[true,.73,2,'refused']]){
  const {s,members}=arrange();s.difficulty='hard';
  tradePaper(s,'caesar','egypt',recipientCopy?['caesar','egypt']:['caesar']);
  s.factions.egypt.treasury=funds;
  const offer=proposeCommercialLeague(s,'caesar',members).offer;
  for(let i=0;i<4;i++){s.month++;advanceCommercialLeagueOffers(s,(_s,id)=>id==='egypt'?draw:.5)}
  assert.equal(offer.status,expected);
  assert.equal(s.factions.egypt.treasury,expected==='accepted'?funds-3:funds);
 }
});
