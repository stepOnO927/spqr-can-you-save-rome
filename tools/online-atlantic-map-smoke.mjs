import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {newGrandGame} from '../engine.js';

const base=process.env.SPQR_PREVIEW_URL||'https://spqr-independent-preview.vercel.app';
const state=newGrandGame('senate');
const width=Number(process.env.SPQR_ATLANTIC_WIDTH||1440);
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400)missing.push([response.status(),response.url()])});
try{
 await page.addInitScript(value=>{localStorage.setItem('spqr-lang','en');sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:value}))},state);
 await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelector('#status')?.style.display==='none',null,{timeout:60000});
 if(width<=600)await page.locator('#mobile-menu').click();
 await page.locator('#naval').click();
 assert.equal(await page.locator('.sea-zone').count(),15);
 for(const name of ['Bay of Biscay','Iberian Atlantic and Gibraltar'])assert.equal(await page.locator('.sea-zone').filter({hasText:name}).count(),1);
 assert.equal(await page.locator('.physical-label-sea:not([hidden])').count(),0);
 await page.locator('#language').click();
 for(const name of ['比斯开湾','伊比利亚大西洋与直布罗陀海峡'])assert.equal(await page.locator('.sea-zone').filter({hasText:name}).count(),1);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 if(width<=600&&!await page.locator('#map-mode').isVisible())await page.locator('#brief-toggle').click();
 await page.locator('#map-mode').selectOption('political');
 assert.ok(await page.locator('.physical-label-sea:not([hidden])').count()>0);
 assert.deepEqual(errors,[]);
 assert.deepEqual(missing,[]);
 console.log('Hosted maritime atlas displays 15 sea zones, including the Atlantic passage, in English and Chinese with no page or asset errors.');
}finally{await browser.close()}
