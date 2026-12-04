import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame,army} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const save=newGrandGame('senate');
const initialMen=army(save,'italy').men;
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
const mapMock=`window.maplibregl={Map:class{constructor(){this.sources={};this.layers=new Set(['control','relief']);this.canvas=document.createElement('canvas')}on(name,layer,callback){if(name==='load')setTimeout(typeof layer==='function'?layer:callback,0);return this}addSource(id,data){this.sources[id]={...data,setData(x){this.data=x}}}getSource(id){return this.sources[id]}addLayer(layer){this.layers.add(layer.id)}addImage(){}getLayer(id){return this.layers.has(id)}setPaintProperty(){}setLayoutProperty(){}getCanvas(){return this.canvas}getContainer(){return document.querySelector('#map')}getZoom(){return 5.45}flyTo(){}zoomIn(){}zoomOut(){}queryRenderedFeatures(){return []}},Marker:class{constructor({element}){this.element=element}setLngLat(){return this}addTo(){document.querySelector('#map').append(this.element);return this}remove(){this.element.remove()}}}`;
await page.route('http://spqr.test/**',async route=>{
 const pathname=new URL(route.request().url()).pathname;
 const file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
 if(!file.startsWith(root+sep))return route.abort();
 const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'}[extname(file)]||'application/octet-stream';
 try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
});
await page.route('http://spqr.test/map-lab/vendor/maplibre-gl.js?v=5.9.0',route=>route.fulfill({status:200,contentType:'text/javascript',body:mapMock}));
await page.addInitScript(state=>{
 localStorage.setItem('spqr-lang','zh');
 sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
},save);
try{
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('[data-army="italy"]').evaluate(element=>element.click());
 await page.locator('#lab-orders select').selectOption('cisalpine');
 await page.locator('#lab-orders button').click();
 await page.locator('#screen-reinforce').click();
 assert.match(await page.locator('#lab-orders').innerText(),/增援集结中；预计1个月后到达/);
 assert.match(await page.locator('#command-detail .detail-grid').innerText(),/增援集结中 \(1个月\)/);
 assert.doesNotMatch(await page.locator('#lab-orders').innerText(),/侦察/);
 await page.locator('#language').click();
 assert.match(await page.locator('#lab-orders').innerText(),/Reinforcements assembling; expected in 1 month/);
 assert.match(await page.locator('#command-detail .detail-grid').innerText(),/Reinforcements assembling \(1 month\)/);
 const paidTreasury=await page.locator('#hud-resources [data-help="treasury"] b').innerText();
 await page.locator('#save').click();await page.locator('#load').click();
 await page.locator('[data-army="italy"]').evaluate(element=>element.click());
 assert.match(await page.locator('#lab-orders').innerText(),/Reinforcements assembling; expected in 1 month/);
 assert.equal(await page.locator('#hud-resources [data-help="treasury"] b').innerText(),paidTreasury,'loading a pending order must not charge it twice');
 await page.locator('#advance').click();
 assert.match(await page.locator('#selection-detail').innerText(),new RegExp(`${(initialMen+3000).toLocaleString('en-US')} soldiers`));
 const upload=async()=>{
  await page.locator('#upload-save-file').setInputFiles({name:'fresh-senate.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(save))});
  await page.locator('[data-army="italy"]').evaluate(element=>element.click());
 };
 await upload();
 await page.locator('#send-scouts').click();
 assert.match(await page.locator('#lab-orders').innerText(),/Scouts in the field; report expected in 1 month/);
 assert.equal(await page.locator('#send-scouts').isDisabled(),true,'a pending scout mission must disable repeat orders');
 await page.locator('#language').click();
 assert.match(await page.locator('#lab-orders').innerText(),/斥候侦察中；预计1个月后回报/);
 await upload();
 await page.locator('#probe-positions').click();
 assert.match(await page.locator('#lab-orders').innerText(),/接敌试探后休整中；1个月后可再行动/);
 assert.match(await page.locator('.recon-actions').innerText(),/观察 公元前49年1月/,'the completed probe report must remain readable during recovery');
 await page.locator('#language').click();
 assert.match(await page.locator('#lab-orders').innerText(),/Recovering after probe; orders resume in 1 month/);
 assert.deepEqual(errors,[]);
 console.log('Reinforcement, scout and probe status passed in Chinese and English.');
}finally{await browser.close()}
