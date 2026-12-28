import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import historical from '../historical-territories.js?v=world-main-merge-1';
import {identity} from '../identity.js?v=world-main-merge-1';
const theaters=historical.features.find(f=>f.properties.id==='parthia').properties.regions;
assert.deepEqual(theaters,['parthia','media','hecatompylos','aria','merv']);
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto('http://127.0.0.1:5173/',{waitUntil:'domcontentloaded'});
 async function open(mode){
  await page.evaluate(async ({mode,theaters})=>{
   const {newGame}=await import('/engine.js?v=world-main-merge-1'),s=newGame('caesar');
   for(const id of theaters){
    delete s.controlKnowledge.caesar[id];
    const pending=mode==='future'||mode==='partial'&&id==='merv';
    if(mode!=='unknown')s.controlKnowledge.caesar[id]={owner:'egypt',year:s.year,month:s.month,receivedYear:pending?s.year+1:s.year,receivedMonth:s.month};
   }
   sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state:s}));
  },{mode,theaters});
  await page.reload();
  return page.locator('[data-map-group="'+theaters.join(',')+'"]').getAttribute('fill');
 }
 const unknown=await open('unknown'),future=await open('future'),partial=await open('partial'),delivered=await open('delivered');
 assert.ok(unknown);assert.equal(future,unknown);assert.notEqual(delivered,unknown);
 assert.equal(partial,'url(#mix-parthia)');assert.equal(delivered,identity('egypt').map);assert.deepEqual(errors,[]);
 console.log('Campaign map preserves partial control coloring until all five Parthian reports arrive.');
}finally{await browser.close()}
