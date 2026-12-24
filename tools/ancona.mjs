import {newGrandGame,tick,upgradeSave,diplomacy} from '../engine.js';

// Only normal campaign orders. No extra ships, cash or territory.
export function ancona(){
 let s=newGrandGame('parthia');s.seed=12345;
 for(let i=1;i<=8;i++){
  tick(s);
  if(i===6)s=upgradeSave(JSON.parse(JSON.stringify(s)));
 }
 if(!diplomacy(s,'parthia','caesar','improve'))throw Error('Unable to open negotiations');
 return s;
}
