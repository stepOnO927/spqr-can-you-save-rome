import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {once} from 'node:events';
import {createGameServer} from './server.mjs';

test('Preview serves only the three installed atlas assets, or retains the standalone loader',async()=>{
 const server=createGameServer();
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 try{
  const base='http://127.0.0.1:'+server.address().port;
  const html=await (await fetch(base+'/map-lab/')).text();
  if(!process.env.SPQR_STATIC_ROOT&&existsSync(new URL('./node_modules/maplibre-gl/dist/maplibre-gl.mjs',import.meta.url))){
   assert.ok(!html.includes('unpkg.com/maplibre-gl'));
   const ready=html.indexOf('window.maplibregl=maplibregl');
   const lab=html.indexOf('await import("./lab.js');
   assert.ok(ready>=0&&lab>ready,'publish the local renderer before starting Map Lab');
   for(const file of ['maplibre-gl.js','maplibre-gl-worker.js','maplibre-gl.css']){
    const response=await fetch(base+'/vendor/'+file);
    assert.equal(response.status,200);
    assert.match(response.headers.get('content-type'),file.endsWith('.js')?/javascript/:/css/);
    assert.ok((await response.text()).length>1000);
   }
  }else if(!process.env.SPQR_STATIC_ROOT)assert.match(html,/unpkg\.com\/maplibre-gl/);
  for(const file of ['/node_modules/maplibre-gl/package.json','/vendor/maplibre-gl.mjs']){
   assert.equal((await fetch(base+file)).status,404);
  }
 }finally{server.close()}
});
