import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame} from '../engine.js?v=world-main-merge-1';
import {action,advancePaths,metrics} from '../paths.js';
import {aiInnovation} from '../inventions.js?v=world-main-merge-1';

function campaign(goal){
 const s=newGame('senate');
 s.paths.nations.senate.goal=goal;
 s.factions.senate.treasury=200;
 return s;
}
function step(s,auto=true){
 if(++s.month===13){s.year++;s.month=1}
 advancePaths(s,auto);
}
test('a stranded AI sculptor resumes the paid commission at a supplied site',()=>{
 const s=campaign(0),n=s.paths.nations.senate;
 assert.equal(action(s,'senate','train','artist','roma'),'ok');
 for(let i=0;i<4;i++)step(s,false);
 const city=s.regions.find(r=>r.owner==='senate'&&r.id!=='roma');
 for(const r of s.regions.filter(r=>r.owner==='senate'))s.markets.regions[r.id].goods.stone.stock=0;
 const stock=s.markets.regions[city.id].goods.stone;
 stock.stock=3;
 assert.equal(action(s,'senate','commission',n.people[0].id,'roma'),'ok');
 for(let i=0;i<3;i++)step(s,false);
 assert.equal(n.artist.place,'roma');
 s.inventions.senate.knownMaterial.push('archives');
 const money=s.factions.senate.treasury;
 step(s);
 assert.equal(n.artist.place,city.id);
 assert.equal(s.factions.senate.treasury,money);
 step(s,false);
 assert.equal(stock.stock,2);
 assert.equal(s.paths.works.filter(a=>a.origin==='senate').length,1);
 assert.equal(n.artist,undefined);
});
test('an existing sanctuary can spend faith during a diplomatic saving period',()=>{
 const s=campaign(1),x=s.inventions.senate;
 s.world.strategicPlans||={};
 s.world.strategicPlans.senate={goal:'diplomacy'};
 s.factions.senate.treasury=8;
 s.regions.find(r=>r.id==='roma').buildings.push('ritual_precinct');
 x.knownMaterial.push('ritual_precinct');
 x.faith=50;
 step(s);
 assert.ok(s.paths.units.some(u=>u.owner==='senate'&&u.role==='prophet'));
 assert.equal(s.factions.senate.treasury,8);
 step(s);
 assert.equal(s.paths.faiths[s.paths.nations.senate.faith].founder,'senate');
});
test('science deploys only to the original core and stops at the threshold',()=>{
 const s=campaign(3),n=s.paths.nations.senate,x=s.inventions.senate;
 const annex=s.regions.find(r=>r.owner==='egypt');
 annex.owner='senate';
 s.regions.unshift(s.regions.splice(s.regions.indexOf(annex),1)[0]);
 Object.assign(n,{levels:Array(6).fill(3),labs:{academy:'roma',repository:'roma',workshop:'roma',engine:'roma',revolution:'roma'}});
 x.knownMaterial.push('roads','archives','water','metalworking');
 x.knownIdeas.push('philosophical_patronage');
 s.regions.find(r=>r.id==='roma').institutes=['lyceum','college','library','translation'];
 const need=Math.ceil(n.core.length*.6);
 n.machines=n.core.slice(0,need-1);
 step(s);
 assert.equal(n.machines.length,need);
 assert.ok(!n.machines.includes(annex.id));
 step(s);
 assert.equal(n.machines.length,need);
 assert.deepEqual(metrics(s,'senate')[3].counts[2],[need,need]);
});
test('focused research respects costs and cannot replace active research',()=>{
 const s=campaign(3),x=s.inventions.senate;
 s.month=1;
 x.knownMaterial=[];x.research=null;
 aiInnovation(s,'senate');
 assert.equal(x.research.id,'roads');
 assert.equal(s.factions.senate.treasury,182);
 aiInnovation(s,'senate');
 assert.equal(x.research.id,'roads');
 assert.equal(s.factions.senate.treasury,182);
});
test('a translation speeds local reading but never bypasses a ban',()=>{
 const s=campaign(0);
 s.month=2;
 const book={id:300,home:'roma',holder:'senate',origin:'senate',quality:5,condition:100,
  translations:['egypt'],copies:0,reach:{roma:30,egypt:30,egyptUpper:30}};
 s.paths.works.push(book);
 step(s,false);
 assert.equal(book.reach.roma,32);
 assert.equal(book.reach.egypt,33);
 s.paths.nations.egypt.bans.senate=s.paths.time+18;
 for(let i=0;i<3;i++)step(s,false);
 assert.equal(book.reach.egypt,33);
 assert.equal(book.reach.roma,34);
});
test('mutual moratoria expire and the AI waits before renewing after reload',()=>{
 let s=campaign(2);
 s.wars=[];
 s.relations['caesar:senate']=0;
 s.month=5;
 const threat=()=>Object.assign(s.paths.nations.caesar,{stage:85,publicPath:1});
 const blocked=()=>s.paths.treaties.some(t=>t.actor==='caesar'&&t.host==='senate');
 threat();step(s);
 assert.ok(blocked());
 s=JSON.parse(JSON.stringify(s));
 for(let i=0;i<24;i++){threat();step(s)}
 assert.ok(!blocked());
 for(let i=0;i<18;i++){threat();step(s)}
 assert.ok(blocked());
});

test('a paid commission escapes a captured site without free materials or a duplicate charge',()=>{
 const s=campaign(0),n=s.paths.nations.senate;
 assert.equal(action(s,'senate','train','author','roma'),'ok');
 for(let i=0;i<4;i++)step(s,false);
 assert.equal(action(s,'senate','commission',n.people[0].id,'roma'),'ok');
 const cash=s.factions.senate.treasury;
 s.regions.find(r=>r.id==='roma').owner='caesar';
 step(s,false);
 const dest=n.artist.place;
 assert.notEqual(dest,'roma');
 assert.equal(n.artist.left,3);
 const goods=s.markets.regions[dest].goods;
 const supply=()=>goods.papyrus.stock+goods.timber.stock;
 const before=supply();
 for(let i=0;i<3;i++)step(s,false);
 assert.equal(n.artist,undefined);
 assert.equal(s.paths.works.filter(a=>a.city===dest&&a.origin==='senate').length,1);
 assert.equal(supply(),before-1);
 assert.equal(s.factions.senate.treasury,cash);
});

test('a player can move a stalled sculpture only to a supplied friendly site, at no second charge',()=>{
 const s=campaign(0),n=s.paths.nations.senate;
 action(s,'senate','train','artist','roma');
 for(let i=0;i<4;i++)step(s,false);
 for(const r of s.regions)s.markets.regions[r.id].goods.stone.stock=0;
 const city=s.regions.find(r=>r.owner==='senate'&&r.id!=='roma');
 assert.equal(action(s,'senate','commission',n.people[0].id,'roma'),'ok');
 const money=s.factions.senate.treasury;
 for(let i=0;i<3;i++)step(s,false);
 assert.ok(n.artist.awaitingMaterials);
 assert.equal(action(s,'senate','moveWork',null,city.id),'materials');
 s.markets.regions[city.id].goods.stone.stock=2;
 assert.equal(action(s,'senate','moveWork',null,'gaul'),'region');
 assert.equal(action(s,'senate','moveWork',null,city.id),'ok');
 step(s,false);
 assert.equal(s.markets.regions[city.id].goods.stone.stock,1);
 assert.equal(s.factions.senate.treasury,money);
 assert.equal(s.paths.works.filter(a=>a.origin==='senate').length,1);
});
