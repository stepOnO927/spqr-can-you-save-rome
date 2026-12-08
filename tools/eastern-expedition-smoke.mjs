import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto('http://127.0.0.1:5173/map-lab/',{waitUntil:'domcontentloaded'});
 await page.locator('.city-marker').first().waitFor();
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {generateOpeningLocalPolities}=await import('/local-polities.js');
  const {proposeAgreement}=await import('/agreements.js?v=world-main-merge-1');
  const {observeControl}=await import('/control-intelligence.js?v=world-main-merge-1');
  const state=newGame('caesar');state.wars=[];state.difficulty='expert';
  generateOpeningLocalPolities(state,'expert',3);
  const army=state.armies.find(unit=>unit.id==='xiii');army.region='syria';army.move=null;army.provisions=1;
  const home=state.regions.find(region=>region.id==='syria');home.owner='caesar';home.legalSovereign='caesar';home.administrativeStatus='integrated';
  observeControl(state);
  for(const [host,theaters] of [['senate',['anatolia']],['armenia',['armenia']],['parthia',['parthia','media']]]){
   state.relations[['caesar',host].sort().join(':')]=70;
   if(!proposeAgreement(state,'caesar',host,'military_access',{access:{permittedParty:'caesar',permittedTerritories:theaters}}).ok)throw Error(`Treaty setup failed: ${host}`);
  }
  const site=state.regions.find(region=>region.id==='armenia').localEntities.find(entity=>entity.id==='generated:armenia');
  site.access.caesar=state.year*12+state.month+20;
  site.foothold={owner:'caesar',level:1,stockFood:8,project:null};
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('.city-marker').first().waitFor();
 await page.locator('[data-army="xiii"]').first().dispatchEvent('click');
 await page.locator('.route-planner select').selectOption('media');
 await page.getByRole('button',{name:'COMPARE ROUTES'}).click();
 const route=page.locator('.route-choice').filter({has:page.locator('strong', {hasText:'Armenia'})}).first();
 await route.locator('.route-brief summary').click();
 const brief=await route.locator('.route-brief').innerText();
 assert.match(brief,/Armenia.*own depot has food.*current capacity unreported.*depot food 8/s);
 assert.match(brief,/Leg-by-leg ration gap.*first gap is before Asia Minor/s,'the browser explains a real early shortage before the distant depot');
 await route.locator('.route-staging input:not(.route-auto-load)[value="armenia"]').check();
 await route.locator('.route-auto-load[value="armenia"]').check();
 await route.getByRole('button',{name:'START EXPEDITION'}).click();
 await page.locator('#save').click();
 let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.deepEqual(saved.armies.find(unit=>unit.id==='xiii').expedition.stagingStops,['armenia']);
 assert.deepEqual(saved.armies.find(unit=>unit.id==='xiii').expedition.stagingAutoLoad,['armenia']);
 for(let month=0;month<18;month++){
  await page.locator('#advance').click();
  await page.locator('#save').click();
  saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  if(saved.armies.find(unit=>unit.id==='xiii').expedition?.reason==='staging')break;
 }
 const army=saved.armies.find(unit=>unit.id==='xiii');
 const armenia=saved.regions.find(region=>region.id==='armenia');
 const depot=armenia.localEntities.find(entity=>entity.id==='generated:armenia');
 assert.equal(army.region,'armenia');assert.equal(army.expedition.reason,'staging');
 assert.equal(army.provisions,8);assert.equal(depot.foothold.stockFood,0);
 assert.equal(armenia.owner,'armenia');assert.equal(depot.controller,depot.id);
 await page.evaluate(async state=>{
  const {terminateAgreement}=await import('/agreements.js?v=world-main-merge-1');
  const passage=state.agreements.find(item=>item.type==='military_access'&&item.parties.includes('parthia'));
  if(!terminateAgreement(state,passage.id,'parthia',{mutual:true}).ok)throw Error('Passage revocation failed');
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 },saved);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('.city-marker').first().waitFor();
 await page.locator('[data-army="xiii"]').first().dispatchEvent('click');
 await page.getByRole('button',{name:'RECHECK AND RESUME'}).click();
 await page.locator('#save').click();
 const stopped=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
 assert.equal(stopped.armies.find(unit=>unit.id==='xiii').expedition.reason,'permission');
 assert.equal(stopped.armies.find(unit=>unit.id==='xiii').region,'armenia');
 assert.equal(stopped.regions.find(region=>region.id==='armenia').owner,'armenia');
 assert.deepEqual(errors,[]);
 console.log('A Syrian Roman expedition used scoped passage across three courts, paused at a leased Armenian depot, loaded only eight stored food, preserved foreign sovereignty, and stopped when onward passage was revoked in a browser save.');
}finally{await browser.close()}
