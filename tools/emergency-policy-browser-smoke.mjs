import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {newGrandGame} from '../engine.js';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const width of [1440,390,320])for(const lang of ['en','zh']){
  const page=await browser.newPage({viewport:{width,height:850}});
  await page.route('http://spqr.test/**',async route=>{
   const url=new URL(route.request().url()),file=resolve(root,'.'+(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname));
   if(!file.startsWith(root+sep)){await route.abort();return}
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
  const state=newGrandGame('caesar'),f=state.factions.caesar,d=state.development.caesar;
  f.treasury=-33;f.legitimacy=49;d.knownIdeas.push('legion-training');d.slots.military[0]='legion-training';
  await page.evaluate(({state,lang})=>{localStorage.setItem('spqr-lang',lang);sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}))},{state,lang});
  await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
  if(width<=700)await page.locator('#mobile-menu').click();
  await page.locator('#development').click();
  await page.locator('[data-dev-page="ideas"]').click();
  const repeal=page.locator('[data-remove-idea="military"][data-slot="0"]');
  await repeal.waitFor();
  const overflow=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,view:innerWidth}));
  assert.ok(overflow.scroll<=overflow.view+1,`idea panel overflows at ${width}px: ${JSON.stringify(overflow)}`);
  assert.match(await repeal.textContent(),lang==='zh'?/紧急撤销 · 3月 \/ 5合法性/:/Emergency repeal · 3m \/ 5 legitimacy/);
  await repeal.click();
  assert.match(await page.locator('.dev-status').first().textContent(),lang==='zh'?/政策过渡 · 3 个月/:/Policy transition · 3 months/);
  assert.equal(await repeal.isDisabled(),true);
  await page.locator('#language').click();
  assert.match(await page.locator('.dev-status').first().textContent(),lang==='zh'?/Policy transition · 3 months/:/政策过渡 · 3 个月/);
  console.log(JSON.stringify({width,lang,repeal:'started',languageSwitch:'passed'}));
  await page.close();
 }
}finally{await browser.close()}
