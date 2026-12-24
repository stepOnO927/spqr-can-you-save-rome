import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage();
 async function serve(route){

   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 }
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',serve);

 // Serve only a blank shell. The canvas, data and masks load from the selected build.
 await page.route(base+'/map-lab/',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Atlas margin</title>'}));
 await page.goto(base+'/map-lab/');
 const result=await page.evaluate(async state=>{
  const {addPoliticalWash,updatePoliticalWash}=await import('./political-wash.js');
  const layers=new Map(),sources=new Map();
  const map={
   addSource(id,source){sources.set(id,{...source,setData(data){this.data=data},updateImage(image){this.url=image.url}})},
   getSource:id=>sources.get(id),
   addLayer(layer){layers.set(layer.id,layer)},
   getLayer:id=>layers.get(id),setLayoutProperty(){},setPaintProperty(){}
  };
  await addPoliticalWash(map,state);
  async function read(){
   const img=new Image();
   img.src=sources.get('grand-political-land-wash').url;
   await img.decode();
   const canvas=document.createElement('canvas');
   canvas.width=img.width;canvas.height=img.height;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   ctx.drawImage(img,0,0);
   const m=y=>Math.log(Math.tan(Math.PI/4+y*Math.PI/360));
   const pixel=(x,y)=>Array.from(ctx.getImageData(Math.round((x+20)*img.width/90),Math.round((m(58)-m(y))/(m(58)-m(18))*img.height),1,1).data);
   return {edge:Array.from({length:26},(_,i)=>pixel(9,45.8-i*.03)[3]),sea:pixel(14,40),island:pixel(9,40),lake:pixel(10.67,45.58),rome:pixel(12.5,41.9)};
  }
  const before=await read();
  state.regions.find(r=>r.id==='roma').owner='caesar';
  updatePoliticalWash(map,state,'military');
  return {before,after:await read()};
 },newGrandGame('senate'));
 const {before,after}=result;
 for(const {edge,sea,island,lake,rome} of [before,after]){
  assert.equal(edge[0],0);
  assert.ok(edge.at(-1)>=95);
  assert.ok(edge.slice(1).every((v,i)=>v>=edge[i]&&v-edge[i]<=20),'abrupt inland step north of the Po');
  assert.equal(sea[3],0);
  assert.ok(island[3]>=95,'Sardinia should retain its tint');
  assert.ok(lake[3]<15,'no strong tint on Lake Garda');
  assert.ok(rome[3]>=85);
 }
 assert.deepEqual(before.edge,after.edge);
 assert.deepEqual(before.island,after.island);
 assert.ok(before.rome[0]<before.rome[2]&&after.rome[0]>after.rome[2]);
 console.log('Atlas margin and owner update passed',before.edge);
 const atlas=await browser.newPage({viewport:{width:1024,height:720}});
 if(base==='http://spqr.test')await atlas.route('http://spqr.test/**',serve);
 await atlas.goto(base+'/map-lab/',{waitUntil:'domcontentloaded',timeout:90000});
 await atlas.locator('#start-free').click();
   for(const lang of ['en','zh']){
    if(lang==='zh')await atlas.locator('#language').click();
    for(const width of [601,640,720,768,800,900,960,1024,1120,1240,1241,1280,1366,1440]){
     await atlas.setViewportSize({width,height:720});
     const data=await atlas.evaluate(()=>{
      const bar=document.querySelector('.mast'),h=bar.getBoundingClientRect().height;
      return [...bar.querySelectorAll('button,select,a')].filter(e=>e.offsetWidth).filter(el=>{const r=el.getBoundingClientRect();return r.right>innerWidth+.5||r.left<0||r.top<0||r.bottom>h+.1}).map(el=>el.id)
     });
     assert.deepEqual(data,[],lang+' command strip at '+width);
    }
   }
 console.log('English and Chinese command strips passed across 14 widths');
}finally{await browser.close()}