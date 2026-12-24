import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {generatedLocalPolities,LOCAL_GENERATION_BANDS} from '../local-generation.js?v=world-main-merge-1';
import {SOUTHERN_COURTS} from '../southern-route.js';
import {localEntity} from '../local-polities.js';
import {staffLimit,detachForCourt,restructure} from '../field-forces.js';
import {validPlayableCampaign} from '../local-campaign-save.js';
import {inspectState} from '../inspector-diagnostics.js?v=world-main-merge-1';
import {militaryAccessStatus} from '../border-access.js?v=world-main-merge-1';

const open=(seed=314)=>configureStartingDifficulty(newGame('senate',{eurasia:true,seed}),'expert',false,{localSeed:seed});
const post=s=>localEntity(s,'generated:puli');
const force=s=>s.armies.find(a=>a.owner==='shache'&&a.detachment);
const guard=s=>s.armies.find(a=>a.id==='shacheGuard');
const reload=s=>upgradeSave(JSON.parse(JSON.stringify(s)));
const advance=s=>tick(s,{autoplayPlayer:true});

test('southern communities compete within the original bands, keep historical seats distinct and use stable local identities',()=>{
 const available=new Set(open().regions.map(r=>r.id));
 const seats=SOUTHERN_COURTS.map(c=>c.seat),seen=Object.fromEntries(seats.map(id=>[id,new Set()]));
 let empty=0;
 for(let seed=1;seed<=512;seed++){
  const draw=mode=>generatedLocalPolities(seed,mode,available);
  const all=draw('expert'),sites=all.filter(e=>seats.includes(e.theater));
  assert.ok(all.length>=LOCAL_GENERATION_BANDS.expert.count[0]&&all.length<=LOCAL_GENERATION_BANDS.expert.count[1]);
  assert.equal(new Set(all.map(e=>e.name[1])).size,all.length);
  if(!sites.length)empty++;
  for(const e of sites){
   assert.equal(e.historical,false);
   assert.match(e.description[1],/架空模拟/);
   assert.match(e.contextSource,/卷096上/);
   assert.ok(e.militia>0&&e.population>=e.militia*4&&e.food>0&&e.treasury>0);
   assert.notDeepEqual(e.coordinates,SOUTHERN_COURTS.find(c=>c.seat===e.theater).point);
   seen[e.theater].add(e.name[1]);
  }
  for(const prior of draw('standard').filter(e=>seats.includes(e.theater))){
   const later=sites.find(e=>e.id===prior.id);
   assert.deepEqual(later.name,prior.name);
   for(const k of ['population','treasury','militia','food','strategy'])assert.ok(later[k]>=prior[k]);
  }
 }
 assert.ok(empty>0);
 for(const id of seats)assert.ok(seen[id].size>2,id);
 const s=open(85),v=localEntity(s,'generated-village:puli');
 assert.equal(v.sponsor,post(s).id);
 assert.equal(v.legalSovereign,'puli');
 assert.deepEqual(localEntity(reload(s),v.id).village,v.village);
 assert.equal(post(newGame('senate')),null);
});

test('AI detachments spend only their own command allowance and conserve personnel and carried supplies',()=>{
 let s=open();
 const totals=()=>['men','provisions'].map(k=>s.armies.filter(a=>a.owner==='shache').reduce((n,a)=>n+a[k],0));
 const before=totals();
 assert.equal(restructure(s,guard(s).id,1250).ok,false);
 assert.equal(detachForCourt(s,'puli',guard(s).id,1250).ok,false);
 assert.ok(detachForCourt(s,'shache',guard(s).id,1250).ok);
 assert.deepEqual(totals(),before);
 assert.equal(staffLimit(s).raised,0);
 assert.equal(staffLimit(s,'shache').raised,1);
 s=reload(s);
 assert.deepEqual(totals(),before);
 assert.equal(staffLimit(s,'shache').raised,1);
 assert.equal(staffLimit(s).raised,0);
 assert.equal(force(s).morale,guard(s).morale);
 assert.notEqual(force(s).characterId,guard(s).characterId);
});

test('Shache negotiates separate local and sovereign permits, pays for a Pamir camp, feeds it through winter and withdraws',()=>{
 let s=open(230);
 const initial=guard(s).men;
 for(let turn=1;turn<=77;turn++){
  advance(s);
  if([37,41,62,65,66,69,72,75].includes(turn)){
   assert.equal(validPlayableCampaign(s),true);
   s=reload(s);
   assert.deepEqual(inspectState(s),[]);
  }
  const e=post(s),unit=force(s),base=e.foothold;
  const paper=s.world.agreementLetters.findLast(l=>l.actor==='shache'&&l.target==='puli'&&l.type==='military_access');
  assert.equal(s.regions.find(r=>r.id==='puli').owner,'puli');
  assert.equal(e.legalSovereign,'puli');
  if(turn>=37){
   assert.equal(e.controller,e.id);
   assert.equal(e.administrativeStatus,'personal_rule');
  }
  if(turn<66)assert.ok(!unit);
  if(turn===41){
   assert.equal(paper.status,'no_reply');
   assert.equal(militaryAccessStatus(s,'shache','puli').allowed,false);
   assert.ok(!base);
  }
  if(turn===37||turn===62){
   assert.ok(e.access.shache>s.year*12+s.month);
   assert.equal(paper.status,'pending');
   assert.equal(militaryAccessStatus(s,'shache','puli').allowed,false);
   assert.deepEqual(paper.access.permittedTerritories,['puli']);
  }
  if(turn===65){
   for(const mode of ['revoked','treasury','pack']){
    const n=reload(s);
    if(mode==='revoked')delete post(n).access.shache;
    if(mode==='treasury')n.factions.shache.treasury=1;
    if(mode==='pack')guard(n).provisions=0;
    advance(n);
    assert.ok(!force(n),mode);
    assert.equal(guard(n).men,initial,mode);
    assert.ok(!post(n).foothold,mode);
   }
   s=reload(s);
  }
  if(turn===66){
   assert.equal(paper.status,'accepted');
   assert.equal(unit.expedition.southernPost,true);
   assert.equal(unit.expedition.localObjectiveId,e.id);
   assert.deepEqual(unit.expedition.nodes,['shache','puli']);
   assert.equal(unit.move.remaining,2);
   assert.equal(unit.men+guard(s).men,initial);
   assert.ok(guard(s).men>=300);
   const broken=structuredClone(s);
   force(broken).expedition.nodes[0]='roma';
   assert.equal(validPlayableCampaign(broken),false);
   assert.ok(inspectState(broken).some(x=>x.code==='invalid-southern-post'));
  }
  if(turn===68){
   assert.equal(unit.region,'puli');
   assert.equal(base.owner,'shache');
   assert.equal(base.level,0);
   assert.equal(base.project.targetLevel,1);
  }
  if(turn===69){
   const cargo=base.shipments[0];
   assert.equal(base.stockFood,0);
   assert.deepEqual(cargo.route,['shache','puli']);
   assert.deepEqual([cargo.food,cargo.transportCost],[4,4]);
   assert.equal(s.factions.shache.treasury,13);
  }
  if(turn>=70&&turn<=73){
   assert.equal(base.stockFood,73-turn);
   assert.equal(unit.expeditionSupply.status,'depot');
   assert.equal(unit.men,1250);
  }
  if(turn===75){
   assert.equal(e.lastFootholdLoss.reason,'abandoned');
   assert.ok(!base);
   assert.equal(unit.move.to,'shache');
  }
 }
 assert.equal(force(s).region,'shache');
 assert.equal(force(s).men+guard(s).men,initial);
 assert.deepEqual(inspectState(s),[]);
});

test('a poor court evacuates in the last clear month instead of dismantling the depot before a blocked return',()=>{
 let s=open(169);
 for(let i=1;i<=67;i++)advance(s);
 s=reload(s);
 assert.equal(post(s).foothold.stockFood,1);
 // The funded test below uses this same August. Only the available treasury changes.
 assert.equal(s.factions.shache.treasury,17);
 s.factions.shache.treasury-=8;
 advance(s);
 const back=force(s).move;
 assert.equal(s.month,9);
 assert.equal(s.factions.shache.treasury,11);
 assert.equal(post(s).lastFootholdLoss.reason,'abandoned');
 assert.equal(post(s).lastFootholdLoss.stockFood,0);
 assert.equal(back.to,'shache');
 assert.equal(back.remaining,2);
 assert.ok(!back.winterWait);
 advance(s);
 advance(s);
 assert.equal(s.month,11);
 assert.equal(force(s).region,'shache');
 assert.equal(force(s).men,1250);
 assert.deepEqual(inspectState(s),[]);
});

test('the unmodified 474 campaign leaves when local consent runs short even with money for a shipment',()=>{
 let s=open(474);
 for(let i=1;i<=54;i++)advance(s);
 s=reload(s);
 assert.equal(post(s).foothold.stockFood,1);
 advance(s);
 assert.equal(post(s).access.shache-(s.year*12+s.month),5);
 assert.equal(s.factions.shache.treasury,13);
 assert.equal(post(s).lastFootholdLoss.reason,'abandoned');
 assert.equal(force(s).move.to,'shache');
 advance(s);advance(s);
 assert.equal(force(s).region,'shache');
 assert.equal(force(s).men,1250);
 assert.deepEqual(inspectState(s),[]);
});

test('an autumn convoy pays for only the shortfall if three rations remain',()=>{
 let s=open(169);
 for(let i=1;i<=67;i++)advance(s);
 // Isolate a partially stocked version of the same camp. Conserve the grain.
 s.factions.shache.food-=3;
 post(s).foothold.stockFood+=3;
 advance(s);
 s=reload(s);
 const base=post(s).foothold;
 assert.equal(base.stockFood,3);
 assert.equal(base.shipments.length,1);
 assert.equal(base.shipments[0].food,2);
 assert.equal(base.shipments[0].transportCost,4);
 assert.equal(s.factions.shache.treasury,15);
 for(let food=4;food>=0;food--){
  advance(s);
  assert.equal(post(s).foothold.stockFood,food);
  assert.equal(force(s).men,1250);
  assert.equal(force(s).expeditionSupply.status,'depot');
 }
 assert.deepEqual(inspectState(s),[]);
});

test('a funded autumn camp covers all five rations including the two months before snowfall',()=>{
 let s=open(169);
 for(let i=1;i<=68;i++)advance(s);
 assert.equal(s.month,9);
 assert.equal(post(s).foothold.shipments[0].food,5);
 assert.equal(post(s).foothold.shipments[0].transportCost,4);
 s=reload(s);
 for(let food=4;food>=0;food--){
  advance(s);
  assert.equal(force(s).expeditionSupply.status,'depot');
  assert.equal(post(s).foothold.stockFood,food);
  assert.equal(force(s).men,1250);
 }
 assert.equal(s.month,2);
 for(let i=0;i<6;i++)advance(s);
 assert.equal(force(s).region,'shache');
 assert.equal(force(s).men,1250);
 assert.deepEqual(inspectState(s),[]);
});

test('a column does not leave in August when its first paid delivery would arrive during the closure',()=>{
 let s=open(314);
 for(let turn=1;turn<=73;turn++){
  advance(s);
  const p=post(s);
  assert.equal(p.legalSovereign,p.id);
  if(turn===18){assert.equal(p.controller,'puli');assert.equal(p.administrativeStatus,'occupied')}
  if(turn===36){assert.equal(p.controller,p.id);assert.equal(p.administrativeStatus,'self_governing')}
  if(turn===67){
   assert.equal(s.month,8);
   assert.equal(s.factions.shache.treasury,28);
   assert.ok(p.access.shache>s.year*12+s.month+12);
   assert.equal(militaryAccessStatus(s,'shache','puli').allowed,true);
   s=reload(s);
  }
  if(turn>=67){assert.equal(force(s),undefined);assert.ok(!post(s).foothold)}
 }
 assert.deepEqual(inspectState(s),[]);
});
