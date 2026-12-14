import {loadHanSave} from './engine.js?v=world-main-merge-1';
import {isLiuClan} from './dynasty.js';
import {startupDiagnostics} from '../inspector-diagnostics.js';

export function prepareHanSave(raw) {
 const candidate=typeof raw==='string'?JSON.parse(raw):structuredClone(raw);
 if(!candidate||typeof candidate.player!=='string'||!candidate.factions||
    !Object.hasOwn(candidate.factions,candidate.player)||!Number.isInteger(candidate.year)||
    !Number.isInteger(candidate.month)||candidate.month<1||candidate.month>12)
  throw Error('Invalid campaign date or player');
 const loaded=loadHanSave(candidate);
 if(startupDiagnostics(loaded,{mode:'han',isLiuClan}).fatal.length)
  throw Error('Invalid campaign state');
 const faction=loaded.factions[loaded.player];
 if(['treasury','grain','manpower','stability'].some(key=>!Number.isFinite(faction[key])))
  throw Error('Incomplete player resources');
 const regions=new Set(loaded.regions.map(region=>region.id));
 if(loaded.armies.some(unit=>!regions.has(unit.region)||unit.move&&!regions.has(unit.move.to)))
  throw Error('Invalid army location');
 return loaded;
}
