import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave} from '../engine.js';
import {drawMap,grandSharedEdges} from '../map.js';
import {historicalSiteName,historicalSiteNote} from '../historical-site-chronology.js';

const render=(state,mode)=>drawMap(state,{selectedRegion:null,selectedArmy:null,mode,lang:'en',view:[0,0,1200,650]});
const frontierCount=svg=>(svg.match(/class="grand-frontier outer"/g)||[]).length;

test('grand sea title identifies the basin without growing into a clipped local label',()=>{
 const state=newGrandGame('caesar');
 assert.match(render(state,'terrain'),/class="sea-name">MARE INTERNVM<\/text>/);
 assert.match(render(state,'terrain'),/class="sea-name secondary" text-anchor="middle">PONTVS EVXINVS<\/text>/);
 const close=drawMap(state,{selectedRegion:null,selectedArmy:null,mode:'terrain',lang:'en',view:[350,180,400,217]});
 assert.doesNotMatch(close,/class="sea-name/);
});

test('modern elevation contours sharpen only the basin overview and leave faction borders above them',()=>{
 const state=newGrandGame('senate'),overview=render(state,'political');
 for(const level of [800,1600,2400])assert.match(overview,new RegExp(`class="grand-terrain-contour contour-${level}"[^>]+pointer-events="none"`));
 assert.equal((overview.match(/class="grand-terrain-contour/g)||[]).length,3);
 assert.ok(overview.indexOf('contour-2400')<overview.indexOf('grand-frontier outer'));
 const close=drawMap(state,{selectedRegion:null,selectedArmy:null,mode:'terrain',lang:'en',view:[350,180,400,217]});
 assert.doesNotMatch(close,/grand-terrain-contour/,'local terrain keeps its existing relief without overview line clutter');
});

test('grand map shows only changing faction frontiers in political and terrain modes',()=>{
 const state=newGrandGame('senate');
 const political=render(state,'political'),terrain=render(state,'terrain');
 const owners=Object.fromEntries(state.regions.map(region=>[region.id,region.owner]));
 const opposingEdges=grandSharedEdges.filter(edge=>owners[edge.regions[0]]!==owners[edge.regions[1]]);
 assert.ok(opposingEdges.length>=60,'clipped neighboring cells retain their opening opposing-owner frontiers, including partial shared edges');
 assert.equal(frontierCount(political),opposingEdges.length,'every opposing-owner shared edge is rendered once');
 assert.equal(grandSharedEdges.filter(edge=>edge.regions.join('|')==='armenia|t118').length,2,'partly overlapping Armenia–Parthia edges remain visible');
 assert.equal(new Set(grandSharedEdges.map(edge=>edge.regions.join('|')+edge.path)).size,grandSharedEdges.length,'no identical shared edge is drawn twice');
 assert.equal(frontierCount(terrain),frontierCount(political),'terrain mode keeps the same political frontiers');
 assert.match(terrain,/class="grand-frontier outer"[^>]+stroke="#[0-9a-f]{6}"/i);
 for(const region of state.regions)region.owner='senate';
 assert.equal(frontierCount(render(state,'political')),0,'internal operational cells are not drawn as faction borders');
 assert.equal(frontierCount(render(state,'terrain')),0,'terrain mode does not draw internal faction borders');
 state.regions.find(region=>region.id==='cisalpine').owner='caesar';
 assert.ok(frontierCount(render(state,'terrain'))>0,'a changed territory redraws its new frontier');
});

test('the selected ancient place keeps an inspectable highlighted map marker',()=>{
 const state=newGrandGame('senate');
 for(const id of ['t003','t069','t106','t116']){
  const html=drawMap(state,{selectedRegion:id,selectedArmy:null,mode:'political',lang:'en',view:[0,0,1200,650]});
  assert.match(html,new RegExp(`class="grand-place selected" data-site="${id}" data-map-group="${id}" role="button" tabindex="0"`));
 }
});

test('the 49 BCE map marks the later Lugdunum site until the 43 BCE colony',()=>{
 const state=newGrandGame('senate'),site=state.regions.find(region=>region.id==='t032');
 assert.equal(site.name[0],'Lugdunum','the stable territory identity survives older saves');
 for(const [lang,before,after] of [['en','Later Lugdunum site','Lugdunum'],['zh','后来的卢格杜努姆所在地','卢格杜努姆']]){
  const renderSite=()=>drawMap(state,{selectedRegion:'t032',selectedArmy:null,mode:'terrain',lang,view:[0,0,1200,650]});
  assert.equal(historicalSiteName('t032',state.year,lang,site.name),before);
  assert.match(renderSite(),new RegExp(`aria-label="${lang==='zh'?'选择':'Inspect'} ${before}"`));
  assert.match(historicalSiteNote('t032',state.year,lang),lang==='zh'?/前43年/:/43 BCE/);
  state.year=-43;
  assert.equal(historicalSiteName('t032',state.year,lang,site.name),after);
  assert.match(renderSite(),new RegExp(`aria-label="${lang==='zh'?'选择':'Inspect'} ${after}"`));
  state.year=-49;
 }
 assert.equal(historicalSiteName('roma',-49,'en',['Roma','罗马']),'Roma');
});

test('Tolosa is Transalpine while an older save keeps its territory and command',()=>{
 const state=newGrandGame('senate'),tolosa=state.regions.find(region=>region.id==='t041');
 assert.equal(tolosa.city,'Tolosa');
 assert.equal(tolosa.macro,'narbo');
 assert.equal(state.regions.find(region=>region.id==='narbo').city,'Narbo');
 const old=JSON.parse(JSON.stringify(state));
 const olderTolosa=old.regions.find(region=>region.id==='t041');
 olderTolosa.macro='gaul';olderTolosa.owner='senate';olderTolosa.population=12345;
 const loaded=upgradeSave(old),restored=loaded.regions.find(region=>region.id==='t041');
 assert.equal(restored.macro,'narbo');
 assert.equal(restored.owner,'senate');
 assert.equal(restored.population,12345);
});
