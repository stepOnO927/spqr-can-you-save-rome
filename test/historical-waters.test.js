import test from 'node:test';
import assert from 'node:assert/strict';
import {inAtlasView,adriaticNote} from '../map-lab/historical-waters.js';
import shore from '../po-historic-coast.js';
import ridges from '../map-lab/ravenna-paleolandforms.js';
import lake from '../map-lab/fucino-lake.js';
import drains from '../map-lab/po-plain-roman.js';

test('close terrain keys follow the bundled geometry even when the camera center is elsewhere',()=>{
 assert.equal(inAtlasView({data:shore},[12,44.3,12.5,44.49]),true);
 assert.equal(inAtlasView({data:shore},[12.7,44.7,13,45]),false);
 assert.equal(inAtlasView({data:ridges},[11.5,44,12.7,44.8],'beach-ridge'),true);
 assert.equal(inAtlasView({data:ridges},[12.45,44.2,12.62,44.6]),false);
 assert.equal(inAtlasView({data:drains},[10.4,44.6,11,45]),true);
 assert.equal(inAtlasView({data:lake},[13.2,41.7,13.9,42.3]),true);
});

test('crossing segments, empty corners and a camera inside a polygon hole',()=>{
 const visible=(type,coordinates)=>inAtlasView({data:{features:[{geometry:{type,coordinates}}]}},[0,0,1,1]);
 assert.ok(visible('LineString',[[-1,.5],[2,.5]]));
 assert.ok(!visible('LineString',[[-1,.1],[.1,-1]]));
 const ring=n=>[[-n,-n],[-n,n],[n,n],[n,-n],[-n,-n]];
 assert.ok(visible('MultiPolygon',[[ring(4)]]));
 assert.ok(!visible('Polygon',[ring(4),ring(2)]));
});

test('coastal notes link distinct Strabo passages and do not claim a dated survey',()=>{
 for(const [id,chapter] of [['cisalpine','5.1.7'],['t003','5.1.8']]){
  for(const lang of ['en','zh']){
   const html=adriaticNote(id,lang);
   assert.ok(html.includes('section%3A'+chapter+'/'));
   assert.match(html,lang==='zh'?/公元前49年/:/49 BCE/);
  }
 }
 assert.equal(adriaticNote('roma','en'),'');
});
