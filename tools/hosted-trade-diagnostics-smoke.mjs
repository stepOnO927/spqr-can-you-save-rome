// Hosted UI check: import a saved trade status fixture, then verify both translations.
// The actual reason calculation is covered by test/naval.test.js.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {newGrandGame} from '../engine.js';

const base=process.env.SPQR_PREVIEW_URL||'https://spqr-independent-preview.vercel.app';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host===new URL(base).host)missing.push(`${response.status()} ${response.url()}`)});
try{
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded',timeout:30000});
 await page.locator('#start-free').click();await page.locator('.maplibregl-canvas').waitFor();
 const state=newGrandGame('senate'),route=state.naval.routes.find(r=>r.id==='eastern-stone');
 route.last={year:state.year,month:state.month,buyer:'caesar',seller:'senate',reason:'destination-full',security:100,unitPrice:3,amount:0,paid:0};
 state.naval.marketSupport={t016:[{good:'oil',amount:2,until:state.year*12+state.month+24}]};
 await page.locator('#upload-save-file').setInputFiles({name:'trade-diagnostic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(state))});
 await page.locator('#naval').click();await page.locator('[data-naval-tab="trade"]').click();
 const english=await page.locator('.naval-content').innerText();assert.match(english,/Destination storage is full/);assert.match(english,/Recorded temporary civic lift from this imported good \+2/);assert.match(english,/Earliest lot expires in 24 month/);
 await page.locator('#language').click();const chinese=await page.locator('.naval-content').innerText();assert.match(chinese,/目的港仓容已满/);assert.match(chinese,/临时满意度收益 \+2/);assert.match(chinese,/24 个月后到期/);
 const ai=await page.evaluate(async()=>{
  const {newGrandGame}=await import('../engine.js?v=299'),{advanceNaval}=await import('../naval.js?v=107');
  const game=newGrandGame('parthia');game.naval.pirates=[];game.wars=[];
  for(const route of game.naval.routes)route.pausedBy=[game.regions.find(region=>region.id===route.from).owner];
  const fleet=game.naval.fleets.find(candidate=>candidate.id==='market-africa');game.factions.senate.treasury=0;
  advanceNaval(game);const stayedActive=!fleet.reserve;
  fleet.reserve=true;advanceNaval(game);const oldSaveRecovered=!fleet.reserve;
  const route=game.naval.routes.find(candidate=>candidate.id==='african-oil');route.pausedBy=[];game.month++;advanceNaval(game);
  return {stayedActive,oldSaveRecovered,departed:route.last.reason==='enroute'&&game.naval.voyages.some(voyage=>voyage.routeId===route.id)};
 });
 assert.deepEqual(ai,{stayedActive:true,oldSaveRecovered:true,departed:true});
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({base,english:true,chinese:true,ai,errors,missing}));
}finally{await browser.close()}
