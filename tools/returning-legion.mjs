import {newGrandGame,upgradeSave,region,army} from '../engine.js';
import {fleet} from '../naval.js';
export function returningLegion(age=0,player='parthia'){
 const s=newGrandGame(player);s.seed=402;s.month=6;s.naval.pirates=[];
 const f=fleet(s,'caesar-adriatic'),a=army(s,'viii');
 Object.assign(f,{port:null,zone:'sicilian',order:{kind:'return',target:'t044',targetPort:'t044',path:['tyrrhenian','ligurian'],armyId:a.id}});
 a.region='t044';a.move={sea:true,returning:true,to:'t044',final:'t044',remaining:0,path:[],transportFleetId:f.id};
 region(s,'t044').owner='senate';
 if(age!==null)s.naval.intel.caesar={enemy:{owner:'senate',zone:'ionian',year:s.year,month:s.month-age,source:'recon',range:[12,18],confidence:'high'}};
 return upgradeSave(structuredClone(s));
}
