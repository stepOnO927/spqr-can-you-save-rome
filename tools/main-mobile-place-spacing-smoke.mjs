// Verify the actual phone map's city names after changing label clearance.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','main-mobile-place-spacing');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:390,height:900}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')errors.push(`${response.status()} ${response.url()}`)});
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
 await page.locator('#entry-continue').click();
 await page.locator('#map-svg .grand-area').first().waitFor();
 await page.locator('#lang').click();
 await page.locator('#close-panel').click().catch(()=>{});
 const scan=()=>page.evaluate(()=>{
  const map=document.querySelector('#map-svg').getBoundingClientRect();
  const visible=box=>box.width>0&&box.height>0&&box.right>map.left&&box.left<map.right&&box.bottom>map.top&&box.top<map.bottom;
  const intersection=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
  const labels=[...document.querySelectorAll('#map-svg .grand-place text')].map(el=>({site:el.parentElement.dataset.site,name:el.textContent,box:el.getBoundingClientRect()})).filter(item=>visible(item.box));
  const units=[...document.querySelectorAll('#map-svg .unit')].map(el=>({id:el.dataset.army,box:el.getBoundingClientRect()})).filter(item=>visible(item.box));
  const overlays=['.map-toolbar','.map-attribution','.map-tools'].map(selector=>({selector,box:document.querySelector(selector)?.getBoundingClientRect()})).filter(item=>item.box?.width&&item.box?.height);
  const pairOverlap=labels.flatMap((a,i)=>labels.slice(i+1).filter(b=>intersection(a.box,b.box)>1).map(b=>`${a.site}/${b.site}`));
  const flagOverlap=labels.flatMap(a=>units.filter(b=>intersection(a.box,b.box)>1).map(b=>`${a.site}/${b.id}`));
  const overlayOverlap=labels.flatMap(a=>overlays.filter(b=>Math.min(a.box.right,b.box.right)-Math.max(a.box.left,b.box.left)>1&&Math.min(a.box.bottom,b.box.bottom)-Math.max(a.box.top,b.box.top)>1).map(b=>({site:a.site,selector:b.selector,labelBox:a.box.toJSON(),overlayBox:b.box.toJSON(),display:document.querySelector(`.grand-place[data-site="${a.site}"] text`)?.style.display})));
  return {places:labels.map(({site})=>site),pairOverlap,flagOverlap,overlayOverlap,view:document.querySelector('#map-svg').getAttribute('viewBox'),scroll:document.documentElement.scrollWidth,viewport:innerWidth};
 });
 const reports=[];
 for(const width of process.env.SPQR_WIDTH?[Number(process.env.SPQR_WIDTH)]:[390,360,341,340,320]){
  await page.setViewportSize({width,height:width===390?900:700});
  for(const language of ['zh','en']){
   if((await page.locator('html').getAttribute('lang'))!==(language==='zh'?'zh-CN':'en'))await page.locator('#lang').click();
   for(const mode of ['terrain','political']){
    await page.locator(mode==='terrain'?'#terrain-map':'#political').click();
    for(let zoom=0;zoom<=4;zoom+=2){
     if(zoom)for(let n=0;n<2;n++)await page.locator('#zoom-in').click();
     const report=await scan();
     if(report.pairOverlap.length||report.flagOverlap.length||report.overlayOverlap.length||report.places.length<5){
      await page.screenshot({path:resolve(output,`collision-${width}-${language}-${mode}-${zoom}.png`)});
      console.error(JSON.stringify({width,language,mode,zoom,report}));
     }
     assert.deepEqual(report.pairOverlap,[],`${width} ${language} ${mode} zoom ${zoom}: city names collide`);
     assert.deepEqual(report.flagOverlap,[],`${width} ${language} ${mode} zoom ${zoom}: city names cover flags`);
     assert.deepEqual(report.overlayOverlap,[],`${width} ${language} ${mode} zoom ${zoom}: city names hide behind controls`);
     assert.ok(report.places.length>=5,`${width} ${language} ${mode} zoom ${zoom}: too few names`);
     assert.ok(report.scroll<=report.viewport+1,`${width} ${language} ${mode} zoom ${zoom}: horizontal overflow`);
     if(width===390&&zoom===2){assert.ok(report.places.includes('roma'),'Roma stays named');assert.ok(report.places.includes('cisalpine'),'Ravenna stays named')}
     if(width===390&&language==='zh'&&mode==='terrain'&&zoom===2)await page.screenshot({path:resolve(output,'chinese-terrain-close.png')});
     if(width===320&&language==='en'&&mode==='terrain'&&zoom===0)await page.screenshot({path:resolve(output,'english-small-overview.png')});
     if(width===320&&language==='zh'&&mode==='terrain'&&zoom===2)await page.screenshot({path:resolve(output,'chinese-small-close.png')});
     reports.push({width,language,mode,zoom,names:report.places.length});
    }
    for(let n=0;n<4;n++)await page.locator('#zoom-out').click();
   }
  }
 }
 await page.setViewportSize({width:320,height:700});
 await page.locator('#zoom-in').click();await page.locator('#zoom-in').click();
 const beforePan=await page.locator('#map-svg').getAttribute('viewBox');
 const sea=await page.evaluate(()=>{const box=document.querySelector('#map-svg').getBoundingClientRect();for(let y=box.top+90;y<box.bottom-110;y+=45)for(let x=box.left+25;x<box.right-25;x+=35){const target=document.elementFromPoint(x,y);if(target?.closest('#map-svg')&&!target.closest('[data-map-group],[data-army]'))return {x,y}}return null});
 assert.ok(sea,'Find a draggable open-sea point');
 await page.mouse.move(sea.x,sea.y);await page.mouse.down();await page.mouse.move(sea.x-70,sea.y,{steps:5});await page.mouse.up();
 const afterPan=await scan();
 assert.notEqual(afterPan.view,beforePan,'Dragging open sea changes the campaign camera');
 assert.deepEqual(afterPan.overlayOverlap,[],'Dragged city captions clear fixed controls');
 assert.deepEqual(afterPan.pairOverlap,[],'Dragged city captions remain separate');
 assert.deepEqual(afterPan.flagOverlap,[],'Dragged city captions clear army flags');
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({reports,errors}));
}finally{await browser.close()}
