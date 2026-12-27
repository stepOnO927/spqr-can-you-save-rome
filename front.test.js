import test from 'node:test';
import {emergencyTax,discharge,civilRelief,coverFlanks,stalledAssembly,fieldTerms,offerTerms,answerTerms,regroupTarget,overloadedReturn,resistingSiege,breakout,recentSetback,envelop,resettle,reconcile,relief,peaceInterest,convention,petition,quorum,convene,quarters,localCommand,backtrack,surrender,occupation,consign,payArrears,takeStores,remobilize,theatreOrders,campaignReview,settlement,rebuild,phase,recordFront,zone,screenRoad,accounts,allegiance,ledger,losses,recover,fieldAction,validateFront,militia,intersect,lines,power,strategy,fieldOrders,allowRecruit} from './front.js';
test('casualties, reserves and ransom',()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
let side={};losses(s,a,1000,false,'senate',side);a.men-=1000;check(Object.values(side.casualties).reduce((a,b)=>a+b)===1000);check(fieldAction(s,a.id,'aid'));check(fieldAction(s,a.id,'ransom'));check(!fieldAction(s,a.id,'ransom'));for(let i=0;i<7;i++){s.month++;recover(s)}check(a.men===5460&&s.front.returned===460&&f.manpower===2160);check(fieldAction(s,a.id,'draft')&&!fieldAction(s,a.id,'draft'));validateFront(s)
});
test('road contact and militia conservation',()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);a.move={to:b.region,progress:1};b.move={to:a.region,progress:1};intersect(s,new Map(),()=>{});check(!a.move||!b.move);check(militia(s,b,s.regions[0])===false);s.regions[0].tax=6;check(militia(s,b,s.regions[0]));const m=f.manpower;militia(s,b,s.regions[0]);check(f.manpower===m);lines(s,()=>[]);check(f.manpower===2000&&s.front.routes.xiii.length===1);check(Number.isFinite(power(s,a,s.regions[0])))
});
test('reported campaign objective',()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);Object.assign(s.regions[1],{tax:4,x:5,y:2});Object.assign(s.regions[0],{tax:3,x:2,y:3});const plan=strategy(s,'caesar',s.regions.slice(1),s.regions.slice(0,1));check(plan.target==='italiaN'&&plan.end===-581);check(fieldOrders(s,a,plan,[s.regions[1]],()=>3000,()=>({ok:true})));check(allowRecruit(s,'senate',[]))
});
import {dispatches,politics,decide} from './civic-events.js';
test('poltest',()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);check(accounts(s,a.owner,s.regions.slice(0,1)).food===1);check(accounts(s,b.owner,s.regions.slice(1)).pay===-1);s.regions.push(...['roma','picenum','italiaS'].map(id=>({id,owner:'caesar',loyalty:70})));s.battles=[1,2].map(()=>({year:s.year,month:1,attacker:a,defender:b,attackerWins:true}));s.regions[1].name=['north','北'];b.move={};let opened=0;for(let i=0;i<7;i++){s.month++;allegiance(s,()=>{opened++;return {ok:true}},()=>[{to:'roma'}],()=>{})}check(opened===1)
});
test('frtest',()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);check(fieldAction(s,a.id,'depot'));check(!fieldAction(s,a.id,'depot'));check(fieldAction(s,a.id,'train'));for(let i=0;i<3;i++)recover(s);check(a.skill===4&&s.front.graduates.caesar===1);check(f.treasury===54)
});
test('evcheck',()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
s.front={opened:-598,captives:[]};s.seed=72;politics(s,'caesar',false,()=>[],()=>{});check(dispatches.length===72&&new Set(dispatches.map(d=>d[0])).size===72&&dispatches.slice(60).filter(d=>d[2]==='exile').length===6);check(decide(s,'caesar',true)&&!decide(s,'caesar',true));s.month+=2;politics(s,'caesar',false,()=>[],()=>{});check(!s.front.politics.caesar.pending);
});
test('road screening charged once and territorial replay',()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
s.alliances=[];recordFront(s);recordFront(s);check(s.front.history.length===1);const post={id:'post',owner:b.owner,fort:3};s.regions.push(post);a.move={remaining:2,totalMonths:2};for(let i=0;i<2;i++)screenRoad(s,a,s.regions[1],()=>[{to:'post'}],()=>{});check(a.move.remaining===2&&a.fatigue===11);s.victory=true;recordFront(s);check(s.front.history.at(-1).stage===6)
});

test('restore a lost standard without duplicating veterans',()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.front.tradition.old={owner:'caesar',name:['X','十']};s.front.care=[{id:'old',owner:'caesar'}];let calls=0;const levy=()=>{calls++;s.armies.push({id:'new'});return true};check(!rebuild(s,'old',b.region,levy));check(rebuild(s,'old',a.region,levy));check(!rebuild(s,'old',a.region,levy));check(calls===1&&s.front.care[0].id==='new')
});

test('one loan installment per month and finite grain stock',()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);f.stability=70;s.regions[0].tax=7;check(fieldAction(s,null,'bonds'));check(f.treasury===110&&!fieldAction(s,null,'bonds'));for(let i=0;i<12;i++){s.month++;recover(s);recover(s)}check(!s.front.bonds.caesar&&f.treasury===74);const grain={stock:1,price:3};s.markets={regions:{cisalpine:{goods:{grain}}}};check(fieldAction(s,a.id,'grain')&&!fieldAction(s,a.id,'grain'));check(f.food===44&&f.treasury===71&&grain.stock===0)
});

test('one settlement, real casualties and command record',()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
s.alliances=[];recordFront(s);s.regions.push({id:'roma',owner:a.owner});s.month++;s.victory=true;recordFront(s);check(settlement(s,'senatus'));check(!settlement(s,'dictator'));check(f.treasury===62&&f.legitimacy===58);s.battles=[{attacker:a,defender:b,lossA:300,lossD:900,attackerWins:true,month:2,year:s.year}];let m=campaignReview(s);check(m.loss===300&&m.events.length===5&&m.leaders[0].wins===1)
});

test('depleted armies prepare before discretionary spending',()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.regions[1].owner='caesar';a.region=b.region;b.region='roma';b.morale=59;s.regions.push({id:'roma',owner:b.owner},{id:'italiaS',owner:b.owner});let calls=[];for(let side of ['senate','caesar'])theatreOrders(s,side,(_,id,cmd)=>{calls.push(cmd);return {ok:true}},()=>false);check(calls.join()==='retreat,reinforce');check(a.trainingMonth===-587);
});
test('captured stores cannot duplicate and levies require manpower',()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.regions[0].tax=7;s.regions[0].name=['C','山'];for(let i=0;i<2;i++)takeStores(s,s.regions[0],'senate',()=>{});check(f.treasury===92&&f.food===44&&s.factions.senate.treasury===68&&s.factions.senate.food===36);s.armies.shift();check(!remobilize(s,'caesar',()=>true,()=>false));f.manpower=5000;check(remobilize(s,'caesar',()=>true,()=>false))
});

test('arrears accumulate once, grain supply is finite',()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);a.morale=30;f.stability=30;f.treasury=-90;const g={price:3,stock:1,consumption:2,production:2};s.markets={regions:{cisalpine:{goods:{grain:g}}}};check(consign(s,a.owner,a.region)&&!consign(s,a.owner,a.region));check(g.stock===4&&f.treasury===-83&&f.food===28);for(let i=0;i<4;i++){s.month++;payArrears(s,a.owner,()=>{});payArrears(s,a.owner,()=>{})}check(a.men===5730&&s.front.wages.caesar.left===270);f.treasury=5;s.month++;payArrears(s,a.owner,()=>{});check(s.front.wages.caesar.months===0)
});

test('wages in kind conserve the minimum food reserve',()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);const owned=s.regions.slice(0,1);f.treasury=0;f.food=70;check(!accounts(s,a.owner,owned).inKind);check(fieldAction(s,null,"payPolicy"));const q=accounts(s,a.owner,owned);check(q.inKind===2&&q.food===-5&&q.pay===-3);check(f.food===70&&f.treasury===0)
});

test('grain levy uses men, timing and political capital',()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);f.stability=60;check(fieldAction(s,a.id,'levyGrain'));check(!fieldAction(s,a.id,'draft'));s.month++;check(!fieldAction(s,a.id,'levyGrain'));check(a.men===6600&&f.food===24&&f.manpower===1400&&a.experience<4)
});

test('Roman background battles do not enable field service in Han campaigns',()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
s.player='han';const side={};losses(s,a,400,false,b.owner,side);check(!s.front&&!side.casualties)
});

test('Italian amnesty window and depot savings',()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);const r={owner:'caesar',id:'roma',loyalty:36};occupation(s,r);occupation(s,r);check(r.loyalty===54&&f.legitimacy===48&&f.food===36);const port={owner:'caesar',id:'epirus',loyalty:57};check(accounts(s,'caesar',[r,port]).shipping===2);port.depot='caesar';check(accounts(s,'caesar',[r,port]).shipping===0)
});

test('local stocks stay finite, forecasts are pure, a siege prevents release',()=>{
 const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
 ledger(s);const port={owner:'caesar',id:'epirus',food:5,loyalty:72,fieldStock:35};
 s.regions.push(port);const owned=[s.regions[0],port];
 const before=accounts(s,a.owner,owned);check(before.held===1&&port.fieldStock===35);
 check(accounts(s,a.owner,owned,true).food===before.food&&port.fieldStock===36);
 check(accounts(s,a.owner,owned,true).held===0);
 port.depot=a.owner;check(accounts(s,a.owner,owned,true).issued===2&&port.fieldStock===34);
 a.region=port.id;b.siege={region:port.id};check(!accounts(s,a.owner,owned,true).issued&&port.fieldStock===34);
 delete b.siege;check(accounts(s,a.owner,owned,true).issued===4&&port.fieldStock===30)
});
test('no overseas sortie while the last Italian army is cut off',()=>{
 const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
 ledger(s);a.region=s.regions[0].id='italiaS';a.organization=75;
 s.regions.push({id:'roma',owner:'caesar'});const moves=[];
 check(fieldOrders(s,a,{posture:'rush'},[{id:'epirus'}],()=>500,(_s,_a,kind,target)=>{check(target==='roma');moves.push(kind);return {ok:true}}));
 check(moves.join()==='move')
});

test('survivors cut off are interned exactly once and may be ransomed',()=>{
 const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
 ledger(s);const report={};surrender(s,a,'senate',report);surrender(s,a,'senate',report);
 check(a.men===0&&report.interned===6000&&s.front.captives.length===1);
 validateFront(s);check(fieldAction(s,null,'ransom')&&!fieldAction(s,null,'ransom'));
 check(f.manpower===8000&&f.treasury===30&&s.factions.senate.treasury===130)
});

test('starvation relief retains priority over market purchases on embassy dates',()=>{
 const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
 ledger(s);s.month=3;f.food=0;s.markets={regions:{cisalpine:{goods:{grain:{price:3,stock:4}}}}};
 theatreOrders(s,a.owner,()=>({ok:false}),()=>false);
 check(f.food===0&&f.treasury===80);
 s.month=4;theatreOrders(s,a.owner,()=>({ok:false}),()=>false);
 check(f.food===12&&f.treasury===71&&s.markets.regions.cisalpine.goods.grain.stock===1)
});
test('auction and purchase conserve market lots, treasury spread and rations',()=>{
 const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
 ledger(s);const g={price:3,stock:1,produced:8,consumed:7,consumption:2,production:2};
 s.markets={regions:{cisalpine:{goods:{grain:g}}}};
 check(consign(s,a.owner,a.region)&&g.stock+g.consumed===g.produced&&g.packedFromRations===3);
 check(!consign(s,a.owner,a.region)&&g.produced===11&&f.food===28);
 for(let i=0;i<3;i++)check(fieldAction(s,a.id,'grain'));
 check(g.stock===1&&g.stock+g.consumed===g.produced&&f.food===40&&f.treasury===78);
});

test('Italian field command and reversal checks respect real reserve strength',()=>{
 const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
 ledger(s);check(localCommand(s,a));b.owner='caesar';b.move={to:'roma'};check(localCommand(s,a));
 b.move=null;check(!localCommand(s,a));s.regions[1].owner='caesar';
 a.journeyHistory=[{kind:'departure',from:'italiaN',to:a.region,month:1,year:-49}];
 s.month=4;check(backtrack(s,a,'italiaN'));a.morale=37;check(!backtrack(s,a,'italiaN'));
 a.morale=77;s.month=6;check(!backtrack(s,a,'italiaN'));
});

test('border council suspends a defection for real relief and stands down for a garrison',()=>{
 const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
 const town=s.regions[0];town.name=['Camp','军营'];a.region='gaul';f.stability=30;
 for(const id of ['roma','picenum'])s.regions.push({id,owner:'senate'});
 s.battles=[{year:s.year,month:1,attacker:b,defender:a,attackerWins:true}];
 ledger(s);const step=()=>allegiance(s,()=>{throw Error('premature transfer')},()=>[{to:'italiaN'}],()=>{});
 step();check(!s.front.pressure[town.id]&&!s.front.pressureOwner[town.id]);
 s.battles.push({...s.battles[0],id:'second'});s.month++;
 step();check(s.front.pressure[town.id]===1);s.month++;step();s.month++;step();
 check(s.front.pressure[town.id]===3);a.move={to:town.id,progress:.5};s.month++;step();
 check(s.front.pressure[town.id]===3);a.move=null;a.region=town.id;s.month++;step();check(!s.front.pressure[town.id]);
 a.region='gaul';s.month++;step();check(s.front.pressure[town.id]===1);
 s.battles=[];s.month++;step();check(!s.front.pressure[town.id]&&!s.front.pressureOwner[town.id])
});
test("Home service caps the district, reduces new levies and ends when deployed",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);const r=s.regions[0];r.tax=5;const owned=[r];const before=accounts(s,a.owner,owned);
 a.musterRegion=r.id;const local=accounts(s,a.owner,owned);
 check(local.pay===before.pay-3&&local.food===before.food+3&&local.watch.labour===150);
 s.armies.push({...a,id:'levy2'});check(quarters(s,a.owner,owned).men===3000);
 s.armies.pop();a.move={to:b.region};check(!quarters(s,a.owner,owned).men);
 a.move=null;b.siege={region:a.region};check(!quarters(s,a.owner,owned).men);
 b.siege=null;r.loyalty=39;check(!quarters(s,a.owner,owned).men)
});

test("Senate must physically muster on the northern road and respect committed armies",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
s.regions.push({id:'roma',owner:'senate'});ledger(s);b.id='italy';b.men=5300;
 const pom={...b,id:'pompey',region:'roma',men:8800};s.armies.push(pom);s.month=4;
 let sent=[];const issue=(_,id,k,d)=>{sent.push([id,k,d]);return {ok:true}};
 theatreOrders(s,'senate',issue,k=>k==='pompey');check(!sent.length);
 theatreOrders(s,'senate',issue,()=>false);check(sent.length===1&&sent[0][2]==='italiaN');
 pom.region='italiaN';sent=[];theatreOrders(s,'senate',issue,()=>false);
 check(sent.length===2&&sent.every(x=>x[2]==='cisalpine'));
});

test("Paid sessions are public, interruptible and never spend twice",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);a.region='roma';s.world={};s.regions.push({id:'roma',owner:a.owner},{id:'picenum',owner:a.owner});
 check(petition(s,a.owner)&&!petition(s,a.owner)&&f.food===36);
 const vote=s.front.chamber;vote.caesar=quorum;const advance=()=>convene(s,false,()=>true,()=>{});
 advance();check(!s.victory);b.siege={region:'roma'};s.month++;advance();check(!s.victory&&vote.caesar===quorum-2);
 b.siege=null;vote.caesar=quorum;advance();s.month+=5;advance();check(!s.victory);s.month++;advance();check(s.victory&&s.victor==='caesar'&&a.men===6000&&b.men===6000);
 validateFront(s);vote.caesar++;let invalid=false;try{validateFront(s)}catch{invalid=true}check(invalid)
});

test("A session must not bury incoming offers and Pompey must cover the capital during assembly",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.regions.push({id:'roma',owner:b.owner});s.armies.push({...b,id:'italy'});b.region='roma';
 const calls=[];convene(s,false,()=>false,()=>calls.push('log'));check(!calls.length&&s.front.chamber.senate===1);
 check(fieldOrders(s,b,{posture:'guard'},[],()=>0,(_,id,kind)=>{calls.push(kind);return {ok:true}})&&calls[0]==='guard');
 s.difficulty='expert';s.month+=3;check(!localCommand(s,b));
});

test("Shared watch feeds only idle units at its own station and never pays a second payroll",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);const r=s.regions[0];r.tax=8;r.food=8;const local={...a,id:'levy',musterRegion:a.region,men:3000,experience:0};s.armies.push(local);
 const q=quarters(s,'caesar',[r]);check(q.detail===3000&&q.pay===6&&q.food===6);
 a.move={to:b.region};check(quarters(s,'caesar',[r]).detail===0);a.move=null;
 s.front.inKind={caesar:true};s.factions.caesar.food=300;
 const c=accounts(s,'caesar',[r]);check(c.pay>=-Math.round(9000/1100))
});

test("A real reserve protects a position only while stationary",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);let base=power(s,a,s.regions[0]);const wing={...a,id:'reserve',men:3000};s.armies.push(wing);
 check(power(s,a,s.regions[0])>base);wing.move={to:'roma'};check(power(s,a,s.regions[0])===base)
});

test("A claim can secure disputed gains but does not decide the other government's response",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.regions.push({id:'roma',owner:a.owner,administrativeStatus:'occupied'});f.food=15;f.stability=60;
 check(peaceInterest(s,a.owner,b.owner)==='secure');check(peaceInterest(s,b.owner,a.owner)==='normal');
 s.front.chamber={caesar:7,session:-190};check(peaceInterest(s,a.owner,b.owner)==='contest');
 check(peaceInterest(s,a.owner,'egypt')==='normal')
});

test("Protect the public vote using one existing army and release it when a second guard arrives",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.regions[0].id=a.region='roma';s.regions.push({id:'picenum',owner:a.owner});s.front.chamber={caesar:6};
 let kind='';check(fieldOrders(s,a,{posture:'rush'},[],()=>0,(_,id,key)=>{kind=key;return {ok:true}}));check(kind==='guard');
 s.armies.push({...a,id:'second',region:'picenum'});check(!localCommand(s,a))
});

test("On expert, a joint Roman operation can take command at mobilization",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.regions.push({id:'roma',owner:'senate'});s.armies.push({...b,id:'italy'});b.region='roma';check(localCommand(s,b));s.difficulty='expert';check(!localCommand(s,b))
});

test("Emergency grain is priced, physically debited and unavailable during blockade",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);const g={price:3.1,stock:1};s.markets={regions:{cisalpine:{goods:{grain:g}}}};
check(!relief(s,a.owner,-1,11));check(!relief(s,a.owner,0,22));check(relief(s,a.owner,-1,12).cost===4&&g.stock===1);
b.siege={region:a.region};check(!relief(s,a.owner,-1,20,true));b.siege=null;
check(relief(s,a.owner,-1,20,true)&&g.consumed===1&&!g.stock&&!relief(s,a.owner,-1,20,true))
});

test("A routed or reorganizing formation cannot screen a second line",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);const d=s.regions[0],base=power(s,a,d),wing={...a,id:'wing',morale:41};s.armies.push(wing);check(power(s,a,d)===base);
wing.morale=70;wing.organization=45;check(power(s,a,d)===base);wing.organization=80;wing.reorg={};check(power(s,a,d)===base);delete wing.reorg;check(power(s,a,d)>base)
});

test("March forecast considers the entire departing column before the vote",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.regions.push({id:'roma',owner:a.owner},{id:'picenum',owner:a.owner});a.region='roma';check(convention(s,a.owner).held&&!convention(s,a.owner,[a.id]).held);s.armies.push({...a,id:'rear',region:'picenum'});check(convention(s,a.owner,[a.id]).held&&!convention(s,a.owner,[a.id,'rear']).held)
});

test("Funded reconciliation needs peace, normal relations and cannot be farmed",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);f.stability=50;const go=(before,after)=>reconcile(s,a.owner,b.owner,before,after,()=>{});go(-5,10);check(f.stability===50);s.wars=[];go(-20,-5);check(f.stability===50);go(-5,10);go(-5,10);check(f.stability===58)
});

test("Displaced troops must actually settle and share the district cap",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);a.musterRegion=b.region;a.name=['x','x'];s.regions[0].name=a.name;const step=()=>resettle(s,()=>{});step();step();s.month++;a.move={};step();delete a.move;s.month++;step();s.month++;step();check(a.musterRegion===b.region);s.month++;step();check(a.musterRegion===a.region&&quarters(s,a.owner,[s.regions[0]]).men===3000)
});

test("Two pass assault requires an actual report, free commands and matched arrivals",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.difficulty='expert';b.region='cisalpine';s.regions[0].owner='senate';s.regions.push({id:'hispaniaN',owner:'senate'});s.armies.push({...b,region:'hispaniaN',id:'west'});
let orders=[],intel,months=2,held=true;const go=()=>envelop(s,'senate',(_,id)=>{orders.push(id);return {ok:true}},id=>held&&id==='west',()=>intel,id=>({ok:true,hostile:true,months:id==='west'?months:1}));
go();intel={owner:'caesar',estimate:8200};go();held=false;go();check(!orders.length);months=1;go();check(orders.join()==='pompey,west')
});

test("A battered northern column pays for morale before adding fresh manpower",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);a.men=2400;a.morale=40;let calls=[];const go=()=>theatreOrders(s,a.owner,(_,id,k)=>{calls.push(k);return {ok:true}},()=>false);go();check(calls.join()==='rally'&&a.morale===40);a.morale=60;s.month++;go();check(calls[1]==='reinforce');f.treasury=4;go();check(calls.length===2)
});

test("An organized wing can pay for a forced march to match the other flank",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.difficulty='expert';b.region='cisalpine';s.regions[0].owner='senate';s.regions.push({id:'hispaniaN',owner:'senate'});const west={...b,region:'hispaniaN',id:'west'};s.armies.push(west);
const orders=[];const go=()=>envelop(s,'senate',(_,id,k)=>{orders.push(k);return {ok:true}},()=>false,()=>({owner:'caesar',estimate:9500}),(id,t,o)=>({ok:true,hostile:true,months:id==='west'&&!o?2:1}));west.fatigue=60;go();check(!orders.length);west.fatigue=10;check(localCommand(s,west));go();check(orders.join()==='attack,forced')
});

test("Do not bounce between settled occupations unless the garrison is threatened",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);const target=s.regions[1];target.owner=a.owner;target.administrativeStatus='occupied';a.journeyHistory=[{kind:'departure',from:target.id,to:a.region,year:s.year,month:s.month}];check(backtrack(s,a,target.id));target.loyalty=28;check(!backtrack(s,a,target.id));target.loyalty=55;b.siege={region:target.id};check(!backtrack(s,a,target.id))
});

test("A pair of understrength cadres may pay for one home levy, without overriding joint orders",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);a.men=2050;s.armies.push({...a,id:'viii'});f.manpower=3400;const calls=[];const recruit=(_,id)=>{calls.push(id);return true};
check(!remobilize(s,a.owner,recruit,()=>true));check(remobilize(s,a.owner,recruit,()=>false));check(!remobilize(s,a.owner,recruit,()=>false));check(calls.join()==='cisalpine')
});

test("Two depleted commands may regroup at Narbo before their route is cut",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);a.men=2300;s.regions.push({id:'narbo',owner:a.owner});const west={...a,region:'narbo',id:'viii'};s.armies.push(west);const orders=[];const go=k=>theatreOrders(s,a.owner,(_,id,kind,to)=>{orders.push([id,kind,to]);return {ok:true}},id=>id===k);go(west.id);check(orders[0][1]==='reinforce');go('');check(orders[1].join()==='xiii,retreat,narbo')
});

test("The threatened destination must be secured before retreating veterans arrive",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);a.men=2050;a.move={intent:'retreat',to:'narbo'};s.regions.push({id:'narbo',owner:a.owner,loyalty:80});f.manpower=3300;const calls=[];check(remobilize(s,a.owner,(_,r)=>{calls.push(r);return true},()=>false));check(calls.join()==='narbo')
});

test("Count only known failed attacks on this route since the last victory",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);const hit={region:b.region,year:s.year,month:s.month,attacker:a,defender:b,attackerWins:false};s.battles=[hit,hit];check(recentSetback(s,a.owner,b.region)===2);s.battles.unshift({...hit,attackerWins:true});check(!recentSetback(s,a.owner,b.region));s.month=9;check(!recentSetback(s,a.owner,b.region))
});

test("External war logistics charge only once per court and stop with peace",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);const own=[s.regions[0]],base=accounts(s,a.owner,own);s.factions.egypt={};s.wars.push(['egypt',a.owner],[a.owner,'egypt'],[a.owner,'rebels']);const active=accounts(s,a.owner,own);check(active.external===1&&active.food===base.food-1&&active.pay===base.pay+2);s.wars.length=1;check(accounts(s,a.owner,own).pay===base.pay)
});

test("A strained treasury can keep a sole watch at a safe port",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);b.region='sicilia';s.regions.push({id:'sicilia',owner:b.owner});s.armies.push({...b,id:'rome',region:'roma'});s.factions.senate.treasury=25;const commands=[];check(fieldOrders(s,b,{posture:'guard'},[],()=>0,(_,id,kind)=>{commands.push(kind);return {ok:true}})&&commands[0]==='guard')
});

test("Breakouts obey reported strength, route timing and joint reservations",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.regions[0].owner=b.owner;s.regions.push({id:'narbo',owner:a.owner});a.region='narbo';s.armies.push({...a,id:'viii'});let count=0,strength=25000;const go=blocked=>breakout(s,a.owner,()=>{count++;return {ok:true}},k=>k===blocked,()=>({owner:b.owner,estimate:strength}),()=>({ok:true,hostile:true,months:2}));go();strength=10000;go('viii');check(!count);go();check(count===2)
});

test("Delivered local bands can veto an attack against a concentrated army",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.regions[0].owner=b.owner;s.regions.push({id:'narbo',owner:a.owner});a.region='narbo';s.armies.push({...a,id:'viii'});let count=0;breakout(s,a.owner,()=>{count++;return {ok:true}},()=>false,()=>({owner:b.owner,estimate:1000,local:24000}),()=>({ok:true,hostile:true,months:2}));check(!count)
});

test("Retained veteran experience degrades continuously through replacements",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);const target=s.regions[1];a.experience=2;const elite=power(s,a,target);a.experience=1.5;const mixed=power(s,a,target);a.experience=1;const green=power(s,a,target);check(green<mixed&&mixed<elite&&Math.abs(mixed-(green+elite)/2)<1e-7)
});

test("A besieged district still resists until the city actually surrenders",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.armies=[a];a.siege={region:b.region,remaining:3};check(resistingSiege(s,b.owner)&&!resistingSiege(s,a.owner));a.siege.localEntityId='village';check(!resistingSiege(s,b.owner));delete a.siege.localEntityId;a.siege.remaining=0;check(!resistingSiege(s,b.owner));a.siege.remaining=2;s.regions[1].owner=a.owner;check(!resistingSiege(s,b.owner))
});

test("Supply withdrawals consider incoming loads, reopened depots and urgent relief",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);const target=s.regions[1];target.owner=a.owner;target.supply=8;a.lastRelief={from:b.region,at:-587};check(!overloadedReturn(s,a,b.region));b.owner=a.owner;b.region=a.region;b.move={to:target.id};check(overloadedReturn(s,a,target.id));b.move=null;check(!overloadedReturn(s,a,target.id));target.administrativeStatus='occupied';check(overloadedReturn(s,a,target.id));target.loyalty=32;check(!overloadedReturn(s,a,target.id));target.loyalty=85;target.depot=a.owner;check(!overloadedReturn(s,a,target.id));target.supply=4;b.siege={region:target.id};check(!overloadedReturn(s,a,target.id));b.siege=null;s.month=10;check(!overloadedReturn(s,a,target.id))
});

test("Postwar councils settle outstanding bills and offer civic choices without armies",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);f.stability=60;s.seed=7;s.front.opened-=12;const step=()=>politics(s,a.owner,false,()=>[],()=>{});step();check(decide(s,a.owner,true));s.wars=[];s.armies=[];s.month+=2;step();const w=s.front.politics[a.owner];check(!w.pending&&!w.open);s.year+=2;s.month=6;step();check(w.open&&w.open.unit===null&&decide(s,a.owner,true))
});

test("Only a siege of the last seat can interrupt an existing notice",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.armies=[a];a.siege={region:b.region,remaining:3};
const notice={remaining:1};check(resistingSiege(s,b.owner,notice));
s.regions.push({id:'reserve',owner:b.owner});check(!resistingSiege(s,b.owner,notice));
check(resistingSiege(s,b.owner));
});

test("Rebuild a stranded command from paid reserves without issuing a second levy",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);a.region='narbo';a.men=2800;s.regions[0].owner=b.owner;s.regions.push({id:a.region,owner:a.owner});
check(!regroupTarget(s,a.owner,()=>true));check(regroupTarget(s,a.owner)===a);
check(fieldAction(s,a.id,'draft'));check(f.food===36&&f.treasury===72&&f.manpower===1400&&a.men===3400);
check(!regroupTarget(s,a.owner));s.month++;f.food=21;check(!regroupTarget(s,a.owner));
f.food=30;a.organization=60;check(!regroupTarget(s,a.owner));a.organization=75;a.men=5400;check(!regroupTarget(s,a.owner))
});

test("A paid reserve order at Narbo respects allied commitments, morale and the monthly limit",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
// With only 900 reserves the emergency draft is the only affordable cohort.
f.manpower=900;
ledger(s);a.region='narbo';a.men=2800;s.regions[0].owner=b.owner;s.regions.push({id:a.region,owner:a.owner});
const issue=()=>{throw Error('unexpected march')};
theatreOrders(s,a.owner,issue,()=>true);check(a.men===2800);
theatreOrders(s,a.owner,issue,()=>false);check(a.men===3400&&f.treasury===72);
theatreOrders(s,a.owner,issue,()=>false);check(a.men===3400&&f.treasury===72);
s.month++;a.morale=30;theatreOrders(s,a.owner,issue,()=>false);check(a.men===3400)
});

test("Reported loss of the pass commits a rested second line without peeking at marches",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);a.region='narbo';a.men=2600;s.regions[0].owner=b.owner;s.regions.push({id:'narbo',owner:a.owner});s.armies.push({...a,id:'viii'});
const orders=[];const go=threats=>fieldOrders(s,a,{posture:'guard'},threats,()=>0,(_,id,kind)=>{orders.push(kind);return {ok:true}});
go([{id:'hispaniaN'}]);check(!orders.includes('defend'));go([s.regions[0]]);check(orders.at(-1)==='defend');
});

test("A slower column can stay behind while two compatible legions counterattack",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.regions[0].owner=b.owner;s.regions.push({id:'narbo',owner:a.owner});a.region='narbo';
s.armies.push({...a,id:'viii'},{...a,id:'watch',men:7000,experience:0});const sent=[];
breakout(s,a.owner,(_,id)=>{sent.push(id);return {ok:true}},()=>false,()=>({owner:b.owner,estimate:10000}),id=>({ok:true,hostile:true,months:id==='watch'?3:2}));
check(sent.join()==='xiii,viii');
});

test("Field negotiations spend real funds, can be interrupted and cannot bypass peace refusal",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.world={};a.region='roma';
for(const id of ['roma','picenum','italiaS'])s.regions.push({id,owner:a.owner});
s.battles=[1,2,3].map(i=>({year:-49,month:1,attacker:a,defender:b,attackerWins:true,lossD:2000}));
const run=ok=>convene(s,false,()=>ok,()=>{});
check(offerTerms(s,a.owner)&&!offerTerms(s,a.owner)&&f.treasury===74&&f.food===34);
s.month=4;run(true);check(!s.victory);s.month=5;run(false);check(!s.victory&&!s.front.parley&&!offerTerms(s,a.owner));
s.year=-48;check(!offerTerms(s,a.owner));s.battles[0].lossD+=400;check(offerTerms(s,a.owner));s.regions.at(-1).owner=b.owner;run(true);check(!s.front.parley&&!s.victory);
});

test("No silent surrender by a human and no credit for minor fights",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.world={};a.region='roma';
for(const id of ['roma','picenum','italiaS'])s.regions.push({id,owner:a.owner});
s.battles=[1,2,3].map(i=>({year:-49,month:1,attacker:a,defender:b,attackerWins:true,lossD:2000}));
const run=ok=>convene(s,false,()=>ok,()=>{});
s.regions[1].owner=a.owner;s.player=b.owner;b.men=100;check(!offerTerms(s,a.owner));b.men=6000;
run(true);check(s.front.parley);s.month=5;run(true);check(!s.defeat);
s.year=-48;s.battles[0].lossD+=400;run(true);check(answerTerms(s,b.owner,false));run(true);check(!s.defeat&&!s.front.parley);
});

test("Successful field settlement is distinct from a ratified vote",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.world={};a.region='roma';
for(const id of ['roma','picenum','italiaS'])s.regions.push({id,owner:a.owner});
s.battles=[1,2,3].map(i=>({year:-49,month:1,attacker:a,defender:b,attackerWins:true,lossD:2000}));
const run=ok=>convene(s,false,()=>ok,()=>{});
check(offerTerms(s,a.owner));s.month=5;run(true);check(s.victory&&s.front.fieldPeace.id===a.owner&&!s.front.chamber?.ratified);
});

test("A dormant vote cannot permanently veto ordinary negotiations",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.world={};a.region='roma';
for(const id of ['roma','picenum','italiaS'])s.regions.push({id,owner:a.owner});
s.battles=[1,2,3].map(i=>({year:-49,month:1,attacker:a,defender:b,attackerWins:true,lossD:2000}));
const run=ok=>convene(s,false,()=>ok,()=>{});
s.front.chamber={caesar:9,session:Math.floor((s.year*12+s.month)/3)};f.stability=55;
check(peaceInterest(s,a.owner,b.owner)==='contest');s.year+=3;check(!stalledAssembly(s));a.morale=20;
check(stalledAssembly(s)&&peaceInterest(s,a.owner,b.owner)==='normal');
a.morale=70;check(petition(s,a.owner)&&!stalledAssembly(s));
});

test("War-weary veterans can pursue an exposed route, not a fresh concentration",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.regions[0].owner=b.owner;s.regions.push({id:'narbo',owner:a.owner});a.region='narbo';a.morale=61;a.organization=62;s.armies.push({...a,id:'viii'});let count=0;
const go=estimate=>breakout(s,a.owner,()=>{count++;return {ok:true}},()=>false,()=>({owner:b.owner,estimate}),()=>({ok:true,hostile:true,months:2}));
go(21000);check(!count);go(6000);check(count===2);
});

test("Experienced planners keep a supported Italian spearhead available",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.difficulty='expert';s.armies.push({...a,id:'viii'});check(localCommand(s,a));s.armies[2].men=500;check(localCommand(s,a));s.armies[2].men=4000;s.difficulty='standard';check(!localCommand(s,a));
});

test("An isolated column can exploit a reported coastal approach after a repulse",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.difficulty='hard';a.region='italiaN';s.regions[1].owner=a.owner;b.region='roma';s.battles=[{year:s.year,month:s.month,attacker:a,defender:b,attackerWins:false,region:'roma'}];let to;
fieldOrders(s,a,{posture:'rush'},[{id:'roma'},{id:'picenum'}],()=>2100,(_,id,k,d)=>{to=d;return {ok:true}});check(to==='picenum');
});

test("Both rested lines must be under defensive orders to screen the flanks",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);a.order={kind:'defend'};const west={...a,id:'viii',order:{kind:'guard'}};const covered=()=>coverFlanks(s,[a,west],s.regions[0]);check(covered());west.fatigue=40;check(!covered());west.fatigue=0;west.order=null;check(!covered())
});

test("Italian reserve policy releases the gateway after loss of control",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.difficulty='hard';s.regions.push({id:'roma',owner:b.owner});s.armies.push({...b,id:'italy'});b.region='roma';s.front.italianPlan='campaign';check(!localCommand(s,b));s.front.italianPlan='hold';check(localCommand(s,b));s.regions[1].owner=a.owner;check(!localCommand(s,b))
});

test("Prepared veteran defense requires a supplied station, rested officers and a supporting unit",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);const d=s.regions[0];s.armies.push({...a,id:'wing'});a.order={kind:'defend'};
s.front.routes[a.id]=[d.id];const ready=power(s,a,d);a.order.kind='hold';check(power(s,a,d)<ready);a.order.kind='defend';
s.front.routes[a.id]=[];check(power(s,a,d)<ready);a.provisions=1;check(power(s,a,d)===ready);
});

test("A breakout can accelerate only when both columns can arrive together and the station is supplied",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.regions[0].owner=b.owner;s.regions.push({id:'narbo',owner:a.owner});a.region='narbo';s.armies.push({...a,id:'viii'});const orders=[];
const go=()=>breakout(s,a.owner,(_,id,k)=>{orders.push(k);return {ok:true}},()=>false,()=>({owner:b.owner,estimate:4000}),(_,to,o)=>({ok:true,hostile:true,months:o?.pace==='forced'?1:2}));
f.food=11;go();check(!orders.length);f.food=32;go();check(orders.join()==='forced,forced');a.fatigue=55;go();check(orders.slice(-2).join()==='attack,attack')
});

test("Civil recovery is paid, respects six months between grants and stops at peace thresholds",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);f.stability=49;f.legitimacy=35;check(!civilRelief(s,a.owner));s.wars=[];check(civilRelief(s,a.owner)===a.region&&f.treasury===80);check(fieldAction(s,null,'recoverTown')&&!fieldAction(s,null,'recoverTown'));check(f.stability===54&&f.legitimacy===38&&f.treasury===70&&f.food===32&&s.regions[0].loyalty===86);s.month=7;check(fieldAction(s,null,'recoverTown'));s.year++;check(!civilRelief(s,a.owner));
});

test("Expert command does not issue a war bond to reinforce an already full spearhead",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.difficulty='expert';a.region='italiaN';s.regions[1].owner=a.owner;a.men=8400;f.treasury=16;f.stability=65;s.regions[0].tax=3;s.regions[1].tax=10;theatreOrders(s,a.owner,()=>({ok:false}),()=>false);check(f.treasury===16&&!s.front.bonds);a.men=6000;theatreOrders(s,a.owner,()=>({ok:false}),()=>false);check(f.treasury===46&&s.front.bonds.caesar.due===36)
});

test("Peace demobilization balances men, preserves a cadre and cannot repeat on reload",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);a.mounted=300;check(!discharge(s,a.owner));s.wars=[];check(discharge(s,a.owner).count===3000&&a.men===6000);
check(fieldAction(s,null,'discharge')&&a.men===3000&&a.mounted===150&&f.manpower===5000&&f.treasury===80&&f.food===40);
check(!discharge(JSON.parse(JSON.stringify(s)),a.owner,true));s.month=4;a.move={};check(!discharge(s,a.owner));a.move=null;discharge(s,a.owner,true);s.month=7;discharge(s,a.owner,true);check(a.men===1200&&f.manpower===6800);
});

test("A solvent or disloyal base cannot be repeatedly taxed for a breakout",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);f.tax='normal';const go=()=>emergencyTax(s,a.owner,(_,id,level)=>{f.tax=level;return true});
go();check(f.tax==='normal');f.treasury=10;go();check(f.tax==='normal');f.food=55;go();check(f.tax==='high');s.month=5;go();check(f.tax==='normal');go();check(f.tax==='normal');
s.year++;s.regions[0].loyalty=48;go();check(f.tax==='normal');s.regions[0].loyalty=80;go();check(f.tax==='high');s.wars=[];go();check(f.tax==='normal')
});

test("Reunited columns can press into Italy after recapture, without confusing a start position with a counterattack",()=>{
const a={owner:'caesar',id:'xiii',men:6000,region:'cisalpine',experience:4,morale:75,skill:3},b={...a,id:'pompey',region:'italiaN',owner:'senate'},f={treasury:80,manpower:2000,food:40,legitimacy:50},s={player:'caesar',armies:[a,b],year:-49,month:1,factions:{caesar:f,senate:{...f}},regions:[{id:a.region,owner:a.owner,food:4,loyalty:80},{id:b.region,owner:b.owner,food:4,loyalty:85}],wars:[['caesar','senate']]};function check(x){if(!x)throw Error('failed')}
ledger(s);s.regions.push({id:'narbo',owner:a.owner});s.armies.push({...a,id:'viii'});let orders=[];
const go=()=>breakout(s,a.owner,(_,id,kind,to)=>{orders.push(to);return{ok:true}},()=>false,()=>({owner:b.owner,estimate:4000}),()=>({ok:true,hostile:true,months:2}));
go();check(!orders.length);a.journeyHistory=[{kind:'arrival',from:'narbo',to:a.region,year:s.year,month:s.month}];go();check(orders.join()==='italiaN,italiaN');s.month=9;go();check(orders.length===2);a.journeyHistory[0].kind='departure';s.month=4;go();check(orders.length===4);
});

test("A displaced command pays from its own stores and cannot tax the host province",()=>{
 const a={id:'xiii',owner:'caesar',region:'gaul',men:900,morale:62};
 const f={food:40,treasury:40,manpower:900,stability:50,legitimacy:40};
 const s={year:-49,month:1,seed:1,player:'caesar',front:{opened:-605,captives:[]},factions:{caesar:f},regions:[{id:'gaul',owner:'senate',loyalty:75}],armies:[a],wars:[['caesar','senate']]};
 const step=()=>politics(s,'caesar',false,()=>[],()=>{});
 step();
 const w=s.front.politics.caesar;
 if(dispatches[w.open.index][2]!=='exile'||w.open.region!=='gaul'||!decide(s,'caesar',true)||decide(s,'caesar',true))throw Error('exile choice');
 s.month+=2;step();if(w.pending||s.regions[0].loyalty!==75)throw Error('foreign settlement');
 s.wars=[];s.regions[0].owner='caesar';s.armies=[];step();
 s.year++;step();
 if(dispatches[w.open.index][2]!=='rebuild'||!decide(s,'caesar',true))throw Error('civil budget');
});
