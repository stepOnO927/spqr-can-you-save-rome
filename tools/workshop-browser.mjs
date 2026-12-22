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
  const s=newGrandGame('senate');
  s.wars=[];
  s.month=2;
  s.factions.parthia.treasury=50;
  const d=s.development.parthia;
  if(!d.knownMaterial.includes('craft-workshops'))d.knownMaterial.push('craft-workshops');
  await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded'});
  await page.locator('#start-overlay').waitFor({state:'visible'});
  await page.locator('#upload-save-file').setInputFiles({name:'workshop.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(s))});
  await page.locator('#start-overlay').waitFor({state:'hidden'});
  const click=sel=>page.locator(sel).evaluate(el=>el.click());
  const snapshot=async()=>{
    await click('#save');
    return page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-'+document.querySelector('#save-slot').value)));
  };
  await click('#advance');
  const first=await snapshot();
  const site=first.regions.find(r=>r.owner==='parthia'&&r.construction?.buildingId==='workshop');
  assert.ok(site);
  await click('#load');
  for(let i=0;i<3;i++)await click('#advance');
  const last=await snapshot();
  assert.equal(last.month,6);
  assert.ok(last.regions.find(r=>r.id===site.id).buildings.includes('workshop'));
  assert.deepEqual(errors,[]);
  assert.deepEqual(missing,[]);
  console.log({lang,width,site:site.id,month:last.month});
  await page.close();
 }
}finally{await browser.close()}
