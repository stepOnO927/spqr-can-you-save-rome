import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const base=process.env.SPQR_URL||'http://127.0.0.1:5173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>{localStorage.setItem('spqr-han-lang','en');Date.now=()=>500});
 await page.goto(base+'/han/',{waitUntil:'domcontentloaded'});
 await page.locator('#factionSelect').selectOption('han');await page.locator('#begin').click();
 await page.locator('#camera').selectOption('han');
 await page.locator('#map g.seat-g[data-region="chu"] circle.seat').click();
 const house=page.locator('.han-princely-kingdom'),official=page.locator('.han-regional-administrator');
 assert.match(await house.innerText(),/Han princely kingdom.*Liu Xiao.*imperial court/s);
 assert.match(await official.innerText(),/Kingdom chancellor/);
 await page.locator('#han-patronize-prince').click();await page.locator('#save').click();
 let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-han-save-browser')));
 assert.equal(saved.princelyKingdoms.chu.householdTreasury,6);
 assert.equal(saved.princelyKingdoms.chu.princeId,'liu-xiao');
 assert.equal(saved.princelyKingdoms.chu.militaryCommand,'imperial');
 assert.equal(await page.locator('#han-patronize-prince').isDisabled(),true);
 await page.locator('#han-royal-relief').click();await page.locator('#save').click();
 saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-han-save-browser')));
 assert.equal(saved.princelyKingdoms.chu.householdTreasury,3);
 assert.ok(saved.regions.find(r=>r.id==='chu').loyalty>62);
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('#load').click();
 await page.locator('#camera').selectOption('han');
 await page.locator('#map g.seat-g[data-region="chu"] circle.seat').click();
 assert.match(await house.innerText(),/Liu Xiao.*Household treasury.*3/s);
 assert.equal(await page.locator('#han-royal-relief').isDisabled(),true);
 assert.deepEqual(errors,[]);
 console.log('Han princely kingdom: named prince, separate chancellor, real court and household spending, saved loyalty and reload.');
}finally{await browser.close()}
