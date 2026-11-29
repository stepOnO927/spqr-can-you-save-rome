import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const base=process.env.SPQR_PREVIEW_URL||'https://spqr-independent-preview.vercel.app';
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
try{
 await page.goto(new URL('/',base).href,{waitUntil:'domcontentloaded',timeout:45000});
 await page.locator('#entry-senate').click();
 await page.waitForURL('**/map-lab/',{timeout:45000});
 await page.locator('.grand-site').first().waitFor({timeout:90000});
 await page.locator('#return-campaign').click();
 await page.waitForURL(new URL('/',base).href,{timeout:45000});
 const political=await page.locator('.grand-frontier.outer').count();
 assert.equal(await page.locator('.grand-area').count(),121);
 assert.equal(political,49,'the opening grand map should expose only opposing faction frontiers');
 await page.locator('#terrain-map').click();
 assert.equal(await page.locator('.grand-frontier.outer').count(),political);
 await page.locator('#lang').click();
 assert.equal(await page.locator('.grand-frontier.outer').count(),political);
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.equal(await page.locator('.grand-frontier.outer').count(),political);
 await page.locator('[data-tab="development"]').click();
 await page.locator('[data-dev-branch="material"]').click();
 await page.locator('.dev-reference summary').click();
 assert.match(await page.locator('[data-building-reference="reservoir"]').innerText(),/阿普特拉[\s\S]*希腊化时期[\s\S]*改建/);
 await page.locator('#lang').click();
 await page.locator('.dev-reference summary').click();
 assert.match(await page.locator('[data-building-reference="reservoir"]').innerText(),/Aptera[\s\S]*Hellenistic origins[\s\S]*later alterations/);
 assert.deepEqual(errors,[]);
 assert.deepEqual(missing,[]);
 console.log(JSON.stringify({base,frontiers:political,terrain:true,chinese:true,mobile:true,reservoir:true,errors,missing}));
}finally{await browser.close()}
