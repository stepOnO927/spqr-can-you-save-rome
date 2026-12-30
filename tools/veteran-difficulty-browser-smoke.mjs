import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader'],executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
try{
 await page.route(/^https:\/\/fonts\./,route=>route.abort());
 await page.route('http://spqr.test/**',async route=>{const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));if(!file.startsWith(root+sep))return route.abort();const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'}[extname(file)]||'application/octet-stream';try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}});

 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-overlay').waitFor({state:'visible'});
 assert.match(await page.locator('#difficulty option[value="veteran"]').innerText(),/Veteran: fewer starting resources, 25% more/);
 await page.evaluate(()=>localStorage.setItem('spqr-lang','zh'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#start-overlay').waitFor({state:'visible'});
 assert.match(await page.locator('#difficulty option[value="veteran"]').innerText(),/老兵.*25%/);
 await page.locator('#roman-faction').selectOption('senate');
 await page.locator('#difficulty').selectOption('veteran');
 await page.locator('#start-free').click();
 await page.locator('#save').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 const standard=newGrandGame('senate').factions.senate,veteran=saved.factions.senate;
 assert.equal(saved.difficulty,'veteran');
 assert.equal(veteran.treasury,Math.max(0,standard.treasury-25));
 assert.equal(veteran.food,Math.max(0,standard.food-20));
 assert.equal(veteran.manpower,Math.max(0,standard.manpower-1500));
 assert.equal(veteran.stability,Math.max(0,standard.stability-5));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#load').click();
 await page.locator('#save').click();
 const reloaded=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(reloaded.difficulty,'veteran');
 assert.deepEqual([reloaded.factions.senate.treasury,reloaded.factions.senate.food,reloaded.factions.senate.manpower,reloaded.factions.senate.stability],[veteran.treasury,veteran.food,veteran.manpower,veteran.stability]);
 for(let month=0;month<12;month++)await page.locator('#advance').click();
 await page.locator('#save').click();
 const advanced=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(advanced.year*12+advanced.month,reloaded.year*12+reloaded.month+12);
 assert.equal(advanced.difficulty,'veteran');
 for(const field of ['treasury','food','manpower','stability'])assert.ok(Number.isFinite(advanced.factions.senate[field]),`${field} must remain finite after a year`);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({difficulty:saved.difficulty,treasury:veteran.treasury,food:veteran.food,manpower:veteran.manpower,stability:veteran.stability,language:'zh',reloaded:true,months:12,errors,missing}));
}finally{await browser.close()}
