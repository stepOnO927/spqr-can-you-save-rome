import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,tick,previewMarch,moveArmy,upgradeSave,army} from '../engine.js';
import {developmentPanel} from '../development-ui.js';
import {researchInnovation} from '../development.js';
import {portLiftCapacity} from '../naval.js';

const tech='military-transport-organization';
const details=(s,lang='en')=>developmentPanel(s,lang,'material').match(/<details class="dev-lift".*?<\/details>/)[0];
test('paid transport research changes the actual Ravenna route after four months and reload',()=>{
 let s=newGrandGame('caesar');
 const opening=s.factions.caesar.treasury;
 assert.match(details(s),/Ravenna.*6,000 → 7,200.*Legio XIII.*Fits with research.*Ancona/);
 assert.match(details(s,'zh'),/拉文纳.*第十三军团.*安科纳/);
 assert.equal(previewMarch(s,'xiii','t013').sea,false);
 assert.ok(researchInnovation(s,'caesar','material',tech).ok);
 assert.equal(s.factions.caesar.treasury,opening-26);
 for(let i=1;i<=4;i++){
  tick(s);
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  assert.equal(portLiftCapacity(s,'caesar','cisalpine'),i===4?7200:6000);
 }
 assert.equal(previewMarch(s,'xiii','t013').sea,true);
 const funds=s.factions.caesar.treasury;
 assert.ok(moveArmy(s,'xiii','t013').ok);
 assert.equal(s.factions.caesar.treasury,funds-8);
 assert.equal(army(s,'xiii').move.transportFleetId,'caesar-adriatic');
 assert.match(details(s),/No military transports docked/);
});
test('split squadrons never pool lift, and unavailable crews and reserve hulls are excluded',()=>{
 const s=newGrandGame('caesar'),f=s.naval.fleets.find(f=>f.id==='caesar-adriatic');
 f.ships.transport=1;
 s.naval.fleets.push({...structuredClone(f),id:'split'});
 assert.match(details(s),/3,000 → 3,600.*Still short by 3,600/);
 f.reserve=true;s.naval.fleets.at(-1).sailors=0;
 assert.match(details(s,'zh'),/0 → 0.*暂无可用舰队/);
});
test('the comparison respects war, fare and busy armies without exposing enemy deployments',()=>{
 const s=newGrandGame('caesar'),a=army(s,'xiii');
 const original=details(s);
 for(const other of s.armies)if(other.owner!=='caesar')other.men=98765;
 assert.equal(details(s),original);
 s.factions.caesar.treasury=7;
 assert.match(details(s),/Insufficient treasury/);
 s.wars=[];
 assert.match(details(s),/No legal direct crossing/);
 a.trainingRemaining=1;
 assert.match(details(s),/No available field army/);
 delete a.trainingRemaining;a.name=['<script>','<script>'];
 assert.doesNotMatch(details(s),/<script>/);
});
