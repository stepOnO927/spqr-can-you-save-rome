import test from 'node:test';
import assert from 'node:assert/strict';
import {newHanGame,tick,moveArmy,loadHanSave,serialize} from '../han/engine.js?v=world-main-merge-1';
import {aiMilitary,answerProposal,setRelation,access,propose,treaty,marchRoutes,revokePassage} from '../han/frontier.js?v=world-main-merge-1';
import {marchPreview} from '../han/march-preview.js';
import {monthIndex} from '../han/util.js?v=world-main-merge-1';
import {neighbours} from '../han/military.js?v=world-main-merge-1';

const plan=(s,f)=>aiMilitary(s,f,{issueMove:(a,to)=>moveArmy(s,a.id,to,{owner:f})});
const report=(s,viewer,id,owner=id,men=0)=>{
 s.intel[viewer][id]={owner,month:monthIndex(s),armies:men?[{owner,men}]:[]};
};
const reload=s=>loadHanSave(serialize(s));
const army=(s,f)=>s.armies.find(a=>a.owner===f);
const letters=s=>s.proposals.filter(p=>p.type==='military_access');

test('Han route advice compares real paths, can be declined and never gives the army a shortcut',()=>{
 const s=newHanGame('han',{seed:49}),a=army(s,'han'),before=serialize(s);
 const paths=marchRoutes(s,a,'henan');
 assert.deepEqual(paths.map(p=>p.legs[0].id).sort(),['hedong','hongnong','nanyang']);
 for(const path of paths){
  assert.equal(path.months,path.legs[0].id==='nanyang'?3:2);
  assert.ok(path.legs.every(l=>l.right==='own'&&neighbours(l.from).includes(l.id)));
 }
 const html=marchPreview(paths,1,1,String);
 assert.match(html,/备选 1/);assert.match(html,/仅下达首段行军令/);
 assert.match(html,/需求 \/ 容量/);assert.equal(serialize(s),before);
 assert.equal(moveArmy(s,a.id,'henan').reason,'not_adjacent');
 assert.equal(moveArmy(s,a.id,paths[1].legs[0].id).ok,true);
 assert.notEqual(a.move.to,'henan');
});

test('the road book prices the arrival date and does not consult hidden supply or unobserved regiments',()=>{
 const s=newHanGame('kangju',{seed:49}),a=army(s,'kangju'),host='sogd_samarkand';
 const paths=()=>marchRoutes(s,a,host);
 const original=paths();
 assert.equal(original[0].legs[0].right,'request');
 assert.equal(original[0].legs[0].capacity,null);
 const site=s.regions.find(x=>x.id===host);
 site.supply=999;site.granary=80;site.owner='parthia';
 army(s,host).men=150000;
 assert.deepEqual(paths(),original);
 site.owner=host;
 setRelation(s,'kangju',host,90);
 assert.equal(propose(s,'kangju',host,'military_access').proposal.status,'accepted');
 assert.equal(paths()[0].legs[0].right,'permit');
 const letter=treaty(s,'military_access','kangju',host);
 letter.since=monthIndex(s)-11;letter.expiresAt=monthIndex(s)+1;
 assert.equal(paths()[0].legs[0].right,'expires');
 assert.equal(moveArmy(s,a.id,host).reason,'no_access');
 delete s.intel.kangju[host];s.treaties=[];
 // The opening dependency still identifies the court, but gives no fresh report.
 assert.equal(paths()[0].legs[0].stale,true);
 assert.doesNotMatch(marchPreview(paths(),0,0,String),/id="han-route-request"/);
 s.dependencies=s.dependencies.filter(d=>d.subject!==host);
 const unknown=paths().find(r=>r.legs.length===1).legs[0];
 assert.equal(unknown.right,'unknown');assert.equal(unknown.threats,null);
 assert.doesNotMatch(marchPreview(paths(),0,0,String),/Samarkand|150000|999/);
});

test('old military reports mark a threat as uncertain and cannot block an alternative home road forever',()=>{
 const s=newHanGame('han',{seed:49}),a=army(s,'han');
 s.wars.push(['han','zhizhi']);
 report(s,'han','hongnong','han',25000);
 s.intel.han.hongnong.armies[0].owner='zhizhi';
 const paths=marchRoutes(s,a,'henan');
 assert.equal(paths[0].legs[0].id,'hedong');
 const risk=paths.find(p=>p.legs[0].id==='hongnong');
 assert.equal(risk.legs[0].threats,25000);
 s.intel.han.hongnong.month-=7;
 const aged=marchRoutes(s,a,'henan').find(p=>p.legs[0].id==='hongnong');
 assert.equal(aged.legs[0].threats,null);
 assert.doesNotMatch(marchPreview([aged],0,0,String),/25000/);
});

test('an unrenewed permit recalls the guest after a save without declaring war or annexing the host',()=>{
 let s=newHanGame('han',{seed:49});const f='kangju',host='sogd_samarkand';
 setRelation(s,f,host,90);
 assert.equal(propose(s,f,host,'military_access').proposal.status,'accepted');
 assert.ok(moveArmy(s,army(s,f).id,host,{owner:f}).ok);
 for(let i=0;i<11;i++)tick(s);
 assert.equal(army(s,f).region,host);
 s=reload(s);tick(s);
 assert.equal(army(s,f).move?.to,f);assert.equal(access(s,f,host),false);
 tick(s);assert.equal(army(s,f).region,f);
 assert.equal(s.regions.find(r=>r.id===host).owner,host);
});

test('an AI column negotiates two separate hosts before a three-leg return, with saves each month',()=>{
 let s=newHanGame('han',{seed:49});
 const f='kangju',waypoints=['sogd_bukhara','sogd_samarkand'];
 army(s,f).region='chorasmia';army(s,f).withdrawing=true;s.intel[f]={};
 for(const host of waypoints){report(s,f,host);setRelation(s,f,host,80)}
 plan(s,f);plan(s,f);
 assert.equal(letters(s).length,1);assert.ok(!army(s,f).move);
 const stops=[];
 for(let i=0;i<5;i++){
  s=reload(s);tick(s);
  if(stops.at(-1)!==army(s,f).region)stops.push(army(s,f).region);
 }
 assert.deepEqual(stops,['chorasmia',...waypoints,f]);
 assert.deepEqual(letters(s).map(p=>[p.to,p.status]),waypoints.map(id=>[id,'accepted']));
 assert.equal(army(s,f).withdrawing,false);
 for(const id of waypoints)assert.equal(s.regions.find(r=>r.id===id).owner,id);
});

test('a denied withdrawal replans through another court and does not repeat the rejected application',()=>{
 let s=newHanGame('kangju',{seed:49});
 const f='wusun';army(s,f).region='sogd_samarkand';army(s,f).withdrawing=true;
 s.intel[f]={};
 for(const host of ['kangju','dayuan']){report(s,f,host);setRelation(s,f,host,80)}
 plan(s,f);plan(s,f);
 assert.equal(letters(s).length,1);assert.ok(!army(s,f).move);
 assert.equal(letters(s)[0].status,'pending');
 assert.ok(answerProposal(s,letters(s)[0].id,false).ok);
 s=reload(s);tick(s);
 assert.equal(army(s,f).move.to,'dayuan');
 for(let i=0;i<3;i++)tick(s);
 assert.equal(army(s,f).region,f);
 assert.deepEqual(letters(s).map(p=>p.status),['rejected','accepted']);
});

test('a legal dead end cannot displace a route home or expose an unseen onward court',()=>{
 const s=newHanGame('han',{seed:49}),f='kangju',a=army(s,f);
 a.region='sogd_bukhara';a.withdrawing=true;s.intel[f]={};
 report(s,f,'chorasmia');setRelation(s,f,'chorasmia',80);
 assert.equal(propose(s,f,'chorasmia','military_access').proposal.status,'accepted');
 plan(s,f);assert.ok(!a.move);assert.ok(a.withdrawing);
 assert.equal(letters(s).length,1);
 report(s,f,'sogd_samarkand');setRelation(s,f,'sogd_samarkand',80);
 tick(s);assert.equal(a.move.to,'sogd_samarkand');
});

function relief(stock,player='qiuci'){
 const s=newHanGame(player,{seed:49});
 s.armies=s.armies.filter(a=>a.region!=='wulei'||a.owner!=='han');
 s.protectorate.oasis.shanshan.han=30;
 s.wars.push(['han','qiuci']);
 report(s,'han','qiuci','qiuci',8000);
 s.tradeMarkets.regions.dunhuang.goods.provisions.stock=stock;
 return s;
}
const guard=s=>s.armies.find(a=>a.owner==='han'&&a.region==='dunhuang');

test('a threatened detached protectorate needs a military permit and enough real provisions to cross two desert roads',()=>{
 const empty=relief(1);plan(empty,'han');
 assert.ok(!guard(empty).move);assert.equal(letters(empty).length,0);
 let s=relief(4);const id=guard(s).id,find=()=>s.armies.find(a=>a.id===id);
 plan(s,'han');
 assert.equal(letters(s)[0].status,'accepted');assert.equal(letters(s)[0].to,'shanshan');
 assert.equal(find().fieldRations,24000);assert.equal(s.tradeMarkets.regions.dunhuang.goods.provisions.stock,0);
 assert.equal(find().move.to,'shanshan');
 for(let i=0;i<5;i++){s=reload(s);tick(s)}
 assert.equal(find().region,'wulei');assert.ok(!find().reliefDestination);
 assert.ok(find().fieldRations<24000);
 assert.equal(s.regions.find(r=>r.id==='shanshan').owner,'shanshan');
});

test('relief waits for the human host and a revoked pass stops the column before arrival',()=>{
 let s=relief(4,'shanshan');plan(s,'han');
 const id=guard(s).id;assert.ok(!guard(s).move);
 assert.ok(answerProposal(s,letters(s)[0].id,true).ok);plan(s,'han');
 assert.equal(guard(s).move.to,'shanshan');
 assert.ok(revokePassage(s,'han','shanshan').ok);
 s=reload(s);for(let i=0;i<3;i++)tick(s);
 assert.equal(s.armies.find(a=>a.id===id).region,'dunhuang');
 assert.equal(access(s,'han','shanshan'),false);
});

test('revoking a letter recalls an AI guest without commandeering the human host',()=>{
 const s=newHanGame('sogd_samarkand',{seed:49}),a=army(s,'kangju');
 const p=propose(s,'kangju',s.player,'military_access');
 assert.ok(answerProposal(s,p.proposal.id,true).ok);
 assert.ok(moveArmy(s,a.id,s.player,{owner:a.owner}).ok);
 tick(s);assert.equal(a.region,s.player);
 assert.ok(revokePassage(s,a.owner,s.player).ok);
 assert.ok(a.withdrawing);tick(s);
 assert.equal(a.move.to,'kangju');
 assert.ok(!army(s,s.player).move);
});
