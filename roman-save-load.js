import {snapshotFictionalCatalog,restoreFictionalCatalog} from './characters.js?v=world-main-merge-1';
import {startupDiagnostics} from './inspector-diagnostics.js';

// Upgrade and validate a detached candidate, never the active campaign.
// The character registry is shared across campaigns; failed loads must restore it.
export function prepareRomanSave(candidate,upgrade){
 const priorCatalog=snapshotFictionalCatalog();
 try{
  const loaded=upgrade(candidate);
  if(!loaded||!Number.isInteger(loaded.year)||!Number.isInteger(loaded.month)||loaded.month<1||loaded.month>12)throw Error('Invalid campaign date');
  if(startupDiagnostics(loaded).fatal.length)throw Error('Invalid campaign state');
  const regions=new Set(loaded.regions.map(r=>r.id)),faction=loaded.factions[loaded.player];
  if(!faction||['treasury','food','manpower','stability','legitimacy'].some(key=>!Number.isFinite(faction[key])))throw Error('Incomplete player resources');
  if(loaded.armies.some(unit=>!regions.has(unit.region)||unit.move&&!regions.has(unit.move.to)))throw Error('Invalid army location');
  return loaded;
 }catch(error){restoreFictionalCatalog(priorCatalog);throw error}
}
