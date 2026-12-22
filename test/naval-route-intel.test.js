import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,tick} from '../engine.js';
import {reportedSeaRisk,orderFleet} from '../naval.js';
import {seaRiskText,renderNavalPanel} from '../map-lab/naval-ui.js';

function scenario(){
 const s=newGrandGame('senate');s.month=6;
 const r={owner:'caesar',zone:'adriatic',year:s.year,month:6,source:'recon',range:[7,9],warshipRange:[4,6],confidence:'high'};
 s.naval.intel.senate={
  first:r,second:{...r,source:'harbor',range:[1,6],warshipRange:[0,3],confidence:'low'},
  old:{...r,month:3},expired:{...r,month:1},future:{...r,month:7},
  distant:{...r,zone:'aegean',range:[31,36]},neutral:{...r,owner:'egypt',range:[61,66]}
 };
 return upgradeSave(JSON.parse(JSON.stringify(s)));
}
function panel(s,lang){
 const content={innerHTML:'',insertAdjacentHTML(_p,text){this.innerHTML+=text}};
 const root={innerHTML:'',querySelector:()=>content,querySelectorAll:()=>[]};
 renderNavalPanel({state:s,lang,root,section:'intelligence',onAction(){},onZone(){},onPort(){}});
 return content.innerHTML;
}
const warning=(s,zh=false)=>seaRiskText(s,'senate','adriatic','ionian',zh,true);
test('a route groups simultaneous contacts, separates earlier months and ignores concealed ships',()=>{
 const s=scenario(),risk=reportedSeaRisk(s,'senate');
 assert.equal(risk.at('adriatic'),9);
 assert.equal(risk.groups.length,3);
 const text=warning(s);
 assert.match(text,/2 fleets combined.*8–15 estimated ships.*estimated warships 4–9.*low confidence/);
 assert.match(text,/3 months ago, pursuit expired.*7–9 estimated ships/);
 assert.doesNotMatch(text,/31–36|61–66|15–24/);
 assert.match(warning(s,true),/2支舰队合计.*估计8–15艘.*估计战船 4–9[\s\S]*3个月前，已过追击时限/);
 const unseen=s.naval.fleets.find(f=>f.owner==='caesar');
 unseen.zone='aegean';unseen.ships={trireme:500};
 assert.equal(warning(s),text);
 assert.match(seaRiskText(s,'senate','adriatic','adriatic',false,true,['aegean']),/31–36/);
 assert.equal(orderFleet(s,'senate','senate-adriatic','pursue','old').reason,'intelligence');
});
test('incomplete or malformed reports preserve contact without exposing an exact count',()=>{
 const s=scenario(),r=s.naval.intel.senate.first;
 delete r.range;
 r.warshipRange=[4,4];
 assert.match(panel(s,'en'),/Estimated ships unknown/);
 assert.match(panel(s,'zh'),/估计船数 未知/);
 assert.doesNotMatch(panel(s,'en'),/4–4/);
 assert.match(warning(s),/ship count unknown.*warship count unknown/);
 r.range=[11,17];delete r.warshipRange;
 assert.equal(reportedSeaRisk(s,'senate').at('adriatic'),20);
 assert.match(warning(s),/12–23 estimated ships.*warship count unknown/);
});
test('the pursuit clock crosses the era boundary without a year zero',()=>{
 const s=scenario();s.year=1;s.month=2;
 s.naval.intel.senate={a:{...s.naval.intel.senate.first,year:-1,month:12}};
 assert.match(warning(s),/2 months ago/);
 assert.match(warning(s),/expires before next movement/);
 const fleet=s.naval.fleets.find(f=>f.id==='senate-adriatic'),before=structuredClone(fleet);
 assert.equal(orderFleet(s,'senate',fleet.id,'pursue','a').reason,'intelligence');
 assert.deepEqual(fleet,before);
 s.month=3;assert.match(warning(s),/3 months ago, pursuit expired/);
 s.month=5;assert.match(warning(s),/No recent hostile sighting/);
});

test('a distant pursuit sails once, reloads and stops offshore unless a new report arrives',()=>{
 const s=scenario();s.seed=14;
 const id='senate-adriatic',fleet=state=>state.naval.fleets.find(f=>f.id===id);
 s.naval.intel.senate={distant:{...s.naval.intel.senate.first,zone:'western',month:5}};
 const order=orderFleet(s,'senate',id,'pursue','distant');
 assert.equal(order.months,4);
 tick(s);
 assert.equal(fleet(s).zone,'ionian');
 assert.equal(fleet(s).order.reportId,'distant');
 const old=upgradeSave(JSON.parse(JSON.stringify(s))),fresh=structuredClone(old);
 Object.assign(fresh.naval.intel.senate.distant,{zone:'aegean',month:fresh.month});
 tick(old);tick(fresh);
 assert.equal(fleet(old).zone,'ionian');
 assert.equal(fleet(old).order,null);
 assert.equal(fleet(fresh).zone,'aegean');
});
