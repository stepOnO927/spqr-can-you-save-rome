import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {newGrandGame} from '../engine.js';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const mapMock=`window.maplibregl={Map:class{constructor(){this.sources={};this.layers=new Set(['control','relief','sea','landcover','province-outline']);this.canvas=document.createElement('canvas')}on(name,layer,callback){if(name==='load')setTimeout(typeof layer==='function'?layer:callback,0);return this}addSource(id,data){this.sources[id]={...data,setData(x){this.data=x}}}getSource(id){return this.sources[id]}addLayer(layer){this.layers.add(layer.id)}addImage(){}getLayer(id){return this.layers.has(id)}setFilter(){}getPaintProperty(){return null}setPaintProperty(){}setLayoutProperty(){}getCanvas(){return this.canvas}getContainer(){return document.querySelector('#map')}getZoom(){return 5.45}flyTo(){}zoomIn(){}zoomOut(){}queryRenderedFeatures(){return []}},Marker:class{constructor({element}){this.element=element}setLngLat(){return this}addTo(){document.querySelector('#map').append(this.element);return this}remove(){this.element.remove()}}}`;
try{
 for(const language of ['en','zh']){
  const state=newGrandGame('caesar');state.wars=[];
  const unit=state.armies.find(a=>a.owner==='caesar');
  const context=await browser.newContext({viewport:{width:1440,height:900}}),errors=[];
  await context.addInitScript(({state,language})=>{localStorage.setItem('spqr-lang',language);sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}))},{state,language});
  await context.route('**/*',async route=>{
   const url=new URL(route.request().url());if(url.protocol==='blob:')return route.continue();if(url.hostname!=='spqr.test')return route.abort();
   if(url.pathname==='/map-lab/vendor/maplibre-gl.js')return route.fulfill({status:200,contentType:'text/javascript',body:mapMock});
   const filename=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname,file=resolve(root,'.'+filename);
   if(!file.startsWith(root+sep))return route.abort();
   const type={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:type,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://spqr.test/map-lab/');
  await page.locator(`[data-army="${unit.id}"]`).first().evaluate(element=>element.click());
  const release=page.locator('#release-levies');
  await release.waitFor();
  assert.match(await release.innerText(),language==='zh'?/退役部分兵员/:/RELEASE LEVIES/);
  await release.click();
  assert.match(await page.locator('#release-feedback').innerText(),language==='zh'?/重新征召/:/remobilization/);
  await page.locator('#release-feedback button').click();
  assert.match(await page.locator('#selection-detail').innerText(),new RegExp((unit.men-3000).toLocaleString('en-US')));
  assert.deepEqual(errors,[]);
  await context.close();
 }
 console.log('Peacetime levy release works in the atlas in English and Chinese.');
}finally{await browser.close()}
