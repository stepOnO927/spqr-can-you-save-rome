import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const {width,lang} of [{width:1440,lang:'en'},{width:390,lang:'zh'}]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
  if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.addInitScript(language=>localStorage.setItem('spqr-lang',language),lang);
  const game=newGrandGame('senate');
  await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded'});
  await page.locator('#start-overlay').waitFor({state:'visible'});
  await page.locator('#upload-save-file').setInputFiles({name:'opening.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(game))});
  await page.locator('#start-overlay').waitFor({state:'hidden'});
  if(width<700)await page.locator('#mobile-menu').click();
  await page.locator('#development').click();
  await page.locator('[data-dev-branch="material"]').click();
  const card=page.locator('#tech-metal-extraction');
  const sites=card.locator('[data-sites="mine"]');
  if(!await sites.isVisible())await card.locator('.dev-node-toggle').click();
  await sites.locator('summary').click();
  const text=await sites.innerText();
  assert.match(text,lang==='zh'?/可选新址 3 处/:/Potential new sites: 3/);
  assert.match(text,lang==='zh'?/新迦太基、比尔比利斯、卡斯图洛/:/Carthago Nova, Bilbilis, Castulo/);
  assert.doesNotMatch(text,/Bibracte|比布拉克特/);
  assert.ok(await sites.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await card.evaluate(el=>{
   el.scrollIntoView({block:'center',inline:'center'});
   const container=el.closest('.inspector, .selection');
   const nav=container.querySelector('.dev-lane-nav');
   container.scrollTop+=el.getBoundingClientRect().top-nav.getBoundingClientRect().bottom-6;
  });
  assert.ok(await card.evaluate(el=>el.getBoundingClientRect().top>=el.closest('.inspector, .selection').querySelector('.dev-lane-nav').getBoundingClientRect().bottom-1));
  await card.screenshot({path:resolve(root,'outputs','mine-preview-'+lang+'.png')});
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log({lang,width,text});
  await page.close();
 }
}finally{await browser.close()}
