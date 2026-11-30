// Import a real long-campaign collapse after an earlier civil-war victory.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const saved=await readFile(resolve(root,process.env.SPQR_COLLAPSE_SAVE||'outputs/collapse-404-save.json'));
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
if(base==='http://spqr.test')await page.route(`${base}/**`,async route=>{
 const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
 if(!file.startsWith(root+sep))return route.abort();
 const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}[extname(file)]||'application/octet-stream';
 try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
});
try{
 await page.goto(base,{waitUntil:'domcontentloaded'});
 await page.locator('#entry-file').setInputFiles({name:'caesar-collapse.json',mimeType:'application/json',buffer:saved});
 await page.locator('.campaign-ending:not(.victory-choice)').waitFor();
 const english=await page.locator('.campaign-ending').innerText();
 assert.match(english,/Defeat/);assert.match(english,/Post-victory collapse/);
 assert.match(english,/won the Roman civil war earlier/);assert.match(english,/Roman civil war: Caesar prevailed/);
 assert.doesNotMatch(english,/Outcome: Military victory/);
 const profile=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
 assert.equal(profile.archive[0].result,'defeat');
 assert.equal(profile.triumphs.length,0);
 assert.ok(profile.achievements.some(achievement=>achievement.id==='victory'&&achievement.claimed));
 const coins=profile.coins;
 await page.locator('#ending-language').click();
 const chinese=await page.locator('.campaign-ending').innerText();
 assert.match(chinese,/战败/);assert.match(chinese,/胜后覆灭/);assert.match(chinese,/此前赢得罗马内战/);
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#ending-download').click()]);
 assert.match(download.suggestedFilename(),/spqr-43bce-01-caesar\.json/);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#entry-file').setInputFiles({name:'caesar-collapse-final.json',mimeType:'application/json',buffer:await readFile(await download.path())});
 await page.locator('.campaign-ending:not(.victory-choice)').waitFor();
 const reloaded=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
 assert.equal(reloaded.coins,coins);assert.equal(reloaded.archive.length,1);assert.equal(reloaded.triumphs.length,0);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({ending:'post-victory defeat',languages:['en','zh'],mobile:true,coins,rewardClaims:reloaded.achievements.filter(a=>a.id==='victory').length,archive:reloaded.archive[0].result,errors,missing}));
}finally{await browser.close()}
