import {newGrandGame,region,army} from '../engine.js';
import {fleet,portZone} from '../naval.js';

// Controlled eastern front with the relief convoy initially in Sicily.
export function easternRelay(){
 let s=newGrandGame('parthia');s.wars=[['senate','egypt']];
 for(const id of ['t087','t090'])region(s,id).owner='egypt';
 s.armies=s.armies.filter(unit=>unit.owner!=='senate'||unit.id==='italy');
 s.factions.senate.treasury=500;s.factions.senate.food=400;
 const f=fleet(s,'senate-adriatic');f.port='sicilia';f.zone=portZone(f.port);
 army(s,'italy').region='italiaS';
 return s;
}
