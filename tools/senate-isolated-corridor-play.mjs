// Replay a player-commanded attempt to reopen the Bibracte/Lugdunum corridor.
// Generate the source save with senate-adaptive-play.mjs and SPQR_SENATE_EXPORT.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {upgradeSave,tick,region,army,armySupply,strategicRetreat,moveArmy,previewMarch,trainArmy} from '../engine.js';
import {sendScouts,latestRecon} from '../reconnaissance.js';

assert.ok(process.argv[2],'pass an exported Senate campaign save');
let s=upgradeSave(JSON.parse(readFileSync(process.argv[2],'utf8')));
const unit=()=>army(s,'spain'),at=id=>region(s,id),timeline=[];
const record=(action)=>timeline.push({action,date:`${s.year}/${s.month}`,army:unit()?.region,men:unit()?.men,morale:unit()?.morale,supply:unit()?armySupply(s,unit()):null,frontSupply:armySupply(s,{owner:'senate',region:'t037',men:6000}),bibracte:at('t033').owner,lugdunum:at('t032').owner,bibracteReport:latestRecon(s,'senate','t033')?.observationMonth??null,lugdunumReport:latestRecon(s,'senate','t032')?.observationMonth??null});
const month=action=>{tick(s);record(action)};
const order=(action,result)=>{assert.equal(result.ok,true,`${action}: ${result.reason}`);record(action)};
const waitForArrival=(destination)=>{for(let n=0;n<6&&unit()?.move;n++)month(`march to ${destination}`);assert.equal(unit()?.region,destination,`did not arrive in ${destination}`)};

assert.equal(s.player,'senate');
assert.equal(unit().region,'t037');
assert.equal(armySupply(s,unit()),.18);
assert.equal(at('t033').owner,'rebels');
assert.equal(at('t032').owner,'rebels');
assert.equal(at('t047').owner,'senate');
record('opening');

order('retreat to Cenabum',strategicRetreat(s,unit().id,'t035'));
month('AI responds');
order('retreat to Avaricum',strategicRetreat(s,unit().id,'t034'));
month('AI responds');

for(const [target,name] of [['t033','Bibracte'],['t032','Lugdunum']]){
 assert.equal(at(target).owner,'rebels',`${name} must still be hostile`);
 order(`scout ${name}`,sendScouts(s,unit().id,target));
 month(`scouts travel to ${name}`);
 const report=latestRecon(s,'senate',target);
 assert.ok(report&&report.observationYear!=null,`${name} scouting must yield a dated report`);
 const quote=previewMarch(s,unit().id,target);
 assert.equal(quote.ok,true,`the player must have a legal ${name} march`);
 order(`advance on ${name}`,moveArmy(s,unit().id,target));
 waitForArrival(target);
 assert.equal(at(target).owner,'senate',`${name} must be taken through normal march and occupation rules`);
 s=upgradeSave(JSON.parse(JSON.stringify(s)));
 record(`reload after ${name}`);
}

assert.ok(armySupply(s,unit())>=.5,'the attacking army should regain a land supply route');
assert.ok(armySupply(s,{owner:'senate',region:'t037',men:6000})>=.5,'the trapped rear force should regain a route too');
assert.equal(unit().experience,5);
order('veteran rest',trainArmy(s,unit().id));
s=upgradeSave(JSON.parse(JSON.stringify(s)));
month('paid rest completes');
assert.ok(unit().morale>15,'a supplied veteran must be able to recover morale after reopening the corridor');
if(process.env.SPQR_SENATE_RECOVERY_EXPORT)writeFileSync(process.env.SPQR_SENATE_RECOVERY_EXPORT,JSON.stringify(s));
console.log(JSON.stringify({result:'corridor-reopened',timeline,final:{date:`${s.year}/${s.month}`,spainMen:unit().men,spainMorale:unit().morale,spainSupply:armySupply(s,unit()),lutetiaSupply:armySupply(s,{owner:'senate',region:'t037',men:6000}),battles:s.battles.filter(b=>b.year>=-29).map(b=>({region:b.region,attackerWins:b.attackerWins}))}},null,2));
