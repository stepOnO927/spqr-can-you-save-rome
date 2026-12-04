// Earn the Palace and Thessaly start without editing Laurels, then issue a real order.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {newGrandGame,tick,upgradeSave,army,region} from '../engine.js';
import {endCampaign} from '../achievement-system.js';
import {loadProfile,recordCampaign,exportProfile} from '../legacy/legacy-core.js';

const root=resolve(import.meta.dirname,'..'),output=resolve(root,'outputs/legacy-earned-thessaly');
await mkdir(output,{recursive:true});
let earned=loadProfile({getItem:()=>null});
const campaigns=[];
for(let run=0;run<8&&earned.coins<2300;run++){
 const campaign=newGrandGame('senate');campaign.seed=14+run;campaign.difficulty='standard';
 const startingSeed=campaign.seed;
 let months=0;while(months<36&&!campaign.achievementState.finalized){tick(campaign);months++}
 if(!campaign.achievementState.finalized)assert.equal(endCampaign(campaign,'retired').ok,true);
 const awards=recordCampaign(earned,campaign),balance=earned.coins;
 assert.ok(awards.length>0);assert.deepEqual(recordCampaign(earned,campaign),[]);assert.equal(earned.coins,balance);
 campaigns.push({seed:startingSeed,months,result:campaign.achievementState.result,earned:awards.length,balance});
 await writeFile(resolve(output,'earned-progress.json'),JSON.stringify({campaigns,coins:earned.coins},null,2));
}
assert.ok(earned.coins>=2300,`Palace and Thessaly require 2300 earned Laurels: ${earned.coins}`);
assert.equal(earned.archive.length,campaigns.length);

const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(`${response.status()} ${response.url()}`)});
await page.route('http://spqr.test/**',async route=>{
 const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
 if(!file.startsWith(root+sep))return route.abort();
 const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
 try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
});
const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
const current=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')));
try{
 await page.goto('http://spqr.test/legacy/',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>localStorage.setItem('spqr-lang','en'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#profile-file').setInputFiles({name:'earned-laurels.json',mimeType:'application/json',buffer:Buffer.from(exportProfile(earned))});
 assert.equal((await profile()).coins,earned.coins);
 await page.locator('#nav-shop').click();
 assert.equal(await page.locator('[data-buy="scenario-pharsalus"]').isEnabled(),false,'Thessaly must require the Palace');
 await page.locator('[data-buy="palace"]').click();
 assert.ok((await profile()).buildings.includes('palace'));
 assert.equal(await page.locator('[data-buy="scenario-pharsalus"]').isEnabled(),true);
 await page.locator('[data-buy="scenario-pharsalus"]').click();
 const bought=await profile();
 assert.equal(bought.coins,earned.coins-2300);
 assert.ok(bought.purchases.includes('scenario-pharsalus'));
 await page.reload({waitUntil:'domcontentloaded'});
 assert.equal((await profile()).coins,bought.coins);
 await page.locator('#nav-city').click();
 await page.locator('[data-building="palace"]').click();
 await page.locator('[data-scenario="scenario-pharsalus"]').click();
 await page.waitForURL('**/map-lab/');
 await page.locator('.grand-site').first().waitFor();
 assert.match(await page.locator('.brief h1').innerText(),/Thessaly campaign/);
 await page.locator('#language').click();
 assert.match(await page.locator('.brief h1').innerText(),/色萨利战役/);
 await page.locator('#return-campaign').click();
 await page.waitForURL('http://spqr.test/');
 const opening=upgradeSave(await current());
 assert.equal(opening.legacyScenario,'scenario-pharsalus');
 assert.equal(opening.player,'caesar');assert.equal(opening.year,-48);assert.equal(opening.month,6);
 assert.equal(region(opening,army(opening,'xiii').region).site[0],'Apollonia');
 assert.equal(region(opening,army(opening,'pompey').region).site[0],'Larissa');
 assert.match(await page.locator('.campaign-name b').innerText(),/色萨利战役/);
 await page.locator('[data-army="xiii"]').first().click({force:true});
 await page.locator('#order').click();
 await page.locator('#march-destination').selectOption('epirus');
 assert.match(await page.locator('.march-review').innerText(),/战前情报|Pre-battle intelligence/);
 await page.locator('[data-review="scouts"]').click();
 const scouting=await current();
 assert.ok(scouting.armies.find(unit=>unit.id==='xiii').reconPending,'the Thessaly field army must actually send scouts');
 await page.locator('#step').click();
 const reported=await current();
 assert.ok(reported.militaryRecon.some(report=>report.armyId==='xiii'&&report.regionId==='epirus'));
 await page.locator('#new').click();
 page.once('dialog',dialog=>dialog.accept('1'));
 await page.locator('.setup-saves [data-slot="save"]').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.legacyScenario,'scenario-pharsalus');assert.equal(saved.month,7);
 await page.locator('#step').click();
 assert.equal((await current()).month,8,'the live scenario must advance beyond the manual save');
 await page.reload({waitUntil:'domcontentloaded'});
 page.once('dialog',dialog=>dialog.accept('1'));
 await page.locator('#entry-load').click();
 assert.equal((await current()).legacyScenario,'scenario-pharsalus');
 assert.equal((await current()).month,7);
 assert.equal((await profile()).coins,bought.coins,'campaign reload must not repay the scenario');
 const battlesBefore=(await current()).battles?.length||0;
 await page.locator('[data-army="xiii"]').first().click({force:true});
 await page.locator('#order').click();
 await page.locator('#march-destination').selectOption('epirus');
 await page.locator('[data-review="attack"]').click();
 await page.locator('#step').click();
 const firstMarchMonth=await current();
 await writeFile(resolve(output,'first-march-month.json'),JSON.stringify({date:[firstMarchMonth.year,firstMarchMonth.month],xiii:firstMarchMonth.armies.find(unit=>unit.id==='xiii'),battles:firstMarchMonth.battles?.length||0,latestLog:firstMarchMonth.log?.slice(-5)},null,2));
 let advancedMonths=1,settlementsDeclined=0;
 const clearOffer=async()=>{if(await page.locator('#settlement-decline').count()){await page.locator('#settlement-decline').click();settlementsDeclined++}};
 await clearOffer();
 const route=[];
 for(const destination of ['t080','t079','t085']){
  if((await current()).achievementState.finalized)break;
  const before=await current(),unit=before.armies.find(item=>item.id==='xiii');
  if(!unit?.men)break;
  await page.locator('[data-army="xiii"]').first().click({force:true});
  await page.locator('#order').click();
  await page.locator('#march-destination').selectOption(destination);
  if(await page.locator('[data-review="attack"]').count())await page.locator('[data-review="attack"]').click();
  let arrived=false;
  for(let travel=0;travel<4&&advancedMonths<12;travel++){
   await page.locator('#step').click();advancedMonths++;
   await clearOffer();
   const after=await current();
   if(after.armies.find(item=>item.id==='xiii')?.region===destination){arrived=true;break}
   if(after.achievementState.finalized)break;
  }
  route.push({destination,arrived,date:[(await current()).year,(await current()).month],battles:(await current()).battles?.length||0});
  if(!arrived)break;
 }
 while(advancedMonths<12&&!(await current()).achievementState.finalized){await clearOffer();await page.locator('#step').click();advancedMonths++}
 await clearOffer();
 const continued=await current();
 assert.equal(continued.legacyScenario,'scenario-pharsalus');
 assert.ok(route.length>0,'the Thessaly player should be able to issue a second field order');
 assert.ok((continued.battles?.length||0)>0,'the year-long Thessaly route should include real combat');
 assert.equal((await profile()).coins,bought.coins,'unfinished scenario must not generate a second purchase reward');
 const audit={campaigns,earnedLaurels:earned.coins,palaceCost:1200,scenarioCost:1100,remainingLaurels:bought.coins,opening:[opening.year,opening.month],scoutReports:reported.militaryRecon.length,loadedMonth:saved.month,monthsAfterAttack:advancedMonths,route,settlementsDeclined,battles:(continued.battles||[]).map(battle=>({date:[battle.year,battle.month],region:battle.region,attacker:battle.attacker.owner,defender:battle.defender.owner,attackerWins:battle.attackerWins,lossA:battle.lossA,lossD:battle.lossD})),xiii:continued.armies.find(unit=>unit.id==='xiii'),pompey:continued.armies.find(unit=>unit.id==='pompey'),target:continued.regions.find(site=>site.id==='t080'),result:continued.achievementState.result,errors,missing};
 await writeFile(resolve(output,'campaign-audit.json'),JSON.stringify(audit,null,2));
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.screenshot({path:resolve(output,'thessaly-chinese-mobile.png')});
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({campaigns:campaigns.length,earnedLaurels:earned.coins,palaceCost:1200,scenarioCost:1100,remainingLaurels:bought.coins,opening:[opening.year,opening.month],scoutReports:reported.militaryRecon.length,loadedMonth:saved.month,monthsAfterAttack:advancedMonths,route,settlementsDeclined,battles:continued.battles?.length||0,result:continued.achievementState.result,errors,missing}));
}finally{await browser.close()}
