// One continuous map: the Mediterranean and the East, and Parthia between them.
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {drawMap,romanProject,MAP_H,worldWidthFor} from '../map.js?v=world-main-merge-1';
import {attachHanWorld,hanWorld,easternPressure,romanView,PARTHIA_NEWS_MONTHS} from '../han/world.js?v=world-main-merge-1';
import {eastLayerFor,EAST_MIN_LON,EAST_MAX_LON} from '../han/east-ui.js?v=world-main-merge-1';
import {REGIONS} from '../han/data.js?v=world-main-merge-1';

const view=[0,0,1200,650];
const draw=(s,extra={})=>{const W=worldWidthFor(EAST_MAX_LON);return drawMap(s,{selectedRegion:null,selectedArmy:null,mode:'political',lang:'en',view,eastLayer:hanWorld(s)?eastLayerFor(s,{project:romanProject,W,H:MAP_H}):'',worldW:hanWorld(s)?W:1200,...extra})};

test('the Roman map continues east to China when the expansion is enabled',()=>{
 const plain=newGame('caesar'),svg0=draw(plain);
 assert.ok(!svg0.includes('data-east-region'),'no eastern layer without the expansion');
 assert.match(svg0,/class="map-sea" width="1200"/);
 const s=newGame('caesar');attachHanWorld(s,{seed:5});const svg=draw(s);
 const shown=REGIONS.filter(r=>r.lon>=EAST_MIN_LON).map(r=>r.id);
 for(const id of ['changan','dunhuang','qiuci','kangju'])assert.ok(svg.includes(`data-east-region="${id}"`),id);
 for(const id of REGIONS.filter(r=>r.lon<EAST_MIN_LON).map(r=>r.id))assert.ok(!svg.includes(`class="territory  " data-east-region="${id}"`)&&!svg.includes(`class="territory " data-east-region="${id}"`),`${id} is left to the Roman theatres`);
 assert.ok(shown.length>40);
 assert.match(svg,new RegExp(`class="map-sea" width="${worldWidthFor(EAST_MAX_LON)}"`),'the sea extends under the East');
 const [x]=romanProject([108.9,34.3]);assert.ok(x>2300&&x<worldWidthFor(EAST_MAX_LON),'Chang’an sits east of the Mediterranean in the same projection');
});

test('the eastern layer shows only what Rome has heard',()=>{
 const s=newGame('caesar');const w=attachHanWorld(s,{seed:5});
 w.state.regions.find(r=>r.id==='dunhuang').owner='qiang';
 assert.equal(romanView(s).snapshot.owners.dunhuang,'han','the old report still says Han');
 assert.ok(!draw(s).includes('class="army'),'no live eastern armies on the Roman map');
});

const pressureGame=()=>{const s=newGame('caesar');const w=attachHanWorld(s,{seed:9}),h=w.state;
 const enemy=h.regions.find(r=>r.owner&&r.owner!=='parthia'&&h.factions[r.owner]&&['aria','margiana','sakastan'].some(id=>id===r.id))?.owner||'yuezhi';
 h.wars.push(['parthia',enemy]);
 h.armies.push({id:'raid',owner:enemy,region:'aria',men:30000,morale:70,training:50,supply:100,template:{id:'raiders',name:['Raiders','掠骑'],mix:{steppe_qi:100}},commander:null,move:null});
 return {s,w,h,enemy}};

test('war on Parthia’s eastern frontier drains the Parthian court Rome fights',()=>{
 const {s,h}=pressureGame();assert.ok(easternPressure(h).pressure>=15,JSON.stringify(easternPressure(h)));
 const control=newGame('caesar');attachHanWorld(control,{seed:9});
 const before=s.factions.parthia.manpower;tick(s);tick(control);
 assert.ok(s.factions.parthia.manpower<control.factions.parthia.manpower,'eastern war costs western manpower');
 // Rome hears of it a few months later, not at once
 assert.equal(romanView(s).parthiaFront,null);
 for(let i=0;i<PARTHIA_NEWS_MONTHS;i++)tick(s);
 assert.ok(romanView(s).parthiaFront,'the report arrives through Syria');
 assert.ok(s.log.some(e=>/Parthian frontier/.test(e.en||'')));
});

test('a Roman war against Parthia weakens Parthia’s eastern defence, and saves keep the state',()=>{
 const s=newGame('caesar');const w=attachHanWorld(s,{seed:9});const control=newGame('caesar');attachHanWorld(control,{seed:9});
 s.wars.push(['caesar','parthia']);tick(s);tick(control);
 assert.ok(w.state.factions.parthia.manpower<hanWorld(control).state.factions.parthia.manpower);
 assert.equal(w.parthiaFront.romanWar,true);
 const l=upgradeSave(JSON.parse(JSON.stringify(s)));assert.deepEqual(hanWorld(l).parthiaFront,w.parthiaFront);
});
