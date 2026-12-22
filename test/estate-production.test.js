import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {estateQuote,dispatchWorkers,settleEstates,commission,useWine} from '../estates.js';

const next=s=>{s.month++;settleEstates(s,()=>{})};
test('Italian vineyards compete with levies, settle once after a reload and unlock a second work site',()=>{
 const s=newGame('senate'),f=s.factions.senate,initial=f.manpower;
 assert.equal(estateQuote(s,'narbo'),null);
 assert.equal(estateQuote(s,'italiaS').output,7);
 assert.ok(dispatchWorkers(s,'italiaS'));
 assert.equal(f.manpower,initial-600);
 assert.equal(dispatchWorkers(s,'roma'),false);
 const t=JSON.parse(JSON.stringify(s));upgradeSave(t);
 const balance=t.factions.senate;
 next(t);assert.equal(balance.manpower,initial);assert.equal(balance.treasury,150);
 const price=estateQuote(t,'italiaS').price;
 assert.ok(price<estateQuote(t,'roma').price);
 assert.ok(dispatchWorkers(t,'roma'));next(t);
 assert.equal(balance.treasury,176);assert.ok(commission(t).paid);
 next(t);assert.equal(balance.treasury,176);
 assert.notEqual(commission(t).target,'wine');assert.equal(commission(t).reward,8);
 assert.ok(dispatchWorkers(t,'roma'));assert.ok(dispatchWorkers(t,'italiaS'));
 assert.equal(dispatchWorkers(t,'italiaS'),false);
});
test('tax, wages, institutions, season, tools and labour constraints affect choices',()=>{
 const s=newGame('senate'),f=s.factions.senate,q=opts=>estateQuote(s,'italiaS',opts);
 assert.ok(q({wage:3}).pool>q({wage:1}).pool);
 assert.ok(q({wage:3}).fine);assert.ok(!q({wage:3,policy:'estate'}).fine);
 const base=q();f.tax='high';assert.ok(q().willing<base.willing);
 f.tax='normal';s.month=9;assert.ok(q().output>base.output);
 assert.ok(q({improve:true}).output>q().output);
 assert.equal(q({policy:'estate'}).legitimacy,-3);
 f.manpower=0;assert.equal(q().blocked,'workers');
 f.manpower=3000;assert.ok(dispatchWorkers(s,'italiaS',{policy:'free'}));next(s);
 assert.equal(q({policy:'estate'}),null);
 assert.equal(dispatchWorkers(s,'italiaS',{wage:-1}),false);
 assert.equal(dispatchWorkers(s,'italiaS',{teams:9}),false);
});
test('wine feasts consume stock once a month and grain enters local market',()=>{
 const s=newGame('caesar');
 assert.ok(dispatchWorkers(s,'narbo',{use:'keep'}));tick(s);
 assert.equal(s.estates.sites.narbo.stock,6);
 assert.ok(useWine(s,'narbo'));assert.equal(useWine(s,'narbo'),false);
 const t=newGame('han'),grain=t.markets.regions.hanGuanzhong.goods.grain,start=grain.stock;
 assert.equal(estateQuote(t,'hanGuanzhong',{policy:'estate'}),null);
 assert.ok(dispatchWorkers(t,'hanGuanzhong',{use:'keep'}));next(t);
 assert.equal(grain.stock,start+7);
});
test('lost district returns workers without revenue',()=>{
 const s=newGame('senate');
 dispatchWorkers(s,'italiaS');s.regions.find(r=>r.id==='italiaS').owner='caesar';
 next(s);assert.equal(s.factions.senate.manpower,34000);assert.equal(s.factions.senate.treasury,129);
 assert.equal(commission(s).done,0);
});
test('Narbo fatigue can be overcome by raising the second wage',()=>{
 const s=newGame();
 assert.ok(dispatchWorkers(s,'narbo'));next(s);
 const base=estateQuote(s,'narbo'),raise=estateQuote(s,'narbo',{wage:3});
 assert.equal(base.output,4);
 assert.equal(raise.output,6);
 assert.ok(dispatchWorkers(s,'narbo',{wage:3}));next(s);
 assert.ok(commission(s).expanded);
});
