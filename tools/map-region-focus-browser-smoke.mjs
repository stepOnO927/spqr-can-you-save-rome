// Changing the territory picker must not stretch the campaign geography.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const output=resolve(root,'outputs/map-region-focus');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[],missing=[],measurements=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400)missing.push(`${response.status()} ${response.url()}`)});
try{
 await page.route('http://spqr.test/**',async route=>{
  const url=new URL(route.request().url());
  const file=resolve(root,'.'+(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
 await page.locator('#entry-continue').click();
 await page.locator('[data-map-group="roma"]').first().click({force:true});
 for(const {width,height,language} of [{width:1440,height:900,language:'en'},{width:390,height:844,language:'zh'},{width:390,height:844,language:'en'},{width:320,height:720,language:'en'},{width:320,height:720,language:'zh'}]){
  await page.setViewportSize({width,height});
  if(language==='zh'&&await page.locator('#lang').innerText()!=='EN')await page.locator('#lang').click();
  if(language==='en'&&await page.locator('#lang').innerText()!=='中文')await page.locator('#lang').click();
  await page.locator('#region-choice').selectOption('roma');
  await page.locator('#region-choice').selectOption('t121');
  const geometry=await page.locator('#map-svg').evaluate(svg=>{
   const view=svg.viewBox.baseVal,box=svg.getBoundingClientRect(),site=svg.querySelector('.grand-place[data-site="t121"]'),marker=site?.querySelector('circle')?.getBoundingClientRect();
   return {view:[view.x,view.y,view.width,view.height],viewAspect:view.width/view.height,screenAspect:box.width/box.height,marker:marker&&{x:marker.x+marker.width/2,y:marker.y+marker.height/2},map:{left:box.left,right:box.right,top:box.top,bottom:box.bottom}};
  });
  assert.ok(Math.abs(geometry.viewAspect-geometry.screenAspect)<.08,`${width}px focused map is distorted: ${JSON.stringify(geometry)}`);
  assert.ok(geometry.marker&&geometry.marker.x>geometry.map.left&&geometry.marker.x<geometry.map.right&&geometry.marker.y>geometry.map.top&&geometry.marker.y<geometry.map.bottom,`${width}px selected Cyrenaica marker should remain visible`);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${width}px map creates horizontal overflow`);
  await page.screenshot({path:resolve(output,`${language}-${width}.png`)});
  let labelAudit={};
  if(width<800){
   await page.locator('#close-panel').click();
   const labels=await page.locator('#map-svg').evaluate(svg=>{
    const map=svg.getBoundingClientRect(),tools=document.querySelector('.map-tools')?.getBoundingClientRect();
    return [...svg.querySelectorAll('.grand-place text')].map(el=>({name:el.textContent,box:el.getBoundingClientRect()})).filter(({box})=>box.width>0&&box.right>map.left&&box.left<map.right&&box.bottom>map.top&&box.top<map.bottom).map(({name,box})=>({name,box:{left:box.left,right:box.right,top:box.top,bottom:box.bottom},clipped:box.left<map.left||box.right>map.right||box.top<map.top||box.bottom>map.bottom,underControls:tools&&box.left<tools.right&&box.right>tools.left&&box.top<tools.bottom&&box.bottom>tools.top}));
   });
   const collisions=[];
   for(let i=0;i<labels.length;i++)for(let j=i+1;j<labels.length;j++){
    const a=labels[i].box,b=labels[j].box,area=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
    if(area>1)collisions.push([labels[i].name,labels[j].name,Math.round(area)]);
   }
   labelAudit={visibleLabels:labels.length,clipped:labels.filter(label=>label.clipped).map(label=>label.name),underControls:labels.filter(label=>label.underControls).map(label=>label.name),collisions};
   assert.ok(labels.length>=3,`${language} ${width}px focused map should retain readable place names`);
   assert.deepEqual(labels.filter(label=>label.clipped).map(label=>label.name),[],`${language} ${width}px place names must not be clipped`);
   assert.deepEqual(labels.filter(label=>label.underControls).map(label=>label.name),[],`${language} ${width}px place names must clear the map buttons`);
   assert.deepEqual(collisions,[],`${language} ${width}px place names must not overlap`);
   const markerUncovered=await page.locator('.grand-place[data-site="t121"] circle').evaluate(marker=>{const box=marker.getBoundingClientRect(),hit=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2);return Boolean(hit?.closest('#map-svg'))});
   assert.ok(markerUncovered,`${width}px selected Cyrenaica should be visible after closing the inspector`);
   await page.screenshot({path:resolve(output,`${language}-${width}-map.png`)});
   await page.locator('.grand-place[data-site="t121"]').click({force:true});
  }
  measurements.push({width,language,viewAspect:geometry.viewAspect,screenAspect:geometry.screenAspect,...labelAudit});
 }
 assert.deepEqual(errors,[]);
 assert.deepEqual(missing,[]);
 console.log(JSON.stringify({measurements,errors,missing}));
}finally{await browser.close()}
