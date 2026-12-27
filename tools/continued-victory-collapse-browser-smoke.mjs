// Controlled browser route for a victory that is continued and later lost.
// The collapse is staged in a saved game; the ending and rewards use the real monthly turn.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {newGrandGame} from '../engine.js';
import {evaluateAchievements} from '../achievement-system.js';

const root=resolve(import.meta.dirname,'..');
const source=newGrandGame('caesar');
source.year=-48;source.month=3;
source.campaignOutcome={kind:'military',winner:'caesar',loser:'senate',year:-48,month:3,basis:'field-collapse'};
source.victory=true;
evaluateAchievements(source);
assert.equal(source.achievementState.finalized,false);
assert.ok(source.achievementState.completed.victory);

const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(`${response.status()} ${response.url()}`)});
const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-overlay').waitFor({state:'visible'});
 await page.locator('#upload-save-file').setInputFiles({name:'continued-victory.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(source))});
 await page.locator('#start-overlay').waitFor({state:'hidden'});
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 const victory=page.locator('#ending-overlay');
 await victory.locator('#victory-continue').waitFor({state:'visible'});
 assert.match(await victory.innerText(),/Continue ruling without revealing achievements/);
 assert.equal(await victory.locator('.ending-achievements').count(),0);
 assert.equal((await profile())?.coins??150,150);
 await victory.locator('#victory-language').click();
 assert.match(await victory.innerText(),/继续执政不会揭晓成就/);
 await victory.locator('#victory-continue').click();
 assert.equal(await victory.count(),0);
 assert.equal((await profile())?.coins??150,150);
 await page.locator('#save').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.victoryAcknowledged,true);
 assert.equal(saved.achievementState.finalized,false);
 for(const territory of saved.regions)if(territory.owner==='caesar')territory.owner='rebels';
 saved.armies=saved.armies.filter(unit=>unit.owner!=='caesar');
 await page.evaluate(state=>localStorage.setItem('spqr-save-1',JSON.stringify(state)),saved);
 await page.locator('#load').click();
 assert.equal(await victory.count(),0);
 await page.locator('#advance').click();
 await victory.locator('.ending-achievements').waitFor({state:'visible'});
 const zh=await victory.innerText();
 assert.match(zh,/战败/);assert.match(zh,/胜后覆灭/);assert.match(zh,/此前赢得罗马内战/);
 const first=await profile();
 assert.equal(first.archive.length,1);assert.equal(first.archive[0].result,'defeat');
 assert.equal(first.triumphs.length,0);
 assert.ok(first.achievements.some(item=>item.id==='victory'));
 assert.ok(first.coins>150);
 await victory.locator('#ending-language').click();
 assert.match(await victory.innerText(),/Post-victory collapse/);
 assert.match(await victory.innerText(),/won the Roman civil war earlier/);
 assert.doesNotMatch(await victory.innerText(),/Outcome: Military victory/);
 const downloadPromise=page.waitForEvent('download');
 await victory.locator('#ending-download').click();
 const download=await downloadPromise;
 const finalFile=JSON.parse(await readFile(await download.path(),'utf8'));
 const completed=finalFile.campaign;
 assert.equal(completed.achievementState.finalized,true);
 // Reopen the first-run importer after pagehide has saved the old campaign.
 // Keep the actual Legacy profile and all manual slots for the duplicate check.
 await page.addInitScript(()=>{
  localStorage.removeItem('spqr-current-campaign-v1');
  localStorage.removeItem('spqr-onboarded');
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('#start-overlay').waitFor({state:'visible'});
 assert.deepEqual(await profile(),first);
 await page.locator('#upload-save-file').setInputFiles({name:'final-defeat.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(finalFile))});
 await page.locator('#start-overlay').waitFor({state:'hidden'});
 await victory.locator('.ending-achievements').waitFor({state:'visible'});
 assert.equal((await profile()).coins,first.coins,'importing the final save must not mint a second award');
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.locator('#ending-language').click();
 assert.match(await victory.innerText(),/胜后覆灭/);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({winnerEarlier:source.campaignOutcome.winner,finalResult:first.archive[0].result,awards:first.achievements.map(item=>item.id),laurelCoins:first.coins,finalized:completed.achievementState.finalized,bilingual:true,mobile:true,pageErrors:errors.length,missing:missing.length}));
}finally{await browser.close()}
