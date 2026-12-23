// Check the coast-clipped political wash in both languages, including a
// simulated ownership change and the separate Terrain mode.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';

const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs','political-land-wash');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 for(const [language,width,noMask] of [['en',1440],['zh',390],['en',1152,true]]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[],mapWarnings=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(/Map data error/.test(message.text()))mapWarnings.push(message.text())});
  page.on('response',response=>{if(response.status()>=400&&response.url().startsWith(base+'/'))missing.push(response.url())});
  if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  try{
   if(noMask)await page.route(/\/(political-land-mask\.png|frontier-ink\.json)/,route=>route.abort());
   await page.goto(base+'/map-lab/',{waitUntil:'domcontentloaded',timeout:90000});
   await page.locator('#start-free').click();
   if(language==='zh')await page.locator('#language').click();
   await page.evaluate(async()=>{window.__spqrMap=(await import(document.querySelector('script[type="module"]').src)).map});
   if(noMask){
    await page.waitForFunction(()=>window.__spqrMap?.getLayer('control-fronts')&&window.__spqrMap.areTilesLoaded(),null,{timeout:150000});
    const inspect=async()=>page.evaluate(async()=>{
     const map=window.__spqrMap;
     return {lines:(await map.getSource('control-fronts').getData()).features.length,
      aura:map.getPaintProperty('grand-political-aura','circle-opacity'),
      fallback:map.getPaintProperty('grand-control','fill-opacity'),
      raster:!!map.getLayer('grand-political-land-wash')};
    });
    const initial=await inspect();
    assert.ok(initial.lines>0&&!initial.raster&&Array.isArray(initial.fallback));
    assert.equal(initial.aura,0);
    const changed=newGrandGame('caesar');changed.regions.find(r=>r.id==='roma').owner='caesar';
    await page.locator('#upload-save-file').setInputFiles({name:'control.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(changed))});
    await page.waitForFunction(async n=>(await window.__spqrMap.getSource('control-fronts').getData()).features.length!==n,initial.lines);
    await page.locator('#map-mode').selectOption('terrain');
    assert.equal((await inspect()).fallback,0);
    assert.deepEqual(errors,[]);
    console.log('missing raster and shading: borders, ownership change and terrain passed');
    continue;
   }
   await page.waitForFunction(()=>!!window.__spqrMap?.getLayer('frontier-ink')&&!!window.__spqrMap.getLayer('grand-political-land-wash')&&!!window.__spqrMap.getSource('grand-political-land-wash')&&window.__spqrMap.areTilesLoaded()&&document.querySelector('#map-charting').hidden,null,{timeout:150000});
   const frontier=async()=>page.evaluate(async()=>{
    const map=window.__spqrMap,lines=(await map.getSource('control-fronts').getData()).features;
    const ink=(await map.getSource('frontier-ink').getData()).features;
    return {shading:map.getLayoutProperty('frontier-ink','visibility'),areas:ink.length,count:lines.length,owners:[...new Set(lines.map(line=>line.properties.owner))],mode:map.getLayoutProperty('control-fronts','visibility')||'visible'};
   });
   const opening=await frontier();
   assert.ok(opening.areas>0);
   assert.equal(opening.shading,'visible');
   assert.ok(opening.count>0&&opening.owners.includes('senate')&&opening.owners.includes('caesar'));
   if(width>700){
    await page.evaluate(()=>{window.__spqrMap.jumpTo({zoom:7.8,center:[12.25,44.08]})});
    await page.waitForFunction(()=>window.__spqrMap.areTilesLoaded()&&document.querySelector('#map-charting').hidden&&Number(getComputedStyle(document.querySelector('#map')).opacity)>.99,null,{timeout:150000});
    const shaded=await page.evaluate(()=>{
     const map=window.__spqrMap;
     const at=p=>map.queryRenderedFeatures(map.project(p),{layers:['frontier-ink']}).map(f=>f.properties.owner);
     return {owners:[...new Set(map.queryRenderedFeatures({layers:['frontier-ink']}).map(f=>f.properties.owner))],sea:at([12.96,44.25])};
    });
    assert.deepEqual(shaded.owners.sort(),['caesar','senate']);
    assert.deepEqual(shaded.sea,[]);
    const check=await page.evaluate(async()=>{
     const map=window.__spqrMap;
     const layers=map.getStyle().layers.map(l=>l.id);
     const visible=()=>new Promise(resolve=>{map.once('idle',resolve);map.triggerRepaint()});
     const canvas=map.getCanvas(),gl=canvas.getContext('webgl2');
     const sample=(lon,lat)=>{
      const pt=map.project([lon,lat]),rgb=new Uint8Array(4);
      gl.readPixels(Math.round(pt.x*canvas.width/canvas.clientWidth),canvas.height-1-Math.round(pt.y*canvas.height/canvas.clientHeight),1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgb);
      return [...rgb];
     };
     const colors=()=>[sample(11.8,44.35),sample(12.35,43.79),sample(12.68,44.21)];
     await visible();
     const on=colors();
     map.setLayoutProperty('local-control-tint','visibility','none');
     await visible();
     const off=colors();
     map.setLayoutProperty('local-control-tint','visibility','visible');
     await visible();
     const box=document.querySelector('.rubicon-label').getBoundingClientRect(),origin=map.getCanvas().getBoundingClientRect();
     const underLabel=map.queryRenderedFeatures([[box.left-origin.left,box.top-origin.top],[box.right-origin.left,box.bottom-origin.top]],{layers:['waterways-ariminum']});
     return {on,off,overlap:underLabel.map(r=>r.properties.name),above:layers.indexOf('local-control-tint')<layers.indexOf('sea-final'),
      rivers:[...new Set(map.queryRenderedFeatures({layers:['waterways-ariminum']}).map(r=>r.properties.name))]};
    });
    console.log(check);
    assert.ok(check.above);
    assert.deepEqual(check.overlap,[],'Rubicon annotation must not label either modern river');
    assert.deepEqual(check.rivers.sort(),['Marecchia','Savio']);
    assert.deepEqual(check.on[2],check.off[2],'sea is unchanged by political tint');
    assert.ok(check.on[2][2]>check.on[2][0]);
    assert.ok(check.on[0][1]<check.off[0][1]&&check.on[1][0]<check.off[1][0]);
    await page.screenshot({path:resolve(output,'rubicon-close.png')});
    await page.evaluate(()=>{window.__spqrMap.jumpTo({zoom:5.45,center:[12.25,44.08]})});
   }
   const initial=await page.evaluate(async()=>{
    const {map}=await import(document.querySelector('script[type="module"]').src);
    const url=map.getSource('grand-political-land-wash').serialize().url;
    const image=new Image();image.src=url;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;const context=canvas.getContext('2d');context.drawImage(image,0,0);
    const mercator=lat=>Math.log(Math.tan(Math.PI/4+lat*Math.PI/360)),top=mercator(58),bottom=mercator(18);
    const sample=(lon,lat)=>Array.from(context.getImageData(Math.round((lon+20)/90*2048),Math.round((top-mercator(lat))/(top-bottom)*1024),1,1).data);
    return {wash:map.getPaintProperty('grand-political-land-wash','raster-opacity'),fallback:map.getPaintProperty('grand-political-aura','circle-opacity'),source:url.length,rome:sample(12.5,41.9),openSea:sample(14,40)};
   });
   assert.ok(Array.isArray(initial.wash));assert.equal(initial.fallback,0);assert.ok(initial.source>1000);
   assert.ok(initial.rome[3]>0,'owned land must receive a political wash');assert.equal(initial.openSea[3],0,'open water must remain untinted');
   if(width===390){
    await page.waitForFunction(()=>['cisalpine','italiaN'].every(id=>{
     const name=document.querySelector('[data-site="'+id+'"] .standard-town.legible');
     return name&&getComputedStyle(name).visibility==='visible';
    }),null,{timeout:8000});
   }
   await page.screenshot({path:resolve(output,`${language}-${width}-political.png`)});
   await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);window.__previousPoliticalWash=map.getSource('grand-political-land-wash').serialize().url});
   const changedCampaign=newGrandGame('caesar');changedCampaign.regions.find(r=>r.id==='roma').owner='caesar';
   await page.locator('#upload-save-file').setInputFiles({name:'changed-control.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(changedCampaign))});
   await page.waitForFunction(()=>window.__spqrMap.getSource('grand-political-land-wash')?.serialize().url!==window.__previousPoliticalWash,null,{timeout:15000});
   const changedRome=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src),image=new Image();image.src=map.getSource('grand-political-land-wash').serialize().url;await image.decode();const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;const context=canvas.getContext('2d');context.drawImage(image,0,0);const mercator=lat=>Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));return Array.from(context.getImageData(Math.round((12.5+20)/90*2048),Math.round((mercator(58)-mercator(41.9))/(mercator(58)-mercator(18))*1024),1,1).data)});
   assert.ok(changedRome[0]>initial.rome[0]+4&&changedRome[1]<initial.rome[1]-5,'captured Roma must turn toward Caesar red');
   assert.notEqual((await frontier()).count,opening.count,'capturing Rome redraws the shared borders');
   assert.notEqual((await frontier()).areas,opening.areas,'new Roman borders must recolor their own side');
   const importedRepaint=true;
   if(width<700)await page.locator('#brief-toggle').click();
   await page.locator('#map-mode').selectOption('terrain');
   const terrain=await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.getPaintProperty('grand-political-land-wash','raster-opacity')});
   assert.equal(terrain,0);
   assert.equal(await page.evaluate(()=>window.__spqrMap.getLayoutProperty('local-control-tint','visibility')),'none');
   assert.equal((await frontier()).shading,'none');
   assert.equal((await frontier()).mode,'visible');
   await page.screenshot({path:resolve(output,`${language}-${width}-terrain.png`)});
   for(const mode of ['military','supply','economy','stability','maritime','political']){
    await page.locator('#map-mode').selectOption(mode,{force:true});
    const current=await frontier();
    assert.equal(await page.evaluate(()=>window.__spqrMap.getLayoutProperty('local-control-tint','visibility')),['political','military','maritime'].includes(mode)?'visible':'none');
    assert.equal(current.shading,['military','maritime','political'].includes(mode)?'visible':'none',mode);
    assert.equal(current.mode,'visible');
   }
   assert.equal((await frontier()).shading,'visible');
   await page.locator('#advance').click();
   const updated=await page.evaluate(async()=>{
    const {map}=await import(document.querySelector('script[type="module"]').src);
    const {newGrandGame}=await import('../engine.js');
    const {updatePoliticalWash}=await import('./political-wash.js?v=20261227b');
    const source=map.getSource('grand-political-land-wash'),before=source.serialize().url;
    const tint=map.getSource('local-control-tint'),oldTint=tint.serialize().url;
    const state=newGrandGame('caesar');state.regions.find(r=>r.id==='cisalpine').owner='senate';
    assertUpdate(updatePoliticalWash(map,state,'political'));
    const after=source.serialize().url;
    function assertUpdate(value){if(!value)throw Error('political wash did not update')}
    return {changed:before!==after&&tint.serialize().url!==oldTint,sourceBytes:after.length};
   });
   assert.equal(updated.changed,true,'a control change must redraw the real land-clipped image');
   assert.ok(updated.sourceBytes>1000);
   assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert.deepEqual(mapWarnings,[]);
   console.log(JSON.stringify({language,width,sourceBytes:initial.source,romeBefore:initial.rome,romeAfter:changedRome,seaAlpha:initial.openSea[3],saveImportRepaint:importedRepaint,ownershipRepaint:updated.changed,terrainHidden:true,modes:7,errors,missing,mapWarnings}));
  }finally{await page.close()}
 }
}finally{await browser.close()}
