import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const browser=await chromium.launch({headless:true});
try{
 const context=await browser.newContext({acceptDownloads:true}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto((process.env.SPQR_TEST_URL||'http://127.0.0.1:5173')+'/inspector.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>localStorage.setItem('spqr-save-1','inspector-must-not-touch-this'));
 await page.locator('#shortcuts [data-select="economy"]').click();
 await page.locator('#run:not([disabled])').waitFor({timeout:120000});
 assert.equal(await page.locator('.result').count(),1);
 assert.ok((await page.locator('.result').textContent()).includes('Economy'));
 await page.locator('#shortcuts [data-select="all"]').click();
 await page.locator('#run:not([disabled])').waitFor({timeout:120000});
 assert.equal(await page.locator('.result').count(),11);
 assert.equal(await page.locator('.result .status.FAIL').count(),0,await page.locator('#results').textContent());
 assert.equal(await page.locator('.result .status.BLOCKED').count(),0);
 assert.equal(await page.evaluate(()=>localStorage.getItem('spqr-save-1')),'inspector-must-not-touch-this');
 const promise=page.waitForEvent('download');
 await page.locator('#export').click();
 const download=await promise,report=JSON.parse(await readFile(await download.path(),'utf8'));
 assert.equal(report.schema,'spqr-inspector-v1');
 assert.equal(report.results.length,11);
 const evidence=Object.fromEntries(report.results.map(row=>[row.id,row.evidence]));
 assert.equal(evidence.military.outcomes.occupation.sovereign,'chalcis');
 assert.deepEqual(evidence.military.outcomes.dispatches.map(d=>d.victor),['caesar','senate']);
 assert.equal(evidence.government.transitions.consuls.length,2);
 assert.equal(evidence.economy.production.food,2);
 assert.equal(evidence.economy.production.shipment,'delivered');
 assert.equal(evidence.han.appointment.office,'dasinong');
 await page.locator('#language').click();
 assert.match(await page.locator('#results').textContent(),/粮仓产粮/);
 assert.equal(await page.evaluate(()=>localStorage.getItem('spqr-save-1')),'inspector-must-not-touch-this');
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({categories:report.results.map(x=>({id:x.id,status:x.status})),saveUntouched:true}));
 await context.close();
}finally{await browser.close()}
