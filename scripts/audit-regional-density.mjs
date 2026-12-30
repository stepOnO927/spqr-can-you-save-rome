// Opening geography only. A theater untouched by random settlements can
// still have a historical government, roads, wilderness and dated towns.
import assert from 'node:assert/strict';
import {newGame} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {
 LOCAL_GENERATION_BANDS, VILLAGE_GENERATION_BANDS, generatedLocalPolities,
 generatedIndependentVillages, generatedCityHinterlands, generatedNomadicCommunities
} from '../local-generation.js?v=world-main-merge-1';

const samples=2048,report={
 seeds:[1,samples],
 scope:'Counts are per theater, not land area. Counts exclude fixed historical sites. Mobile camps count at their opening site.',
 scenarios:{}
};
const modes=Object.keys(LOCAL_GENERATION_BANDS);
const figures=['population','militia','treasury','food'];
const agricultural=new Set(['hanGuanzhong','hanHenan','hanShu']);
for(const [scenario,player,options] of [['caesar','caesar',{}],['han','han',{}],['eurasia','caesar',{eurasia:true,seed:13}]]){
 const initial=newGame(player,options);
 const theaters=new Set(initial.regions.map(r=>r.id));
 const historicalCities=initial.regions.flatMap(r=>r.localEntities||[]).filter(e=>e.type==='city_state'&&e.controller===e.id);
 const summary=report.scenarios[scenario]={playableTheaters:theaters.size,levels:{}};
 for(const mode of modes){
  summary.levels[mode]={minimumTheatersWithoutRandomSites:theaters.size,maximumTheatersWithoutRandomSites:0,types:{},
   polityCount:0,retainedComparisons:0,polityRanges:Object.fromEntries(figures.map(key=>[key,{min:Infinity,max:0}])),
   farmingBasinsPerOpening:[0,0,0,0],independentVillageAppearances:Object.fromEntries([...theaters].map(id=>[id,0]))};
 }
 for(let seed=1;seed<=samples;seed++){
  let previous=[];
  for(const mode of modes){
   const row=summary.levels[mode],label=scenario+' '+mode+' '+seed;
   const powers=generatedLocalPolities(seed,mode,theaters,initial.year);
   const independent=generatedIndependentVillages(seed,mode,theaters,initial.year);
   const camps=generatedNomadicCommunities(seed,mode,theaters,initial.year);
   const rural=generatedCityHinterlands(seed,mode,[...historicalCities,...powers],initial.year);
   const [lo,hi]=LOCAL_GENERATION_BANDS[mode].count,[vmin,vmax]=VILLAGE_GENERATION_BANDS[mode];
   assert.ok(powers.length>=lo&&powers.length<=hi&&powers.some(e=>e.type==='city_state'),label);
   assert.ok(independent.length>=vmin&&independent.length<=vmax,label);
   const [minShare,maxShare]=LOCAL_GENERATION_BANDS[mode].militia;
   for(const e of powers){
    row.polityCount++;
    const share=e.militia/e.population;
    assert.ok(share>=minShare&&share<=maxShare,label+' '+e.id+' muster');
    for(const key of figures){
     const range=row.polityRanges[key];
     range.min=Math.min(range.min,e[key]);range.max=Math.max(range.max,e[key]);
    }
   }
   const occupied=new Set();
   for(const e of [...powers,...independent,...camps,...rural]){
    assert.ok(theaters.has(e.theater),label);
    occupied.add(e.theater);
    row.types[e.type]=(row.types[e.type]||0)+1;
    // A strongman's dependent village is always in the same theater.
    if(e.type==='strongman')row.types.village=(row.types.village||0)+1;
   }
   const farms=independent.filter(e=>agricultural.has(e.theater)).length;
   row.farmingBasinsPerOpening[farms]++;
   if(mode==='expert'&&scenario!=='caesar')assert.ok(farms>0,label+' has no Han farming settlement');
   for(const e of independent){
    row.independentVillageAppearances[e.theater]++;
    assert.ok(e.village.storedFood>=2*e.village.foodNeed&&e.village.foodProduction>e.village.foodNeed,label);
   }
   for(const before of previous){
    const after=powers.find(p=>p.id===before.id);
    assert.ok(after&&before.type===after.type,label);
    row.retainedComparisons++;
    for(const key of figures)assert.ok(after[key]>before[key],label+' '+before.id+' '+key);
    for(const key of ['strategy','fort'])assert.ok(after[key]>=before[key],label+' '+key);
   }
   previous=powers;
   const open=theaters.size-occupied.size;
   assert.ok(open>0,label+' populates every theater');
   row.minimumTheatersWithoutRandomSites=Math.min(row.minimumTheatersWithoutRandomSites,open);
   row.maximumTheatersWithoutRandomSites=Math.max(row.maximumTheatersWithoutRandomSites,open);
   if([1,36,48,69].includes(seed)){
    const s=configureStartingDifficulty(newGame(player,options),mode,false,{localSeed:seed});
    const actual=new Set(s.regions.filter(r=>r.localEntities?.some(e=>e.procedural&&!e.proceduralWilderness)).map(r=>r.id));
    assert.deepEqual(occupied,actual,label);
   }
  }
 }
 for(const [mode,row] of Object.entries(summary.levels)){
  for(const type of ['city_state','tribe','microstate','strongman','village'])assert.ok(row.types[type]>0,player+' '+mode+' '+type);
  for(const count of Object.values(row.independentVillageAppearances))assert.ok(count<samples,'fixed village');
 }
}
console.log(JSON.stringify(report,null,2));
