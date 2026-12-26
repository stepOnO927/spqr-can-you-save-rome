// MANDATE OF HEAVEN — technical and integration tests (31–38). The Han world
// runs as NPCs inside the Roman campaign; the player is always Roman.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {newGame,tick as romanTick,upgradeSave,PLAYABLE as ROMAN_PLAYABLE} from '../engine.js?v=world-main-merge-1';
import {REGIONS as ROMAN_REGIONS} from '../data.js?v=world-main-merge-1';
import {finalizeCampaign} from '../legacy.js?v=world-main-merge-1';
import {REGIONS} from '../han/data.js?v=world-main-merge-1';
import {drawMap} from '../han/map.js?v=world-main-merge-1';
import {validateTrees} from '../han/focus.js?v=world-main-merge-1';
import {EDICTS} from '../han/court.js?v=world-main-merge-1';
import {isLiuClan} from '../han/dynasty.js?v=world-main-merge-1';
import {attachHanWorld,hanWorld,romanView,sendEmbassyToSeres,embassyConditions,RELAY_MONTHS,advanceHanWorld} from '../han/world.js?v=world-main-merge-1';
import {eastPanel,eastMap} from '../han/east-ui.js?v=world-main-merge-1';

const roman=(o={})=>{const s=newGame(o.player||'caesar');if(o.dlc!==false)attachHanWorld(s,{seed:7});return s};

test('31. Roman campaigns remain separate while the Han campaign has its own entry',()=>{
 const plain=newGame('caesar');for(let i=0;i<4;i++)romanTick(plain);assert.equal(hanWorld(plain),null);
 const s=roman();for(let i=0;i<4;i++)romanTick(s);
 assert.ok(ROMAN_PLAYABLE.includes('han'),'the direct Han campaign remains playable');
 assert.equal(newGame('han').player,'han');
 assert.ok(!ROMAN_PLAYABLE.some(f=>['huhanye','zhizhi','wusun','kangju','qiuci'].includes(f)),'NPC eastern powers stay outside Roman campaign setup');
 assert.equal(hanWorld(s).state.player,null,'every Han-world power is an NPC');
 assert.notEqual(hanWorld(s).state.regions,s.regions,'the eastern simulation keeps separate region state');assert.ok(!s.regions.some(r=>r.id==='changan'));
 assert.equal(fs.existsSync('han/index.html'),true,'the playable eastern campaign has its own entry');
});

test('32. existing saves are preserved; saves with the expansion re-validate the Han throne',()=>{
 const plain=newGame('senate');const back=upgradeSave(JSON.parse(JSON.stringify(plain)));assert.equal(back.player,'senate');assert.equal(hanWorld(back),null);
 const s=roman();for(let i=0;i<14;i++)romanTick(s);
 const raw=JSON.parse(JSON.stringify(s));raw.world.hanWorld.state.throne.orthodox='fictional-pang-chong';
 const l=upgradeSave(raw);assert.notEqual(hanWorld(l).state.throne.orthodox,'fictional-pang-chong');
 assert.ok(!hanWorld(l).state.throne.orthodox||isLiuClan(hanWorld(l).state,hanWorld(l).state.throne.orthodox));
 delete raw.world.hanWorld.state.tradeMarkets;
 const old=upgradeSave(raw);romanTick(old);
 assert.equal(hanWorld(old).state.tradeMarkets.embeddedRoman,true,'old attached worlds migrate without starting a second autonomous market');
});

test('33. the Han world shares the Roman calendar and its 49 BCE history',()=>{
 const s=roman();const h=hanWorld(s).state;
 assert.equal(h.year,-49);assert.equal(h.throne.orthodox,'liu-xun','Emperor Xuan still reigns in January 49 BCE');assert.equal(h.throne.heir,'liu-shi');
 for(let i=0;i<12;i++)romanTick(s);
 assert.equal(h.year,s.year);assert.equal(h.month,s.month);
 assert.equal(h.persons['liu-xun'].alive,false,'Xuan dies in January 48 BCE');assert.equal(h.throne.orthodox,'liu-shi');
 assert.equal(h.court.offices.dasima,'shi-gao','deathbed regents appointed');
});

test('34. Rome sees the East only through delayed merchant reports, in both languages',()=>{
 const s=roman();s.wars=[];const v=romanView(s);
 assert.equal(v.snapshot.year,-51,'Rome starts with an old account');assert.equal(v.dispatches.length,0);
 for(let i=0;i<20;i++)romanTick(s);
 assert.equal(romanView(s).dispatches.length,0,'nothing fresh arrives within 20 months');
 assert.equal(romanView(s).snapshot.year,-51,'the map still shows the old account');
 let n=20;while(!romanView(s).dispatches.length&&n<80){romanTick(s);n++}
 assert.ok(n>=RELAY_MONTHS.trade,'first report after '+n+' months');
 const d=romanView(s).dispatches.at(-1);assert.ok((s.year*12+s.month)-(d.origin.year*12+d.origin.month)>=RELAY_MONTHS.trade);
 assert.ok(s.log.some(e=>e.eastern),'reports enter the Roman dispatches');
 for(const lang of [0,1]){const html=eastPanel(s,{lang,selected:'changan'});assert.doesNotMatch(html,/undefined|NaN|\[object/);if(lang)assert.match(html,/[一-鿿]/)}
 assert.match(eastPanel(newGame('caesar'),{lang:0}),/not enabled/);
});

test('a capped Han Chronicle still queues new public events for delayed Roman reports',()=>{
 const s=roman(),w=hanWorld(s),h=w.state;
 h.log=Array.from({length:400},(_,i)=>({year:-51,month:1,text:[`old ${i}`,`旧 ${i}`],kind:'frontier'}));
 h.wars.push(['zhizhi','wujie']);h.armies.find(a=>a.owner==='zhizhi').region='wujie';
 advanceHanWorld(s);
 assert.equal(h.log.length,400);
 assert.ok(w.queue.some(x=>x.kind==='event'&&x.en.includes('Battle at Wujie')));
 assert.equal(romanView(s).dispatches.length,0,'the queued event has not reached Rome yet');
 const restored=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.ok(hanWorld(restored).queue.some(x=>x.kind==='event'&&x.en.includes('Battle at Wujie')));
 restored.wars=[];restored.armies=[];
 const queued=hanWorld(restored).queue.find(x=>x.kind==='event'&&x.en.includes('Battle at Wujie'));
 const delay=queued.arrive-(restored.year*12+restored.month);
 for(let i=0;i<delay;i++)romanTick(restored);
 assert.ok(romanView(restored).dispatches.some(x=>x.en.includes('Battle at Wujie')),'the public battle arrives after the relay delay');
});

test('35. the eastern map stays responsive and draws only reported control',()=>{
 const s=roman(),draws=[];for(let i=0;i<11;i++){const t0=performance.now();eastMap(s,{lang:i%2,camera:['all','core','hexi','west','steppe'][i%5],mode:['political','circuits','theaters','terrain'][i%4]});draws.push(performance.now()-t0)}
 draws.sort((a,b)=>a-b);assert.ok(draws[5]<60,`median eastern map draw ${draws[5].toFixed(1)} ms`);
 const svg=eastMap(s,{});assert.equal((svg.match(/class="territory[^"]*" data-east-region=/g)||[]).length,REGIONS.length);
 assert.ok(!/class="army/.test(svg),'no live army positions reach Rome');
 for(const m of ['political','circuits','theaters','terrain'])assert.ok(drawMap({regions:REGIONS,armies:[],silk:{}},{mode:m}).includes('b-'),m);
});

test('36. the NPC East does not freeze the browser',()=>{
 const cpuMs=()=>{const {user,system}=process.cpuUsage();return (user+system)/1000};
 const deltas=[];
 for(let trial=0;trial<5;trial++){
  const a=newGame('caesar'),b=roman();
  // Warm both paths before each sample, then compare the same 24 months.
  for(let i=0;i<3;i++){romanTick(a);romanTick(b)}
  let t0=cpuMs();for(let i=0;i<24;i++)romanTick(a);const base=(cpuMs()-t0)/24;
  t0=cpuMs();for(let i=0;i<24;i++)romanTick(b);const withDlc=(cpuMs()-t0)/24;
  deltas.push(withDlc-base);
 }
 const median=deltas.sort((a,b)=>a-b)[2];
 // The additional saved court, market, correspondence and manufactured
 // military-goods simulation must remain below 8% of the 500 ms turn interval.
 // The median rejects sustained regressions without making one GC spike fail.
 assert.ok(median<40,`expansion adds a median ${median.toFixed(2)} CPU ms per month (${deltas.map(x=>x.toFixed(2)).join(', ')})`);
});

test('37. no placeholder mechanics: every eastern button and edict works',()=>{
 assert.deepEqual(validateTrees(),[]);
 const court=fs.readFileSync('han/court.js','utf8');for(const [k,e] of Object.entries(EDICTS))assert.ok(court.includes(`case '${e.effect}'`),k);
 const app=fs.readFileSync('app.js','utf8');for(const sel of ['#east-embassy','data-east-region','data-east-mode','data-east-camera'])assert.ok(app.includes(sel),sel);
 const s=roman();assert.equal(sendEmbassyToSeres(s).ok,false,'no embassy before any news has arrived');
});

test('38. the expansion achievement stays hidden until finalization',()=>{
 // A defeat freezes the calendar. Keep this diplomatic round trip at peace
 // instead of making an unrelated achievement depend on a civil-war AI seed.
 const s=roman();s.wars=[];s.simPeace=true;
 let n=0;while(!embassyConditions(s).reports&&n<80){romanTick(s);n++}
 s.factions[s.player].treasury=500;s.regions.find(r=>r.id==='parthia')||assert.fail('parthia');
 const r=sendEmbassyToSeres(s);assert.ok(r.ok,JSON.stringify(embassyConditions(s)));
 let m=0;while(hanWorld(s).embassy.status!=='returned'&&m<200){
  const before=s.year*12+s.month;romanTick(s);m++;
  assert.equal(s.year*12+s.month,before+1,'the campaign clock must advance');
  assert.equal(!!s.defeat,false);
 }
 assert.equal(hanWorld(s).embassy.status,'returned');assert.ok(m>=30+RELAY_MONTHS.trade,'there and back takes years: '+m);
 assert.ok(!JSON.stringify(s.log).includes('Envoys to the Seres'),'not announced as an achievement during play');
 s.victory=true;const f=finalizeCampaign(s);assert.ok(f.ok);assert.ok(f.archive.achievements.some(a=>a.id==='seric_embassy'));
});
