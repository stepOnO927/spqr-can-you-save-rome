// Plays the Curia docket and grain vote through the actual bilingual Legacy UI.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(`${response.status()} ${response.url()}`)});
await page.route('http://spqr.test/**',async route=>{
 const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
 if(!file.startsWith(root+sep)){await route.abort();return}
 const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
 try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
});
const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
try{
 await page.goto('http://spqr.test/legacy/');
 await page.locator('[data-building="curia"]').click();
 assert.equal(await page.locator('[data-select-petition]').count(),7);
 await page.locator('[data-select-petition="grain"]').click();
 assert.equal(await page.locator('.petition h3').textContent(),'A hungry district');
 await page.locator('[data-petition="grain"][data-choice="0"]').click();
 assert.equal((await stored()).decisions[0].id,'grain');
 assert.equal(await page.locator('[data-grain-motion]').count(),3);
 await page.locator('[data-grain-motion="public"]').click();
 const voted=await stored();
 assert.equal(voted.senateVotes.length,1);
 assert.equal(voted.senateVotes[0].passed,true);
 assert.equal(voted.senateVotes[0].coinsClaimed,50);
 assert.equal(await page.locator('[data-grain-motion]').count(),0);
 await page.reload();
 await page.locator('[data-building="curia"]').click();
 assert.match(await page.locator('.senate-vote').textContent(),/Grain motion · recorded/);
 assert.equal((await stored()).coins,voted.coins);
 await page.locator('#nav-lang').click();
 assert.match(await page.locator('.senate-vote').textContent(),/粮食议案 · 已入档/);
 assert.match(await page.locator('.curia-docket h3').textContent(),/待审案卷/);
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.locator('[data-select-petition="villa"]').isVisible(),true);
 await page.locator('[data-select-petition="villa"]').click();
 assert.match(await page.locator('.petition h3').textContent(),/庄园/);
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
 assert.ok(overflow<=2,`390px page overflows by ${overflow}px`);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({result:'passed',vote:voted.senateVotes[0],mobileOverflow:overflow,errors,missing}));
}finally{await browser.close()}
