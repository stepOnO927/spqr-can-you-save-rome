import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createGameServer,publicPathname} from '../server.mjs';

test('preview routes expose game pages and optimized assets',()=>{
 for(const [request,expected] of [
  ['/','/index.html'],['/han/','/han/index.html'],['/map-lab/','/map-lab/index.html'],
  ['/inspector.html','/inspector.html'],['/engine.js?v=world-main-merge-1','/engine.js'],
  ['/han/play.js','/han/play.js'],['/map-lab/lab.css','/map-lab/lab.css'],
  ['/assets/portraits/arsinoe-128.jpg','/assets/portraits/arsinoe-128.jpg'],
  ['/assets/fonts/noto-sans-sc-chinese-simplified-400-normal.woff2','/assets/fonts/noto-sans-sc-chinese-simplified-400-normal.woff2'],
  ['/map-lab/SOURCES.md','/map-lab/SOURCES.md'],
  ['/bundles/app.js','/bundles/app.js'],['/bundles/map-lab/lab.js','/bundles/map-lab/lab.js'],
  ['/bundles/han/play.js','/bundles/han/play.js'],
  ['/bundles/chunks/chunk-AB12CD34.js','/bundles/chunks/chunk-AB12CD34.js'],
  ['/vendor/html2canvas.min.js','/vendor/html2canvas.min.js']
 ])assert.equal(publicPathname(request),expected,request);
});

test('preview routes deny private files and malformed paths',()=>{
 for(const request of [
  '/.git/config','/.env','/package.json','/server.mjs','/tools/browser-smoke.mjs',
  '/test/server.test.js','/scripts/build-pages.mjs','/node_modules/maplibre-gl/package.json',
  '/assets/portraits/arsinoe-master.png','/assets/portraits/arsinoe.jpg',
  '/bundles/private.js','/bundles/chunks/../../package.json','/vendor/internal.js',
  '/%2e%2e/.git/config','/assets%5cportraits%5carsinoe-128.jpg','/han//play.js'
 ])assert.equal(publicPathname(request),null,request);
 assert.throws(()=>publicPathname('/%E0%A4%A'),URIError);
});

test('preview server serves campaign pages but cannot read repository files',async t=>{
 const server=createGameServer();
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const base=`http://127.0.0.1:${server.address().port}`;
  let page;
  try{page=await fetch(`${base}/han/`)}catch(error){
   if(error?.cause?.code==='EACCES'){t.skip('loopback connections unavailable in this environment');return}
   throw error;
  }
  assert.equal(page.status,200);
  assert.match(await page.text(),/window\.__SPQR_TEST_MODE/);
  const portrait=await fetch(`${base}/assets/portraits/arsinoe-128.jpg`);
  assert.equal(portrait.status,200);
  assert.equal(portrait.headers.get('content-type'),'image/jpeg');
  for(const pathname of ['/.git/config','/.env','/server.mjs','/package.json','/test/server.test.js','/tools/browser-smoke.mjs','/assets/portraits/arsinoe-master.png']){
   const response=await fetch(`${base}${pathname}`);
   assert.equal(response.status,404,pathname);
  }
  assert.equal((await fetch(`${base}/%`)).status,400);
  assert.equal((await fetch(`${base}/%E0%A4%A`)).status,400);
  const home=await fetch(`${base}/`);
  assert.equal(home.status,200);
  const homeHtml=await home.text();
  assert.match(homeHtml,/SPQR/);
  assert.doesNotMatch(homeHtml,/cloudflareinsights\.com|data-spqr-analytics-beacon/,'local previews must not create the public analytics script');
  for(const pathname of ['/?embedded=1','/map-lab/']){
   const response=await fetch(`${base}${pathname}`),html=await response.text();
   assert.equal(response.status,200);
   assert.match(html,/window\.__SPQR_TEST_MODE/);
   assert.doesNotMatch(html,/cloudflareinsights\.com|data-spqr-analytics-beacon/,'embedded and terrain previews must also suppress the beacon');
   if(pathname==='/map-lab/'){
    if(existsSync(new URL('../node_modules/maplibre-gl/dist/maplibre-gl.mjs',import.meta.url))){
     assert.doesNotMatch(html,/unpkg\.com\/maplibre-gl/,'installed MapLibre must be used for Map Lab preview');
     assert.match(html,/maplibregl\.setWorkerUrl/);
     assert.match(html,/id="spqr-preview-loading"/,'Map Lab controls remain covered until its module is ready');
     for(const [asset,type] of [['maplibre-gl.js','text/javascript'],['maplibre-gl-worker.js','text/javascript'],['maplibre-gl.css','text/css']]){
      const vendor=await fetch(`${base}/vendor/${asset}`);
      assert.equal(vendor.status,200,asset);
      assert.match(vendor.headers.get('content-type'),new RegExp(type));
      assert.ok((await vendor.arrayBuffer()).byteLength>100,asset);
     }
    }else{
     assert.match(html,/unpkg\.com\/maplibre-gl/,'source preview keeps its original fallback before dependencies are installed');
    }
   }
  }
 }finally{await new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()))}
});
