import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:1600,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
try{
 await p.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));await p.goto('http://127.0.0.1:5173/',{waitUntil:'domcontentloaded'});
 await p.locator('.setup-advanced').evaluate(el=>el.open=true);await p.locator('#campaign-guide').uncheck();await p.locator('.setup-advanced').evaluate(el=>el.open=true);await p.locator('#faction-choice').selectOption('senate');await p.locator('#scenario-choice').selectOption('ambitious_general');assert.equal(await p.locator('#faction-choice').inputValue(),'senate');assert.equal(await p.locator('#scenario-choice').inputValue(),'ambitious_general');await p.locator('#start-campaign').click();await p.locator('#open-atlas').click();
 const started=Date.now();
 await p.waitForURL('**/map-lab/');
 // The HUD is in the HTML before MapLibre and the campaign handoff are ready.
 await p.waitForFunction(()=>typeof document.querySelector('#save')?.onclick==='function'&&
  document.querySelector('#start-overlay')?.hidden&&!!document.querySelector('#map .city-marker'),
  null,{timeout:60000});
 await p.locator('#spqr-preview-loading').waitFor({state:'hidden',timeout:60000});
 console.log('Portrait map handoff ready for save in %d ms',Date.now()-started);
 await p.locator('#save').click();const campaign=await p.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));assert.equal(campaign.player,'senate');assert.equal(campaign.scenario,'ambitious_general');assert.ok(campaign.armies.find(a=>a.id==='italy')?.characterId);
 await p.locator('[data-army="italy"]').evaluate(el=>el.click());assert.equal(await p.locator('#command-detail .identity-focus-map').count(),1,await p.locator('#command-detail').innerText());await p.getByText('查看指挥官',{exact:true}).click();const img=p.locator('#command-detail img[src*="fictional-varus-128.jpg"]');await img.waitFor();await img.evaluate(async e=>{await e.decode();if(e.naturalWidth!==128)throw Error('portrait did not load')});assert.match(await p.locator('#command-detail').innerText(),/虚构游戏人物/);
 await p.locator('#save').click();await p.locator('#load').click();await p.locator('[data-army="italy"]').evaluate(el=>el.click());await p.getByText('查看指挥官',{exact:true}).click();assert.equal(await p.locator('#command-detail img[src*="fictional-varus-128.jpg"]').count(),1);assert.deepEqual(errors,[]);console.log('Scenario general portrait loads in command view and survives save/load.');
}finally{await b.close()}
