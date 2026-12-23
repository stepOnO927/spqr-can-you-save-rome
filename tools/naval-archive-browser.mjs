import {tick} from '../engine.js';
import {orderFleet} from '../naval.js';
import {adriaticConvoy,intercept} from '../tools/adriatic-convoy.mjs';
import {endCampaign} from '../achievement-system.js';
import {normalizeProfile,recordCampaign,exportProfile,importProfile} from '../legacy/legacy-core.js';

function encounter(){
 const {s,escort,convoy}=adriaticConvoy();
 intercept(s);
 assert.ok(orderFleet(s,'senate',escort,'screen',convoy).ok);
 tick(s);
 const b=s.naval.reports.find(r=>r.kind==='battle'&&r.participants.includes(convoy));
 assert.ok(b);
 return {s,b};
}
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const context=await browser.newContext({viewport:{width:390,height:844}});
 if(base==='http://spqr.test'){
  await context.route('https://**/*',route=>route.abort());
  await context.route('http://spqr.test/**',async route=>{
  const url=new URL(route.request().url()),relative=url.pathname==='/legacy/'?'legacy/index.html':url.pathname.slice(1),file=path.resolve(root,relative);
  if(!file.startsWith(root+path.sep)){await route.abort();return}
  try{const body=await readFile(file),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json'}[path.extname(file)]||'application/octet-stream';await route.fulfill({status:200,contentType:mime,body})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
 }
 const page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(new URL('/legacy/',base).href,{waitUntil:'domcontentloaded'});
 const {s}=encounter(),p=normalizeProfile({});
 assert.ok(endCampaign(s,'retired').ok);
 recordCampaign(p,s);
 await page.evaluate(value=>localStorage.setItem('spqr-legacy-profile-v1',JSON.stringify(value)),importProfile(exportProfile(p)));
 const sea=page.locator('.archive-naval');
 for(const lang of ['en','zh','reload']){
  if(lang==='zh')await page.locator('#nav-lang').click();
  else{
   await page.reload();
   await page.locator('#nav-archive').click();
  }
  await page.locator('.archive-details summary').click();
  const content=await sea.innerText();
  assert.match(content,lang==='en'?/Adriatic Sea/:/亚得里亚海/);
  assert.match(content,/216[\s\S]*274[\s\S]*50–200/);
  assert.doesNotMatch(content,/126|caesar-adriatic/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 }
 await sea.screenshot({path:path.resolve(root,'outputs/naval-archive-zh.png')});
 assert.deepEqual(errors,[]);
 console.log('Adriatic convoy archived in English and Chinese, mobile layout and refresh passed.');
}finally{await browser.close()}
