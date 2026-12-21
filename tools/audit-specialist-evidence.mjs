// Manual network check. Never weaken certificate validation for source sites.
import {FIGURE_EVIDENCE,FIGURE_ROLES} from '../great-figures.js';
import assert from 'node:assert/strict';

const markers={
 antony:/left wing to Mark Antony/i,
 labienus:/four legions to Lutetia/i,
 lepidus:/Lepidus.{0,180}praetor/i,
 cato:/Cato.{0,160}obstructive speech/i,
 mamurra:/Mamurra.{0,150}chief engineer in Gaul/i,
 varro:/elevated granary.{0,45}winds/i,
 cicero:/tripudium.{0,180}compulsory augury/i
};
const ids=Object.values(FIGURE_ROLES).flatMap(role=>role.candidates);
assert.deepEqual(Object.keys(markers).sort(),ids.slice().sort());
await Promise.all(ids.map(async id=>{
 const [url,...labels]=FIGURE_EVIDENCE[id];
 assert.ok(labels.length===4&&labels.every(x=>x.trim().length));
 assert.equal(new URL(url).protocol,'https:');
 try{
  const response=await fetch(url,{signal:AbortSignal.timeout(25000)});
  assert.ok(response.ok,'HTTP '+response.status);
  const body=(await response.text()).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
  assert.ok(markers[id].test(body),'Expected passage missing');
  console.log(id,response.status,'passage found');
 }catch(error){
  console.error(id,error.cause?.code||error.message,url);
  process.exitCode=1;
 }
}));
