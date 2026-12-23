import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({hasTouch:true,viewport:{width:390,height:844}});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 if(!process.env.SPQR_PREVIEW_URL)await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.hostname!=='spqr.test')return route.abort();
  const pathname=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname;
  const file=resolve(root,'.'+pathname);
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}
  catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.addInitScript(()=>{
  if(!localStorage.getItem('spqr-lang'))localStorage.setItem('spqr-lang','zh');
  if(!localStorage.getItem('spqr-legacy-profile-v1'))localStorage.setItem('spqr-legacy-profile-v1',JSON.stringify({coins:150,buildings:['temple','circus'],purchases:['race-tight','race-festival'],race:{eliminated:['Lucius','Aurelia']}}));
 });
 const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test/';
 await page.goto(new URL('/legacy/',base).href,{waitUntil:'domcontentloaded',timeout:75000});
 await page.locator('#nav-race').click();
 await page.locator('#race-start').click();
 const pause=page.locator('#race-pause'),hud=page.locator('#race-hud'),controls=page.locator('.race-controls button');
 await page.locator('.race-controls').scrollIntoViewIfNeeded();
 const positions=await controls.evaluateAll(nodes=>nodes.map(n=>{
  const {x,y,width,height}=n.getBoundingClientRect();
  return {x:x+width/2,y:y+height/2,width,height,key:n.dataset.key};
 }));
 assert.equal(new Set(positions.map(p=>p.y)).size,1);
 assert.ok(positions.every(p=>p.width>=44&&p.height>=44&&p.x>0&&p.x<390));
 const touch=await page.context().newCDPSession(page);
 const point=(key,id)=>{const {x,y}=positions.find(p=>p.key===key);return {x,y,id}};
 const send=(type,...touchPoints)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints});
 const go=point('ArrowUp',1),turn=point('ArrowRight',2);
 await send('touchStart',go);
 await send('touchStart',go,turn);
 assert.equal(await page.locator('.race-controls .pressed').count(),2);
 await page.waitForFunction(()=>/速度 [1-9]/.test(document.querySelector('#race-hud').textContent));
 await send('touchEnd');
 await page.waitForFunction(()=>!document.querySelector('.race-controls .pressed'));
 await pause.click();
 assert.equal(await pause.textContent(),'继续 · P');
 const stopped=await hud.innerText();
 await page.waitForTimeout(350);
 assert.equal(await hud.innerText(),stopped);
 await page.locator('.race-card').screenshot({path:resolve(root,'outputs/race-input-zh.png')});
 await page.keyboard.press('p');
 assert.equal(await pause.textContent(),'暂停 · P');
 await page.keyboard.down('ArrowUp');
 await page.waitForTimeout(250);
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 await page.keyboard.up('ArrowUp');
 assert.equal(await pause.textContent(),'继续 · P');
 assert.equal(await page.locator('.race-controls button:disabled').count(),5);
 assert.equal(await page.locator('#race-result').textContent(),'');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.locator('#nav-lang').click();
 await page.locator('#nav-race').click();
 await page.locator('#race-start').click();
 await page.keyboard.press('p');
 assert.equal(await pause.textContent(),'Resume · P');
 await pause.click();
 assert.equal(await pause.textContent(),'Pause · P');
 await page.locator('.race-card').screenshot({path:resolve(root,'outputs/race-input-en.png')});
 await page.reload();
 await page.locator('#nav-race').click();
 // Read only the rendered player arrow. Advance the animation clock in 1/60 s
 // increments and drive by keyboard events, leaving the race and awards intact.
 const drive=async track=>page.evaluate(track=>{
  const canvas=document.querySelector('#race-canvas'),ctx=canvas.getContext('2d');
  document.querySelector('#race-track').value=track;
  document.querySelector('#race-track').dispatchEvent(new Event('change'));
  let driver,now=performance.now(),handle=0;
  const frames=new Map(),original=ctx.moveTo,raf=window.requestAnimationFrame,caf=window.cancelAnimationFrame;
  const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}));
  try{
   ctx.moveTo=function(x,y){
    if(x===0&&y===-36)driver=this.getTransform();
    return original.call(this,x,y);
   };
   window.requestAnimationFrame=fn=>{frames.set(++handle,fn);return handle};
   window.cancelAnimationFrame=id=>frames.delete(id);
   document.querySelector('#race-start').click();
   key('ArrowUp',true);
   const [rx,ry]=track==='tight'?[235,112]:[260,145];
   for(let i=0;i<4600&&!document.querySelector('#race-result li');i++){
    const work=[...frames.values()];frames.clear();now+=1000/60;
    for(const fn of work)fn(now);
    if(!driver)continue;
    const {a,b,e:x,f:y}=driver;
    const angle=Math.atan2((y-215)/ry,(x-380)/rx)+.22;
    const delta=Math.atan2(215+ry*Math.sin(angle)-y,380+rx*Math.cos(angle)-x)-Math.atan2(b,a)+Math.PI/2;
    const steer=Math.atan2(Math.sin(delta),Math.cos(delta));
    key('ArrowRight',steer>.045);key('ArrowLeft',steer<-.045);
   }
   return document.querySelector('#race-result').textContent;
  }finally{
   window.requestAnimationFrame=raf;window.cancelAnimationFrame=caf;ctx.moveTo=original;
   for(const code of ['ArrowUp','ArrowLeft','ArrowRight'])key(code,false);
  }
 },track);
 for(const [width,height] of [[320,640],[844,390],[390,844]]){
  await page.setViewportSize({width,height});
  if(width>height){
   await page.locator('#race-start').click();
   await page.keyboard.press('p');
   const fit=await page.locator('.race-console').boundingBox();
   assert.ok(fit.y>=-1&&fit.y+fit.height<=height+1,JSON.stringify(fit));
   await page.screenshot({path:resolve(root,'outputs/race-landscape.png')});
   await page.reload();await page.locator('#nav-race').click();
  }
  const layout=await controls.evaluateAll(nodes=>nodes.map(n=>{
   const {x,y,width,height}=n.getBoundingClientRect();
   return [x,y,width,height,n.scrollWidth,n.clientWidth];
  }));
  assert.equal(new Set(layout.map(p=>p[1])).size,1);
  assert.ok(layout.every(([x,y,w,h,content,box])=>x>=0&&x+w<=width&&h>=44&&content<=box+1),JSON.stringify(layout));
 }
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
 const initial=await read();
 const first=await drive('oval');
 assert.match(first,/New driver · Cassia/);
 await page.locator('#race-driver').selectOption('Cassia');
 const second=await drive('tight');
 assert.match(second,/New driver · Decimus/);
 const previous=await read();
 const payout=result=>Number(result.match(/\+(\d+) Laurels/)[1]);
 assert.equal(previous.coins,initial.coins+payout(first)+payout(second));
 assert.equal(previous.race.runs,2);
 assert.equal(previous.rewards.filter(k=>k.startsWith('race:')).length,2);
 await page.reload();
 await page.locator('#nav-race').click();
 assert.deepEqual((await read()).coins,previous.coins);
 assert.ok((await page.locator('#race-driver option').allTextContents()).includes('Decimus'));
 console.log('Two keyboard-driven races',first.slice(0,42),second.slice(0,42),previous.coins);
 assert.deepEqual(errors,[]);
 console.log('390px bilingual touchscreen, simultaneous steering and acceleration, pause, blur, and restart passed.');
}finally{await browser.close()}
