import assert from 'node:assert/strict';
import {adriaticConvoy,intercept} from './adriatic-convoy.mjs';
import {fleet,orderFleet,advanceNaval} from '../naval.js';
const {s,convoy,escort,armyId}=adriaticConvoy();
intercept(s);
for(const screen of [false,true]){
 const totals={screen,contacts:0,convoyDamage:0,escortDamage:0,won:0,returning:0,armyLoss:0};
 for(let i=0;i<48;i++){
  const t=structuredClone(s);
  t.seed=(14+i*104729)>>>0;
  if(screen)assert.ok(orderFleet(t,'senate',escort,'screen',convoy).ok);
  const before=t.armies.find(a=>a.id===armyId).men;
  advanceNaval(t);
  const reports=t.naval.reports.filter(r=>r.kind==='battle'&&r.participants.includes(convoy));
  assert.equal(reports.length,1);
  const [battle]=reports;
  assert.equal(battle.participants.includes(escort),screen);
  totals.contacts++;
  totals.convoyDamage+=battle.damage[convoy];
  totals.escortDamage+=battle.damage[escort]||0;
  totals.won+=Number(battle.winner==='senate');
  totals.returning+=Number(fleet(t,convoy)?.order?.kind==='return');
  totals.armyLoss+=before-(t.armies.find(a=>a.id===armyId)?.men||0);
 }
 console.log(totals);
}
