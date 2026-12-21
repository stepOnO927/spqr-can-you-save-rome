// Confirm that the public preview serves a working interactive atlas, not just static files.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url=process.env.SPQR_PREVIEW_URL||'https://spqr-independent-preview.vercel.app/map-lab/';
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[],mapWarnings=[],missing=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('console',message=>{if(/Map data error/.test(message.text()))mapWarnings.push(message.text())});
 page.on('response',response=>{if(response.status()>=400&&response.url().startsWith(new URL(url).origin))missing.push(`${response.status()} ${response.url()}`)});
 const started=Date.now(),response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
 assert.equal(response.status(),200);
 await page.locator('#start-free').click();
 await page.evaluate(async()=>{window.__spqrMap=(await import(document.querySelector('script[type="module"]').src)).map});
 await page.waitForFunction(()=>{
  const map=window.__spqrMap;
  return !!map?.getLayer('grand-political-land-wash')&&!!map.getSource('grand-political-land-wash')&&map.areTilesLoaded();
 },null,{timeout:60000});
 const result=await page.evaluate(async()=>{
  const map=window.__spqrMap,source=map.getSource('grand-political-land-wash');
  const fronts=(await map.getSource('control-fronts').getData()).features;
  return {fronts:fronts.length,coast:!!map.getLayer('shore-ink'),layer:!!map.getLayer('grand-political-land-wash'),sourceBytes:source.serialize().url.length,mode:document.querySelector('#map-mode').value};
 });
 assert.equal(result.layer,true);
 assert.ok(result.fronts>0&&result.fronts%2===0);
 assert.equal(result.coast,true);
 for(const mode of ['terrain','military','political']){
  await page.locator('#map-mode').selectOption(mode);
  const visible=await page.evaluate(()=>window.__spqrMap.getLayoutProperty('control-fronts','visibility')!=='none');
  assert.ok(visible,'control lines must survive '+mode);
 }
 assert.ok(result.sourceBytes>1000);
 assert.deepEqual(errors,[]);assert.deepEqual(mapWarnings,[]);assert.deepEqual(missing,[]);
 const resources=await page.evaluate(()=>{
  const entries=performance.getEntriesByType('resource').map(item=>({path:new URL(item.name).pathname,doneMs:Math.round(item.responseEnd),durationMs:Math.round(item.duration),bytes:item.decodedBodySize}));
  const groups={};
  for(const item of entries){const key=item.path.match(/^\/map-lab\/([^/]+)\//)?.[1]||'other';const group=groups[key]??={count:0,bytes:0,lastMs:0};group.count++;group.bytes+=item.bytes;group.lastMs=Math.max(group.lastMs,item.doneMs)}
  return {groups,latest:entries.sort((a,b)=>b.doneMs-a.doneMs).slice(0,12)};
 });
 console.log(JSON.stringify({url,readyMs:Date.now()-started,...result,errors,mapWarnings,missing,resources}));
}finally{await browser.close()}
