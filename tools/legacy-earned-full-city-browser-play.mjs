// Grow all twelve visible city sites from distinct completed campaigns.
// No Laurel balance is injected or edited; only campaign milestones, two
// Curia petitions and automatically earned Museum milestones fund the shop.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {newGrandGame,tick} from '../engine.js';
import {endCampaign} from '../achievement-system.js';
import {loadProfile,recordCampaign,exportProfile,BUILDINGS} from '../legacy/legacy-core.js';

const root=resolve(import.meta.dirname,'..'),base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const hosted=base!=='http://spqr.test';
let earned=loadProfile({getItem:()=>null}),months=0;
for(let run=0;run<10;run++){
 const campaign=newGrandGame('senate');campaign.seed=14+run;campaign.difficulty='standard';
 for(let elapsed=0;elapsed<36&&!campaign.achievementState.finalized;elapsed++){tick(campaign);months++}
 if(!campaign.achievementState.finalized)assert.equal(endCampaign(campaign,'retired').ok,true);
 const awards=recordCampaign(earned,campaign);assert.ok(awards.length>0);
 const balance=earned.coins;assert.deepEqual(recordCampaign(earned,campaign),[]);assert.equal(earned.coins,balance);
}
assert.equal(earned.archive.length,10);assert.equal(months,360);
assert.equal(earned.coins,4350);
assert.equal(earned.buildings.length,3);
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
try{
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{
   let body=await readFile(file);
   if(pathname==='/legacy/race.js'){
    const source=body.toString(),needle='return {stop:cleanup,setPaused,';
    assert.ok(source.includes(needle),'race control must be observable during the earned-profile browser test');
    body=Buffer.from(source.replace(needle,'return globalThis.__spqrRace={stop:cleanup,setPaused,'));
   }
   await route.fulfill({status:200,contentType:mime,body});
  }catch(error){if(error.code!=='ENOENT')throw error;await route.fulfill({status:404,body:'Not found'})}
 });
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(new URL('/legacy/',base).href,{waitUntil:'domcontentloaded',timeout:60000});
 await page.locator('#profile-file').setInputFiles({name:'earned-ten-campaigns.json',mimeType:'application/json',buffer:Buffer.from(exportProfile(earned))});
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1'))?.archive?.length===10);
 assert.equal((await profile()).coins,4350);
 assert.equal((await profile()).archive.length,10);
 assert.equal(await page.locator('.city-building.built').count(),3);
 await page.locator('[data-building="curia"]').click();
 await page.locator('[data-petition="doorway"][data-choice="0"]').click();
 await page.locator('[data-petition="grain"][data-choice="0"]').click();
 assert.equal((await profile()).coins,4490);
 await page.locator('#nav-shop').click();
 const order=['camp','museum','temple','circus','library','harbor','court','intelligence','palace'];
 for(const id of order){
  assert.ok(await page.locator(`[data-buy="${id}"]`).isEnabled(),`earned Laurel balance must open ${id}`);
  await page.locator(`[data-buy="${id}"]`).click();
  assert.ok((await profile()).buildings.includes(id));
 }
 const grown=await profile();
 assert.equal(grown.buildings.length,12);assert.equal(grown.coins,15);
 assert.deepEqual(grown.rewards.filter(key=>key.startsWith('museum:')).sort(),['museum:halls-3','museum:objects-3','museum:objects-6']);
 assert.equal(grown.rewards.filter(key=>key.startsWith('petition:')).length,2);
 await page.locator('#nav-city').click();
 assert.equal(await page.locator('.city-building.built').count(),12);
 for(const id of Object.keys(BUILDINGS)){
  await page.locator(`[data-building="${id}"]`).click();
  assert.ok(await page.locator('.hub-panel').innerText(),`${id} must open a live panel`);
  await page.locator('#back-city').click();
 }
 await page.locator('[data-building="camp"]').click();
 await page.locator('[data-drill-start]').click();
 for(let stage=0;stage<3;stage++)await page.locator('[data-drill-choice="0"]').click();
 assert.equal((await profile()).campDrill.score,6);
 await page.locator('#back-city').click();
 await page.locator('[data-building="library"]').click();
 await page.locator('[data-library-start]').click();
 for(const answer of [1,0,2])await page.locator(`[data-library-answer="${answer}"]`).click();
 assert.equal((await profile()).libraryInquiry.score,6);
 await page.locator('#back-city').click();
 await page.locator('[data-building="temple"]').click();
 await page.locator('[data-festival-plan="modest"]').click();
 await page.locator('[data-festival-counsel="consult"]').click();
 await page.locator('[data-festival-priority="provisions"]').click();
 assert.equal((await profile()).templeFestival.status,'complete');
 await page.locator('#back-city').click();
 await page.locator('[data-building="court"]').click();
 await page.locator('[data-boundary="begin"][data-source="registry"]').click();
 await page.locator('[data-boundary="corroborate"]').click();
 await page.locator('[data-boundary="close"][data-verdict="provisional"]').click();
 assert.equal((await profile()).legalCases[0].status,'closed');
 await page.locator('#back-city').click();
 await page.locator('[data-building="intelligence"]').click();
 await page.locator('[data-intel="fresh"]').click();
 await page.locator('[data-dossier="begin"][data-route="registry"]').click();
 await page.locator('[data-dossier="corroborate"]').click();
 await page.locator('[data-dossier="close"][data-verdict="audit"]').click();
 assert.equal((await profile()).intelligenceDossiers[0].status,'closed');
 await page.locator('#back-city').click();
 await page.locator('[data-building="palace"]').click();
 await page.locator('[data-council="convene"][data-audience="provinces"]').click();
 await page.locator('[data-council="draft"][data-charter="election"]').click();
 await page.locator('[data-council="settle"][data-response="oversight"]').click();
 assert.equal((await profile()).palaceCouncils[0].status,'settled');
 await page.locator('#back-city').click();
 await page.locator('[data-building="harbor"]').click();
 await page.locator('[data-merchant-report="tyre"]').click();
 await page.locator('[data-trade]').click();
 await page.locator('[data-merchant-report="alexandria"]').click();
 await page.locator('[data-harbor-event="audit"]').click();
 assert.ok((await profile()).collectibles.includes('purple-cloth'));
 await page.locator('#back-city').click();
 await page.locator('[data-building="museum"]').click();
 await page.locator('[data-feature="captured-standard"]').click();
 assert.deepEqual((await profile()).featuredArtifacts,['captured-standard']);
 await page.locator('#back-city').click();
 await page.locator('[data-building="circus"]').click();
 const beforeRace=(await profile()).coins;
 await page.locator('#race-start').click();
 let race={favor:null};
 if(!hosted){
 race=await page.evaluate(async()=>{
  const racer=globalThis.__spqrRace;
  if(!racer)throw Error('The earned-profile Circus did not start a real race');
  racer.control('ArrowUp',true);
  let right=false,left=false;
  const started=performance.now();
  while(!racer.ended&&performance.now()-started<55000){
   const s=racer.snapshot(),theta=Math.atan2((s.y-215)/145,(s.x-380)/260),next=theta+.22;
   const desired=Math.atan2(215+145*Math.sin(next)-s.y,380+260*Math.cos(next)-s.x);
   let difference=desired-s.heading;
   while(difference>Math.PI)difference-=Math.PI*2;
   while(difference<-Math.PI)difference+=Math.PI*2;
   const turnRight=difference>.045,turnLeft=difference<-.045;
   if(turnRight!==right){racer.control('ArrowRight',turnRight);right=turnRight}
   if(turnLeft!==left){racer.control('ArrowLeft',turnLeft);left=turnLeft}
   await new Promise(requestAnimationFrame);
  }
  racer.control('ArrowUp',false);
  return {ended:racer.ended,...racer.snapshot()};
 });
 assert.ok(race.ended,`earned-profile Circus race did not finish: ${JSON.stringify(race)}`);
 const results=await page.locator('#race-result').innerText();
 const podium=results.match(/^Place ([1-4])\/5 · \+(\d+) Laurels/);
 assert.ok(podium,results);
 const finishers=await page.locator('#race-result li').allTextContents();
 assert.equal(finishers.length,5);
 assert.match(finishers[Number(podium[1])-1],/\(you\)/);
 assert.match(results,/Last driver .+ is condemned and led away/);
 const raceProfile=await profile();
 assert.equal(raceProfile.race.runs,1);
 assert.equal(raceProfile.coins-beforeRace,Number(podium[2]));
 assert.ok(raceProfile.coins>beforeRace,'the finished race must award earned Laurels');
 assert.equal(raceProfile.rewards.filter(key=>key.startsWith('race:')).length,1);
 }else assert.equal((await profile()).race.runs,0,'hosted route opens the real race without test-only steering');
 const activityBalance=(await profile()).coins;
 assert.ok(activityBalance>15,'earned activities should fund later city visits');
 await page.reload({waitUntil:'domcontentloaded'});
 assert.equal((await profile()).coins,activityBalance);
 assert.equal((await profile()).buildings.length,12);
 await page.locator('#nav-lang').click();
 await page.setViewportSize({width:390,height:844});
 await page.locator('#nav-city').click();
 assert.equal(await page.locator('.city-building.built').count(),12);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 const download=page.waitForEvent('download');await page.locator('#profile-export').click();
 const exported=JSON.parse(await readFile(await (await download).path()));
 await page.locator('#profile-file').setInputFiles({name:'earned-round-trip.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(exported))});
 const restored=await profile();
 assert.equal(restored.coins,activityBalance);assert.equal(restored.buildings.length,12);assert.equal(restored.archive.length,10);
 assert.deepEqual(restored.rewards.filter(key=>key.startsWith('museum:')).sort(),['museum:halls-3','museum:halls-5','museum:objects-3','museum:objects-6']);
 assert.equal(restored.rewards.filter(key=>key==='dossier:harbor-seal').length,1);
 assert.equal(restored.rewards.filter(key=>key==='legal:tiber-boundary').length,1);
 assert.equal(restored.race.runs,hosted?0:1);assert.equal(restored.rewards.filter(key=>key.startsWith('race:')).length,hosted?0:1);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({campaigns:10,months,earnedLaurels:4350,buildings:restored.buildings.length,afterPurchases:15,afterActivities:restored.coins,raceRuns:restored.race.runs,raceFavor:race.favor,language:'zh',errors,missing}));
}finally{await browser.close()}
