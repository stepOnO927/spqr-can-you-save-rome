import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,region,army,tick,upgradeSave,secureExpeditionHoldings} from '../engine.js?v=world-main-merge-1';
import {advanceTerritories,transferTerritory} from '../territory.js';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js?v=world-main-merge-1';
import {advanceExpeditionSupply, supplyNetwork} from '../expedition-supply.js';
import {observeBorderControl} from '../control-intelligence.js?v=world-main-merge-1';

const campaign=seed=>configureStartingDifficulty(newGame('egypt',{eurasia:true,seed}),'expert',false,{localSeed:seed});
const review=s=>secureExpeditionHoldings(s,'senate');
const reload=s=>{
 const raw=JSON.parse(JSON.stringify(s));
 assert.ok(validPlayableCampaign(raw));
 return upgradeSave(raw);
};

function position(){
 const s=campaign(3),r=region(s,'puli'),f=s.factions.senate,a=army(s,'italy');
 s.wars=[['senate','puli']];
 s.armies=s.armies.filter(b=>b.region!==r.id);
 assert.ok(transferTerritory(s,r.id,'senate').ok);
 Object.assign(f,{food:500,treasury:500,manpower:10000});
 Object.assign(a,{region:r.id,men:3500,morale:80,fieldRations:0,move:null,order:null,
  expedition:{destination:r.id,nodes:['bactra',r.id],nextIndex:1,status:'paused',reason:'battle',
   started:{year:s.year,month:s.month}}});
 r.loyalty=38;
 const goods=s.markets.regions[r.id].goods;
 goods.provisions.stock=0;
 return {s,a,r,f,goods};
}

test('an actual arrival closes the last battle leg, pays once and keeps the legal sovereign',()=>{
 const {s,a,r,f}=position();
 assert.deepEqual([...review(s)],[a.id]);
 assert.equal(a.expedition.status,'completed');
 assert.deepEqual(a.order,{kind:'guard',target:r.id});
 assert.deepEqual(r.administrationProject,{owner:'senate',remaining:3});
 assert.deepEqual([f.treasury,f.food],[482,495]);
 assert.equal(r.legalSovereign,'puli');
 const copy=reload(s);
 assert.ok(review(copy).has(a.id));
 assert.equal(copy.factions.senate.treasury,482);
 for(let i=0;i<3;i++)advanceTerritories(copy);
 assert.equal(region(copy,r.id).administrativeStatus,'administered');
 assert.equal(region(copy,r.id).loyalty,43);
});

test('local grain relief respects civilian demand and cannot buy past resistance',()=>{
 const {s,r,f,goods}=position();
 r.loyalty=30;
 const g=goods.grain;
 Object.assign(g,{stock:3,consumption:1,price:2,consumed:0});
 review(s);review(s);
 assert.deepEqual([g.stock,g.consumed,r.loyalty,f.treasury],[2,1,33,495]);
 assert.equal(r.administrationProject,null);
 s.month++;
 review(s);
 assert.deepEqual([g.stock,r.loyalty,f.treasury],[2,33,495]);
 g.stock++;s.month++;
 review(s);
 assert.deepEqual([g.stock,r.loyalty,f.treasury],[2,36,472]);
 assert.equal(r.administrationProject.remaining,3);
});

test('an isolated guard packs the paid local surplus once and actually eats it next month',()=>{
 const {s,r,f,a}=position();
 r.administrativeStatus='administered';r.loyalty=55;
 assert.ok(!supplyNetwork(s,a.owner).has(r.id));
 review(s);review(s);
 assert.deepEqual([f.treasury,f.food,a.fieldRations],[498,499,3500]);
 const restored=reload(s),unit=army(restored,a.id);
 review(restored);
 restored.month++;
 advanceExpeditionSupply(restored);
 assert.equal(unit.fieldRations,0);
 assert.equal(unit.expeditionSupply.status,'full');
 assert.equal(unit.men,3500);
 assert.equal(restored.factions.senate.food,499);
 assert.ok(!supplyNetwork(restored,a.owner).has(r.id));
});

test('physical stores come first and a disrupted or overburdened district cannot feed a column for free',()=>{
 const {s,a,r,f,goods}=position();
 r.administrativeStatus='administered';r.loyalty=55;
 goods.provisions.stock=1;
 review(s);
 assert.deepEqual([goods.provisions.stock,a.fieldRations,f.treasury,f.food],[0,6000,500,500]);
 for(const limit of ['food','treasury','capacity','harvest','siege']){
  const {s,a,r,f}=position();
  r.administrativeStatus='administered';r.loyalty=55;
  if(limit==='capacity')a.men=4500;
  if(limit==='harvest')r.food=2;
  if(limit==='food'||limit==='treasury')f[limit]=0;
  if(limit==='siege')s.armies.push({id:'opponent',region:r.id,owner:'puli',men:2500,siege:{region:r.id,remaining:1}});
  const before=[f.food,f.treasury];
  review(s);
  assert.deepEqual([f.food,f.treasury],before,limit);
  assert.equal(a.fieldRations,0,limit);
 }
});

test('a depleted garrison pays the regular price and an unstaffed district gets no administration',()=>{
 const {s,a,r,f}=position();
 a.men=800;
 review(s);
 assert.deepEqual([a.men,f.manpower,f.food,f.treasury],[1800,9000,492,472]);
 assert.equal(r.administrationProject.remaining,3);
 assert.ok(transferTerritory(s,r.id,'puli','restoration').ok);
 assert.equal(review(s).size,0);
 assert.equal(r.administrationProject,null);
 const empty=position();
 empty.a.men=700;empty.f.manpower=0;
 review(empty.s);
 assert.equal(empty.r.administrationProject,null);
 assert.equal(empty.f.treasury,500);
});

test('no appropriation of player orders, local missions, home-front armies or columns still in transit',()=>{
 for(const change of [
  ({s})=>s.player='senate',({s})=>s.paths={},({s})=>s.eurasia=false,
  ({a})=>a.move={to:'bactra'},({a})=>a.siege={region:'puli'},
  ({a})=>a.expedition.destination='qiemo',({a})=>a.expedition.returning=true,
  ({a})=>a.expedition.localObjectiveId='town',({a})=>a.order={source:'frontier_ai'},
  ({a})=>a.expedition.advance={target:'qiemo'},({a})=>a.expedition=null
 ]){
  const data=position();change(data);
  const before=JSON.stringify(data.s);
  assert.equal(review(data.s).size,0);
  assert.equal(JSON.stringify(data.s),before);
 }
});

test('a nominal 6000-man district with only one surplus ration does not over-recruit',()=>{
 const {s,a,r,f}=position();
 s.wars.push(['senate',region(s,'shache').owner]);
 observeBorderControl(s,'senate','shache');
 r.administrativeStatus='administered';r.loyalty=55;r.supply=6;r.food=3;
 a.men=4302;
 review(s);
 assert.equal(a.men,4302);
 assert.equal(f.manpower,10000);
 assert.equal(a.fieldRations,a.men);
 // Under exactly the same reported threat a larger harvest supports the levy.
 s.month++;
 r.food=4;
 review(s);
 assert.equal(a.men,5302);
 assert.equal(f.manpower,9000);
 assert.equal(a.fieldRations,5302);
});

test('expert Senate keeps a supplied guard at Qiemo through month 240, including local siege season',()=>{
 let s=campaign(15);
 s.wars=[['senate','qiemo']];
 let id,arrival,revision;
 for(let m=1;m<=240;m++){
  tick(s);
  if(m%12===0)s=reload(s);
  id??=s.armies.find(a=>a.owner==='senate'&&a.expedition?.advance?.target==='qiemo')?.id;
  const a=id&&army(s,id),r=region(s,'qiemo');
  if(!arrival&&a?.region==='qiemo'){arrival=m;revision=r.controlRevision}
  if(!arrival)continue;
  assert.equal(r.owner,'senate');
  assert.equal(r.controlRevision,revision);
  assert.ok(s.armies.some(b=>b.owner==='senate'&&b.region===r.id&&!b.move&&!b.siege&&b.men>=1000),'unguarded month '+m);
  if(m>=arrival+3)assert.equal(r.administrativeStatus,'administered');
 }
 assert.ok(arrival&&arrival<=144);
 assert.ok(s.armies.some(b=>b.owner==='senate'&&b.region==='qiemo'&&!b.move&&!b.siege&&
    b.men>=1000&&b.morale>=50&&b.expeditionSupply?.status==='full'));
});
