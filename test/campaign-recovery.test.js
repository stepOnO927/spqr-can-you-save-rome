import {ledger} from '../front.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,forecastEconomy,releaseSurplusRations,upgradeSave} from '../engine.js?v=world-main-merge-1';

test('a relief transfer reserves a march and debits the same surplus exactly once',()=>{
 const s=newGame('caesar'),a=s.armies.find(a=>a.owner==='caesar');
 ledger(s);s.armies=[a];
 Object.assign(a,{men:4000,provisions:12,move:null,siege:null,reorg:null});
 s.regions.find(r=>r.id===a.region).owner=a.owner;
 s.factions.caesar.food=-20;
 assert.equal(releaseSurplusRations(s,a.owner,-20),9);
 assert.equal(a.provisions,12);
 const quote=forecastEconomy(s,a.owner);
 assert.deepEqual(forecastEconomy(s,a.owner),quote);
 assert.equal(a.provisions,12);
 assert.equal(releaseSurplusRations(s,a.owner,-4,true),4);
 assert.equal(a.provisions,8);
 assert.equal(releaseSurplusRations(s,a.owner,-20,true),5);
 assert.equal(a.provisions,3);
 assert.equal(releaseSurplusRations(s,a.owner,-20,true),0);
 assert.equal(upgradeSave(JSON.parse(JSON.stringify(s))).armies.find(b=>b.id===a.id).provisions,3);
});
test('a mobile, undersupplied or besieged army cannot release rations',()=>{
 const s=newGame('caesar'),a=s.armies.find(a=>a.owner==='caesar');
 ledger(s);s.armies=[a];s.regions.find(r=>r.id===a.region).owner=a.owner;
 Object.assign(a,{men:4000,provisions:12,move:{to:'roma'}});
 assert.equal(releaseSurplusRations(s,a.owner,-4,true),0);
 a.move=null;s.armies.push({owner:'senate',men:1,siege:{region:a.region}});
 assert.equal(releaseSurplusRations(s,a.owner,-4,true),0);
 assert.equal(a.provisions,12);
});

import {accounts,discharge} from '../front.js';
import {action,advancePaths,metrics} from '../paths.js';
test('civilian relief pays from physical grain and respects local cooldown after restore',()=>{
 const s=newGame('senate'),f=s.factions.senate,r=s.regions.find(r=>r.owner==='senate');
 f.food=20;r.loyalty=12;r.population.satisfaction=22;
 const cash=f.treasury;
 assert.equal(action(s,'caesar','annona',null,r.id),'region');
 assert.equal(action(s,'senate','annona',null,r.id),'ok');
 assert.deepEqual([f.food,f.treasury,r.loyalty,r.population.satisfaction],[8,cash,20,27]);
 const saved=upgradeSave(JSON.parse(JSON.stringify(s)));
 saved.factions.senate.food=12;
 assert.equal(action(saved,'senate','annona',null,r.id),'busy');
 saved.month+=3;
 saved.armies.push({owner:'caesar',men:10,siege:{region:r.id}});
 assert.equal(action(saved,'senate','annona',null,r.id),'region');
 saved.armies.pop();
 saved.factions.senate.food=11;
 assert.equal(action(saved,'senate','annona',null,r.id),'cost');
 saved.factions.senate.food=12;
 assert.equal(action(saved,'senate','annona',null,r.id),'ok');
 assert.equal(saved.factions.senate.food,0);
});
test('post-war pay uses real stocks, never credits cash or consumes safety stock',()=>{
 const s=newGame('senate');ledger(s);s.wars=[];
 const f=s.factions.senate,rs=s.regions.filter(r=>r.owner==='senate');
 s.front.inKind={senate:true};s.armies=[{owner:'senate',men:11000,region:rs[0].id}];
 f.treasury=34;f.food=48;
 assert.deepEqual(accounts(s,'senate',rs),{pay:-2,food:-6,inKind:2});
 assert.equal(f.food,48);
 f.food=39;assert.equal(accounts(s,'senate',rs).inKind,0);
 f.food=200;assert.equal(accounts(s,'senate',rs).inKind,5);
 f.treasury=35;assert.deepEqual(accounts(s,'senate',rs),{food:0,pay:0});
 s.wars=[['senate','egypt']];assert.equal(discharge(s,'senate'),undefined);
});
test('late relief spends stock only for automated courts and leaves a reserve',()=>{
 for(const auto of [false,true]){
  const s=newGame('senate'),f=s.factions.senate;
  s.wars=[];s.paths.start-=96;
  for(const r of s.regions.filter(r=>r.owner==='senate'))r.loyalty=0;
  f.food=84;f.treasury=-10;
  advancePaths(s,auto);
  assert.equal(f.food,auto?72:84);
  assert.equal(s.regions.filter(r=>r.owner==='senate'&&r.lastAnnona!=null).length,auto?1:0);
  assert.equal(s.paths.wins.length,0);
  assert.equal(metrics(s,'senate')[2].duration,6);
 }
});

import {stageCaravan} from '../engine.js?v=world-main-merge-1';
test('western dominion stages a paid eight-month passage and respects reservations and peace',()=>{
 const s=newGame('han'),id='senate',n=s.paths.nations[id];
 const a=s.armies.find(x=>x.owner===id);
 Object.assign(a,{region:'media',move:null,order:null,siege:null,men:6000,morale:70});
 s.regions.find(r=>r.id==='media').owner=id;
 s.paths.start-=84;n.goal=2;n.progress[2]=77;
 const f=s.factions[id];Object.assign(f,{food:80,treasury:80,legitimacy:80,stability:80});
 s.wars=[[id,'shanshan']];
 assert.equal(stageCaravan(s,id,[a],new Set(['shanshanOasis'])),false);
 s.simPeace=true;assert.equal(stageCaravan(s,id,[a],new Set()),false);s.simPeace=false;
 assert.equal(stageCaravan(s,id,[a],new Set()),true);
 assert.deepEqual([a.region,a.move.to,a.move.remaining,f.food,f.treasury],['media','shanshanOasis',8,60,62]);
 assert.equal(stageCaravan(s,id,[a],new Set()),false);
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(restored.armies.find(x=>x.id===a.id).move.remaining,8);
});

import {relieveSeat} from '../engine.js?v=world-main-merge-1';
import {rationQuote} from '../paths.js';
import {requestControlReport,advanceControlScouts} from '../control-intelligence.js';
import {advanceExpeditionSupply} from '../expedition-supply.js';

test('a landless enemy in a seat triggers a real relief order, not automatic control',()=>{
 const s=newGame('senate'),a=s.armies.find(x=>x.owner==='senate');
 const id='cisalpine';
 for(const r of s.regions)r.owner='senate';
 Object.assign(a,{region:'italiaN',men:6000,morale:80,order:null,move:null,siege:null});
 s.armies=[a,{id:'remnant',owner:'numidia',men:1,region:id}];
 const reserve=new Set([id]);
 assert.equal(relieveSeat(s,a.owner,[a],new Set()),false);
 s.wars.push(['senate','numidia']);
 assert.equal(relieveSeat(s,a.owner,[a],reserve),false);
 reserve.clear();
 a.order={kind:'guard',source:'frontier_ai'};
 assert.equal(relieveSeat(s,a.owner,[a],reserve),false);
 a.order=null;
 assert.equal(relieveSeat(s,a.owner,[a],reserve),true);
 assert.ok(reserve.has(id));
 assert.equal(a.move.to,id);
 assert.equal(a.region,'italiaN');
 assert.equal(s.armies[1].men,1);
 assert.equal(metrics(s,a.owner)[2].counts[0][0],Object.keys(s.paths.seats).length-1);
 assert.equal(s.paths.wins.length,0);
});
test('AI reconnaissance pays from the acting treasury and waits for a sealed report',()=>{
 const s=newGame('han'),c=s.factions.senate,j=s.factions.han.treasury;
 const before=c.treasury,log=s.log.length;
 assert.equal(requestControlReport(s,'shanshanOasis','senate').ok,true);
 assert.equal(requestControlReport(s,'shanshanOasis','senate').reason,'pending');
 const op=s.controlScouts[0];
 assert.deepEqual(op.route,['syria','parthia','media','shanshanOasis']);
 assert.deepEqual(op.legMonths,[2,2,8]);
 assert.deepEqual([c.treasury,s.factions.han.treasury,s.log.length,op.actor,op.remaining],[before-27,j,log,'senate',26]);
 for(let i=0;i<12;i++){
  assert.equal(op.sealed,undefined);
  advanceControlScouts(s);
 }
 assert.ok(op.sealed);
 assert.equal(op.status,'pending');
 assert.equal(op.remaining,14);
 assert.deepEqual(upgradeSave(structuredClone(s)).controlScouts[0],op);
});
test('cut-off field milling conserves grain and cash and consumes physical stores only once per month',()=>{
 const s=newGame('han'),id='senate',a=s.armies.find(x=>x.owner===id),r=s.regions.find(r=>r.id==='shanshanOasis');
 s.armies=[a];
 Object.assign(a,{region:r.id,men:4000,move:null,order:null,siege:null,expeditionSupply:{status:'cut_off'}});
 Object.assign(r,{owner:id,administrativeStatus:'administered',loyalty:50});
 const m=s.markets.regions[r.id],f=s.factions[id];
 Object.assign(m.goods.grain,{stock:2,price:3,usedForManufacture:0});
 m.goods.provisions.usedForMilitary=0;
 f.treasury=3;
 assert.equal(rationQuote(s,'han',a),null);
 assert.equal(action(s,id,'fieldMill',a.id,r.id),'cost');
 assert.equal(m.goods.grain.stock,2);
 f.treasury=10;
 assert.equal(action(s,id,'fieldMill',a.id,'roma'),'region');
 const before={...m.goods.provisions};
 assert.equal(action(s,id,'fieldMill',a.id,r.id),'ok');
 assert.equal(m.goods.provisions.produced,before.produced+1);
 assert.equal(m.goods.provisions.stock,before.stock);
 assert.equal(action(s,id,'fieldMill',a.id,r.id),'region');
 assert.deepEqual([f.treasury,m.goods.grain.stock,m.goods.grain.usedForManufacture,m.goods.provisions.usedForMilitary,a.fieldRations],[6,1,1,1,6000]);
 advanceExpeditionSupply(s);advanceExpeditionSupply(s);
 assert.deepEqual([a.fieldRations,a.expeditionSupply.status,a.provisionsUsed],[2000,'full',4000]);
 const save=upgradeSave(JSON.parse(JSON.stringify(s)));
 const b=save.armies.find(x=>x.id===a.id);
 save.month++;
 advanceExpeditionSupply(save);
 assert.deepEqual([b.fieldRations,b.expeditionSupply.status],[2000,'cut_off']);
});

import {patronageFallback} from '../paths.js';
import {marchLoad} from '../engine.js?v=world-main-merge-1';
test('a long blockade can fund the arts without switching goal, spending reserves or awarding a win',()=>{
 const s=newGame('senate'),w=s.paths,n=w.nations.senate,f=s.factions.senate;
 w.time=w.start+156;
 Object.assign(f,{treasury:55,food:100});
 n.goal=2;n.progress[2]=65;
 assert.equal(patronageFallback(w,n,f,4),false);
 w.time+=59;
 assert.equal(patronageFallback(w,n,f,4),false);
 n.progress[2]=75;w.time+=1;
 assert.equal(patronageFallback(w,n,f,4),false);
 const save=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(save.paths.nations.senate.campaignReview,n.campaignReview);
 w.time+=60;
 assert.equal(patronageFallback(w,n,f,4),true);
 assert.deepEqual([n.goal,f.treasury,f.food,w.wins.length],[2,55,100,0]);
 f.food=35;
 assert.equal(patronageFallback(w,n,f,4),false);
 f.food=100;n.progress[2]=95;
 assert.equal(patronageFallback(w,n,f,4),false);
});
test('a march still gets its full leg during a shortage before packing extra provisions',()=>{
 const s=newGame('caesar'),a=s.armies.find(a=>a.id==='xiii'),f=s.factions.caesar;
 ledger(s);
 Object.assign(a,{provisions:6,move:{elapsed:0,remaining:2}});
 const r=s.regions.find(r=>r.id===a.region);r.supply=14;r.owner=a.owner;
 f.food=9;s.difficulty='standard';
 assert.equal(marchLoad(s,a,20,3),5);
 s.difficulty='expert';
 assert.equal(marchLoad(s,a,20,3),0);
 assert.equal(marchLoad(s,a,20,5),4);
 assert.equal(f.food,9);
 f.food=18;
 assert.equal(marchLoad(s,a,20,5),8);
 s.wars=[];
 assert.equal(marchLoad(s,a,20,5),14);
 a.move.elapsed=1;
 assert.equal(marchLoad(s,a,20,5),0);
});

import {journey} from '../paths.js';
import {diplomacy,rebuildingRelations} from '../engine.js?v=world-main-merge-1';
test('trade crosses domestic routes during war, respects hostile borders, and resumes after peace',()=>{
 const s=newGame('senate');
 assert.ok(journey(s,'roma','italiaN','senate',true).length);
 assert.deepEqual(journey(s,'roma','cisalpine','senate',true),[]);
 assert.equal(diplomacy(s,'senate','caesar','peace',{acceptedTerms:true}),true);
 assert.ok(journey(s,'roma','cisalpine','senate',true).length);
 assert.equal(rebuildingRelations(s,'senate','caesar'),true);
 assert.equal(rebuildingRelations(s,'caesar','senate'),true);
 assert.equal(rebuildingRelations(s,'senate','egypt'),true);
 assert.equal(rebuildingRelations(s,'egypt','senate'),false);
 s.peacefulVictory=true;
 assert.equal(rebuildingRelations(s,'senate','egypt'),false);
 s.peacefulVictory=false;
 const loaded=upgradeSave(JSON.parse(JSON.stringify(s)));
 loaded.year+=3;
 assert.equal(rebuildingRelations(loaded,'senate','caesar'),false);
 // Deliberate player orders can still break peace.
 assert.equal(diplomacy(s,'senate','caesar','war'),true);
 assert.deepEqual(journey(s,'roma','cisalpine','senate',true),[]);
});

import {advanceTerritories,chooseAiOccupationWithdrawal,transferTerritory} from '../territory.js';

test('a court with nowhere to retreat cannot abandon its last territory automatically',()=>{
 const s=newGame('senate');s.wars=[];
 for(const r of s.regions)if(r.owner==='caesar')r.owner='senate';
 s.armies=s.armies.filter(a=>a.owner!=='caesar');
 assert.equal(transferTerritory(s,'syria','caesar').ok,true);
 const r=s.regions.find(r=>r.id==='syria');r.loyalty=38;
 for(let i=0;i<6;i++)advanceTerritories(s);
 assert.equal(r.ungarrisonedMonths,6);
 assert.equal(chooseAiOccupationWithdrawal(s,'caesar'),null);
 s.regions.find(r=>r.id==='gaul').owner='caesar';
 assert.equal(chooseAiOccupationWithdrawal(s,'caesar')?.id,'syria');
});

test('foreign circulation leaves a finite copy abroad, then needs a new print run',()=>{
 const s=newGame('senate'),w=s.paths;
 s.wars=[];s.world.imperium={enabled:false};
 for(const r of s.regions)if(r.id!=='roma')r.owner='egypt';
 const book={id:1,holder:'senate',origin:'senate',home:'roma',city:'roma',role:'author',
             quality:5,condition:100,copies:1,reach:{roma:55},translations:[],routes:[]};
 w.works.push(book);
 function advance(){
  if(++s.month>12){s.year++;s.month=1}
  advancePaths(s,false);
 }
 for(let i=0;i<48&&book.copies;i++)advance();
 assert.equal(book.copies,0);
 assert.equal(book.routes.length,1);
 for(let i=0;i<18;i++)advance();
 assert.equal(book.routes.length,1);
 s.factions.senate.treasury=8;
 assert.equal(action(s,'senate','copy',book.id,'roma'),'ok');
 assert.equal(s.factions.senate.treasury,5);
 assert.equal(book.copies,2);
 assert.equal(w.wins.length,0);
});

import {reviewQuietFronts,quietFront} from '../engine.js?v=world-main-merge-1';
import {exhibitionRoute} from '../paths.js';
test('a quiet front resets on battle, invasion and redeclaration, and never resolves war by itself',()=>{
 let s=newGame('senate');
 const a='galatia',b='egypt';
 s.wars.push([a,b]);
 s.armies=s.armies.filter(u=>![a,b].includes(u.owner));
 reviewQuietFronts(s);
 s.year+=9;
 assert.equal(quietFront(s,a,b),false);
 s.year++;
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 reviewQuietFronts(s);
 assert.equal(quietFront(s,b,a),true);
 assert.equal(quietFront(s,'caesar','senate'),false);
 assert.ok(s.wars.some(x=>x.includes(a)&&x.includes(b)));
 s.battles=[{year:s.year,month:s.month,attacker:{owner:a},defender:{owner:b}}];
 reviewQuietFronts(s);
 assert.equal(quietFront(s,a,b),false);
 s.year+=3;
 const unit={owner:a,men:500,region:s.regions.find(r=>r.owner===b).id};
 s.armies.push(unit);reviewQuietFronts(s);
 assert.equal(quietFront(s,b,a),false);
 s.armies.pop();s.year+=3;reviewQuietFronts(s);
 assert.equal(quietFront(s,b,a),true);
 s.world.warGenerations={'egypt:galatia':1};
 assert.equal(quietFront(s,b,a),false);
 reviewQuietFronts(s);assert.equal(quietFront(s,b,a),false);
});

test('exhibitions reach an underserved region, keep the original and check transit before payment',()=>{
 const s=newGame('senate');s.wars=[];
 const w=s.paths,f=s.factions.senate;
 const work={id:543,origin:'senate',holder:'senate',quality:5,copies:1,home:'roma',
  reach:{roma:80,egypt:85},translations:[],routes:[]};
 w.works.push(work);
 const target='egypt',route=exhibitionRoute(s,'senate',work,target);
 assert.ok(route.length>=2);
 assert.notEqual(route.at(-1),'egypt');
 assert.equal(s.regions.find(r=>r.id===route.at(-1)).owner,target);
 f.treasury=50;
 w.nations.egypt.bans.senate=w.time+6;
 assert.equal(action(s,'senate','tour',543,'roma',target),'refuse');
 delete w.nations.egypt.bans.senate;
 work.holder='galatia';
 assert.equal(action(s,'senate','tour',543,'roma',target),'refuse');
 assert.deepEqual([work.copies,f.treasury],[1,50]);
 work.holder='senate';
 assert.equal(action(s,'senate','tour',543,'roma',target),'ok');
 assert.deepEqual(work.tour.route,route.slice(1));
 assert.deepEqual([work.copies,f.treasury],[0,47-route.length]);
});

test('a diplomatic mandate keeps envoy money without freezing funded civil projects',()=>{
 const s=newGame('egypt'),w=s.paths,f=s.factions.egypt,n=w.nations.egypt;
 s.wars=[];s.world.strategicPlans={egypt:{goal:'diplomacy'}};
 f.treasury=26;f.food=72;n.goal=0;
 w.start-=120;
 advancePaths(s,true);
 assert.equal(n.artist?.kind,'train');
 assert.equal(f.treasury,18);
 assert.deepEqual(w.wins,[]);
 const low=newGame('egypt');low.world.strategicPlans={egypt:{goal:'diplomacy'}};
 low.wars=[];low.paths.start-=120;low.factions.egypt.treasury=25;
 low.factions.egypt.food=72;low.paths.nations.egypt.goal=0;
 advancePaths(low,true);
 assert.equal(low.paths.nations.egypt.artist,undefined);
 assert.equal(low.factions.egypt.treasury,25);
});

import {civilRelief} from '../front.js';
test('paid civilian recovery has time to mature even late in a ceasefire, without enforcing peace',()=>{
 const s=newGame('caesar');
 ledger(s);s.wars=[];
 const f=s.factions.caesar;
 Object.assign(f,{food:100,treasury:50,stability:52,legitimacy:38});
 assert.ok(civilRelief(s,'caesar',true));
 assert.deepEqual([f.food,f.treasury,f.stability,f.legitimacy],[92,40,57,41]);
 assert.equal(rebuildingRelations(s,'senate','parthia'),false);
 const next=upgradeSave(JSON.parse(JSON.stringify(s)));
 next.year++;
 assert.equal(rebuildingRelations(next,'caesar','parthia'),true);
 assert.equal(diplomacy(next,'caesar','parthia','war'),true);
 s.year++;
 for(let i=1;i<=6;i++){
  if(++s.month>12){s.year++;s.month=1}
  assert.equal(rebuildingRelations(s,'caesar','parthia'),i<6);
 }
 assert.ok(!s.peacefulVictory);
});
