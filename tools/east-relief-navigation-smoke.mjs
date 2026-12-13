// Follow the atlas's normal relief control across the eastern terrain/coast.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),out=resolve(root,'outputs/east-relief-navigation');
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(response.url())});
await page.route('http://spqr.test/**',async route=>{
 const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
 if(!file.startsWith(root+sep))return route.abort();
 const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
 try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
});
const jump=(center,zoom)=>page.evaluate(async({center,zoom})=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center,zoom})},{center,zoom});
const locatorClearance=()=>page.evaluate(()=>{const label=document.querySelector('[data-physical-label="upper-mesopotamia"]'),locator=document.querySelector('#locator'),a=label.getBoundingClientRect(),b=locator.getBoundingClientRect();return {overlap:a.left<b.right+3&&a.right+3>b.left&&a.top<b.bottom+3&&a.bottom+3>b.top,visible:!label.hidden&&getComputedStyle(label).visibility==='visible',locatorVisible:!locator.hidden}});
const settled=async()=>{
 for(let attempt=0;attempt<15;attempt++){
  await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99},null,{timeout:30000});
  await page.waitForTimeout(950);
  const stable=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return !map.isMoving()&&map.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99});
  if(stable)return;
 }
 throw Error('Eastern map did not settle');
};
try{
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-free').click();
 await page.locator('#map-mode').selectOption('terrain');
 await jump([38,39.5],7.4);await settled();
 assert.equal(await page.locator('#relief-toggle').getAttribute('aria-pressed'),'false');
 await page.locator('#relief-toggle').click();await settled();
 assert.equal(await page.evaluate(async()=>{const app=await import(document.querySelector('script[type="module"]').src);return app.activeReliefLayer}),'relief-fine');
 await page.screenshot({path:resolve(out,'taurus-relief.png')});
 await jump([37,36.5],7.5);await settled();
 const geography=await page.evaluate(async()=>{const {map,activeReliefLayer}=await import(document.querySelector('script[type="module"]').src);return {land:map.queryRenderedFeatures(map.project([37.5,36.5]),{layers:['land-base']}).length,sea:map.queryRenderedFeatures(map.project([35.5,36.5]),{layers:['sea-final']}).length,relief:activeReliefLayer,chartHidden:document.querySelector('#map-charting').hidden}});
 assert.ok(geography.land>0&&geography.sea>0&&geography.chartHidden,`Coast/relief failed: ${JSON.stringify(geography)}`);
 const labelClearance=await locatorClearance();
 assert.ok(!labelClearance.locatorVisible||!labelClearance.overlap||!labelClearance.visible,`Physical label covers locator: ${JSON.stringify(labelClearance)}`);
 // Reconstruct the former visibility at the same camera for an art review.
 await page.evaluate(()=>{document.querySelector('[data-physical-label="upper-mesopotamia"]').style.visibility='visible'});
 await page.screenshot({path:resolve(out,'coast-label-overlap-before.png')});
 await page.evaluate(()=>{document.querySelector('[data-physical-label="upper-mesopotamia"]').style.visibility='hidden'});
 await page.screenshot({path:resolve(out,'coast-relief.png')});
 await page.locator('#language').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
 await page.waitForTimeout(200);
 const chineseClearance=await locatorClearance();
 assert.ok(!chineseClearance.locatorVisible||!chineseClearance.overlap||!chineseClearance.visible,`Chinese physical label covers locator: ${JSON.stringify(chineseClearance)}`);
 await page.screenshot({path:resolve(out,'coast-relief-zh.png')});
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({geography,labelClearance,chineseClearance,errors,missing}));
}finally{await browser.close()}
