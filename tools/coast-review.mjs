import corridors from '../trade-corridors.js';
import assert from 'node:assert/strict';
import {GRAND_SITES} from '../grand-map-data.js';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const root=resolve(import.meta.dirname,'..'),out=resolve(root,'outputs','coast-review');
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const cold=Number(process.env.SPQR_COLD_STARTS||0);
 const reliefSites=(process.env.SPQR_RELIEF_SITES||'').split(',').filter(Boolean).map(id=>{
  const site=GRAND_SITES.find(item=>item.id===id);
  assert.ok(site,'Unknown site '+id);
  return [process.env.SPQR_WATERS?'terrain':'political',[site.lon,site.lat],process.env.SPQR_WATERS?9.05:6.45,site];
 });
 const merchants=!!process.env.SPQR_MERCHANTS;
 const mountains=merchants?[
  ['maritime',[14.27,35.96],8.65,'malta'],
  ['maritime',[9.96,42.95],8.1,'tuscany'],
  ['maritime',[25.58,37.15],7.7,'aegean']
 ]:process.env.SPQR_MOUNTAINS?[
  ['terrain',[9.6,46.3],6.5,'alps'],
  ['political',[16.49,43.54],6.45,'salona'],
  ['terrain',[12.6,42.1],7.15,'apennines'],
  ['terrain',[11.1,46.3],8.85,'dolomites'],
  ['terrain',[30.8,30.9],8.2,'delta']
 ]:null;
 const friuli=!!process.env.SPQR_AQUILEIA;
 for(const width of cold?Array(cold).fill(1366):[1366,390]){
  const page=await browser.newPage({viewport:{width,height:width===390?844:768}}),errors=[];
  if(mountains)page.on('response',response=>{
   if(response.url().includes('/basin-relief/')&&!response.ok())errors.push(response.status()+' '+response.url());
  });
  page.on('pageerror',err=>errors.push(err.message));
  if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
   try{await route.fulfill({status:200,contentType:mime[extname(file)]||'application/octet-stream',body:await readFile(file)})}catch{errors.push(pathname);await route.fulfill({status:404,body:'Missing'})}
  });
  await page.goto(new URL('/map-lab/',base).href);
  if(merchants)await page.locator('#roman-faction').selectOption('senate');
  await page.locator('#start-free').click();
  if(process.env.SPQR_ZH)await page.locator('#language').click();
  await page.locator('#map-initializing').waitFor({state:'detached',timeout:90000});
  if(process.env.SPQR_WATERS){
   await page.locator('#map-mode').selectOption('terrain',{force:true});
   for(const [center,expected] of [[[12.22,44.4],true],[[14.3,44.4],false]]){
    await page.evaluate(async center=>{
     const {map}=await import(document.querySelector('script[type="module"]').src);
     // A style change can briefly report loaded before the new tiles render.
     await new Promise((done,fail)=>{
      const timer=setTimeout(()=>fail(Error('Terrain camera did not settle')),90000);
      map.once('idle',()=>{clearTimeout(timer);done()});
      map.jumpTo({center,zoom:9.15});
     });
    },center);
    await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.loaded()&&!map.isMoving()&&document.querySelector('#map-charting').hidden},null,{timeout:90000});
    const actual=await page.evaluate(async expectedCenter=>{
     const {map}=await import(document.querySelector('script[type="module"]').src);
     const legend=document.querySelector('.legend').textContent;
     const pos=map.getCenter();
     if(Math.abs(pos.lng-expectedCenter[0])>.001||Math.abs(pos.lat-expectedCenter[1])>.001||Math.abs(map.getZoom()-9.15)>.01)throw Error('Unexpected terrain camera '+JSON.stringify(pos));
     return [map.queryRenderedFeatures({layers:['po-historic-shore']}).length>0,/Historic shore band|古海岸参考带/.test(legend),/Ravenna ancient|拉文纳古/.test(legend)];
    },center);
    assert.deepEqual(actual,[expected,expected,expected],JSON.stringify({actual,center,width}));
   }
  }
  for(const [mode,center,zoom,focus] of mountains?mountains:reliefSites.length?reliefSites:friuli?[['political',[13.33,45.91],6.65]]:process.env.SPQR_SUEZ?[['terrain',[32.35,30.84],8.1],['military',[32.5,30.23],8.1],['political',[31.1,30.8],5.7]]:[['political'],['terrain',[12.4,42.4],6.2],['military',[14.4,40.7],8.1],['political',[30.8,30.9],5.7]]){
   await page.locator('#map-mode').selectOption(mode,{force:true});
   if(center)await page.evaluate(async ({center,zoom})=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center,zoom})},{center,zoom});
   await page.waitForTimeout(1100);
   await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.loaded()&&!map.isMoving()&&document.querySelector('#map-charting').hidden},null,{timeout:90000});
   await page.waitForTimeout(650);
   await page.locator('#map-charting').waitFor({state:'hidden',timeout:90000});
   await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('#map')).opacity)>.99);
   if(process.env.SPQR_ANCHORS){
    const checked=await page.evaluate(async sites=>{
     const {map}=await import(document.querySelector('script[type="module"]').src);
     const frame=map.getContainer().getBoundingClientRect();
     const counts={compact:0,named:0,west:0,south:0},errors=[];
     for(const el of document.querySelectorAll('.grand-site')){
      const box=el.getBoundingClientRect();
      if(!box.width||box.right<0||box.left>innerWidth||box.bottom<0||box.top>innerHeight)continue;
      const id=el.dataset.site,point=map.project(sites[id]);
      let x=box.left+box.width/2,y=box.top+box.height/2;
      if(box.width<=18)counts.compact++;
      else{
       const ink=getComputedStyle(el,'::before');
       counts.named++;
       if(el.classList.contains('name-west'))counts.west++;
       if(el.classList.contains('name-south'))counts.south++;
       x=box.left+parseFloat(getComputedStyle(el).borderLeftWidth)+parseFloat(ink.left);
       y=box.top+parseFloat(getComputedStyle(el).borderTopWidth)+parseFloat(ink.top);
       if(ink.width!=='8px'||ink.backgroundColor==='rgba(0, 0, 0, 0)')errors.push([id,'diamond',ink.width,ink.backgroundColor]);
      }
      const dx=x-frame.left-point.x,dy=y-frame.top-point.y;
      if(!Number.isFinite(dx+dy)||Math.abs(dx)>1.1||Math.abs(dy)>1.1)errors.push([id,dx,dy,el.className]);
     }
     if(innerWidth===390&&map.getZoom()===6.2){
      const bar=document.querySelector('.file-transfer').getBoundingClientRect();
      const standard=document.querySelector('.army[data-army="xiii"]');
      for(const el of standard.querySelectorAll('.standard-pole,.standard-field,.counter-text')){
       const r=el.getBoundingClientRect();
       if(r.right>bar.left&&r.left<bar.right&&r.bottom>bar.top&&r.top<bar.bottom)errors.push(['standard under save controls',el.className]);
      }
     }
     return {counts,errors};
    },Object.fromEntries(GRAND_SITES.map(site=>[site.id,[site.lon,site.lat]])));
    console.log(width,mode,checked.counts);
    assert.deepEqual(checked.errors,[]);
   }
   if(merchants){
    const routes=await page.evaluate(async()=>{
     const {map}=await import(document.querySelector('script[type="module"]').src);
     return Object.fromEntries(map.getStyle().sources['naval-lanes'].data.features.map(f=>[f.properties.routeId,f.geometry.coordinates]));
    });
    assert.deepEqual(routes,corridors,'Opening Senate routes should match the audited geography');
   }
   if(mountains){
    const name=[process.env.SPQR_REVIEW||'mountain',focus,width].join('-');
    await page.screenshot({path:resolve(out,name+'.png')});
    console.log(name);
    continue;
   }
   if(!focus&&mode==='terrain'&&!process.env.SPQR_SUEZ){
    const overlap=await page.evaluate(()=>{
     const rome=document.querySelector('[data-site="roma"].grand-site').getBoundingClientRect();
     return [...document.querySelectorAll('.grand-site.near-site')].some(el=>{
      const box=el.getBoundingClientRect();
      return box.width>0&&box.left<rome.right&&box.right>rome.left&&box.top<rome.bottom&&box.bottom>rome.top;
     });
    });
    assert.equal(overlap,false,'compact settlement hides part of the Rome label');
   }
   if(!focus&&!process.env.SPQR_SUEZ&&(mode==='terrain'||!center&&width===1366)){
    const id=mode==='terrain'?'italiaN':'italiaS';
    const result=await page.locator('.grand-site[data-site="'+id+'"]').evaluate(el=>{
     const b=el.getBoundingClientRect();
     const obstacles=[...document.querySelectorAll('.army .standard-pole,.army .counter-text,.army .standard-field,.selection,.rubicon-label')];
     const overlap=obstacles.filter(o=>{
      const r=o.getBoundingClientRect();
      return r.width&&r.height&&b.left<r.right&&b.right>r.left&&b.top<r.bottom&&b.bottom>r.top;
     }).map(o=>o.className);
     return {overlap,named:b.width>18,hit:document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('.grand-site')===el};
    });
    if(result.overlap.length||!result.named||!result.hit){
     console.log(await page.locator('.grand-site[data-site="'+id+'"]').evaluate(el=>[el.className,el.getBoundingClientRect().toJSON(),document.querySelector('.selection').getBoundingClientRect().toJSON(),document.body.className]));
     await page.screenshot({path:resolve(out,'obstructed-'+width+'.png')});
    }
    assert.deepEqual(result,{overlap:[],named:true,hit:true},id+' at '+width+'px '+JSON.stringify(result));
   }
   if(focus){
    const site=page.locator('.grand-site[data-site="'+focus.id+'"]');
    await site.waitFor({state:'visible'});
    await page.screenshot({path:resolve(out,[process.env.SPQR_REVIEW||'relief',focus.id,width].join('-')+'.png')});
    await site.click({timeout:8000});
    const title=await page.locator('#selection-title').textContent();
    assert.ok(focus.site.some(name=>title.includes(name)),focus.id+' selected '+title);
    if(process.env.SPQR_WATERS){
     const note=page.locator('[data-adriatic-port="'+focus.id+'"]');
     await note.locator('summary').click({timeout:6000});
     const text=await note.innerText();
     assert.match(text,focus.id==='t003'?/Natisone|纳蒂索内/:/ferries|渡船/);
     assert.match(text,/49 BCE|公元前49年/);
     assert.ok((await note.locator('a').getAttribute('href')).includes(focus.id==='t003'?'5.1.8':'5.1.7'));
     await page.screenshot({path:resolve(out,[process.env.SPQR_REVIEW||'waters',focus.id,width,'open'].join('-')+'.png')});
    }
    console.log(width,focus.id,title);
    continue;
   }
   if(friuli){
    const site=page.locator('.grand-site[data-site="t003"]');
    await site.waitFor({state:'visible'});
    await page.screenshot({path:resolve(out,(process.env.SPQR_REVIEW||'friuli')+'-'+width+'.png')});
    await site.click();
    assert.match(await page.locator('#selection-title').textContent(),/Aquileia|阿奎莱亚/);
    console.log('Aquileia selected',width);
    continue;
   }
   const name=[process.env.SPQR_SUEZ?'isthmus':process.env.SPQR_REVIEW||'after',width,center?.[0]===30.8?'egypt':mode].join('-');
   await page.screenshot({path:resolve(out,name+'.png')});
   console.log(name);
   if(cold)break;
  }
  if(process.env.SPQR_ANCHORS&&!cold&&!mountains&&!reliefSites.length&&!friuli&&!process.env.SPQR_SUEZ){
   await page.mouse.move(1,1);
   await page.locator('#map-mode').selectOption('terrain',{force:true});
   await page.evaluate(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);map.jumpTo({center:[12.4,42.4],zoom:6.2})});
   await page.waitForFunction(async()=>{const {map}=await import(document.querySelector('script[type="module"]').src);return map.loaded()&&!map.isMoving()&&document.querySelector('#map-charting').hidden});
   await page.waitForTimeout(650);
   const dot=await page.evaluate(()=>[...document.querySelectorAll('.grand-site.near-site')].map(el=>{
    const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
    if(b.width>0&&b.width<18&&x>30&&x<innerWidth-120&&y>130&&y<innerHeight-200&&document.elementFromPoint(x,y)===el)
     return {id:el.dataset.site,x,y,name:el.textContent};
   }).find(Boolean));
   assert.ok(dot,'Expected a compact city in open map space');
   await page.mouse.move(dot.x,dot.y);
   const label=page.locator('.grand-site[data-site="'+dot.id+'"]');
   assert.ok((await label.boundingBox()).width>18);
   await page.mouse.click(dot.x,dot.y);
   assert.equal(await page.locator('#selection-title').textContent(),dot.name);
   console.log(width,'selected at original dot',dot.name);
  }
  assert.deepEqual(errors,[]);
  await page.close();
 }
}finally{await browser.close()}
