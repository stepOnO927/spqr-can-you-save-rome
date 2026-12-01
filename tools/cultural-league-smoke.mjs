import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
const base=`http://127.0.0.1:${process.env.SPQR_SMOKE_PORT||5173}`;
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1'),s=newGame('egypt');
  for(const id of ['galatia','bosporus']){
   s.relations[['egypt',id].sort().join(':')]=80;
   s.world.diplomaticKnowledge.egypt||={};
   s.world.diplomaticKnowledge.egypt[`contact:${id}`]={id:`contact:${id}`,kind:'agreement',status:'active',parties:['egypt',id],year:s.year,month:s.month};
  }
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
 });
 await page.reload();await page.locator('[data-tab="government"]').click();
 await page.locator('#cultural-first').selectOption('galatia');await page.locator('#cultural-second').selectOption('bosporus');
 assert.equal(await page.locator('#cultural-tradition').inputValue(),'greek');
 await page.locator('#cultural-name').fill('Aegean Civic League');await page.locator('#cultural-propose').click();
 assert.match(await page.locator('#cultural-propose').locator('..').innerText(),/Aegean Civic League.*等待回信/);
 await page.locator('#new').click();await page.locator('[data-slot="save"]').click();
 const pending=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(pending.world.culturalLeagueOffers[0].status,'pending');assert.equal(pending.world.culturalLeagues.length,0);
 await page.evaluate(async()=>{
  const {advanceCulturalLeagueOffers,advanceCulturalLeagues}=await import('/cultural-leagues.js');
  const s=JSON.parse(localStorage.getItem('spqr-save-1'));
  for(let i=0;i<4;i++){s.month++;advanceCulturalLeagueOffers(s,()=>.5)}
  if(s.world.culturalLeagues.length!==1)throw Error('Cultural charter did not form');
  s.month=6;advanceCulturalLeagues(s);
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:s}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof document.querySelector('#map-mode')?.onchange==='function');
 await page.locator('#map-mode').selectOption('organization');
 assert.match(await page.locator('#map-mode-details').innerText(),/Aegean Civic League/);
 assert.match(await page.locator('#map-mode-details').innerText(),/文化共同体/);
 assert.match(await page.locator('#map-mode-details').innerText(),/公库/);
 await page.locator('#save').click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(saved.world.culturalLeagues[0].exchanges.length,1);
 assert.equal(saved.world.culturalLeagues[0].parties.length,3);
 await page.locator('#map-mode-details button').filter({hasText:'退出文化同盟'}).click();
 assert.doesNotMatch(await page.locator('#map-mode-details').innerText(),/Aegean Civic League/);
 assert.equal(errors.length,0,errors.join('\n'));
 console.log('Cultural league: campaign invitation, save, formation, dues, map and withdrawal passed');
}finally{await browser.close()}
