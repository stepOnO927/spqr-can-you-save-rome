import {chromium} from 'playwright';
import {mkdirSync,appendFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const n=Number(process.argv[2]);
const [width,height,style,targets]=[
 [1920,1080,'rush',['italiaN','roma','picenum','italiaS','illyricum']],
 [1366,768,'consolidate',['hispaniaN','italiaN','picenum','roma']],
 [1280,720,'fallback',['cisalpine','narbo','italiaN','roma']],
 [390,844,'defend',['italiaN','cisalpine','narbo']],
 [844,390,'overseas',['italiaS','epirus','illyricum','cisalpine','narbo']],
 [1920,1080,'attack',['cisalpine','narbo','italiaN']]
][n];
const actor=n<3?'caesar':'senate',difficulty=n%3===2?'hard':'standard';
const browser=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width,height},isMobile:width<900,hasTouch:width<900});
page.setDefaultTimeout(8000);
const errors=[];
page.on('pageerror',err=>{errors.push(err.message);console.error(err)});
mkdirSync('war-ui',{recursive:true});
let month=0;
const snap=key=>page.screenshot({path:'war-ui/'+style+'-'+month+'-'+key+'.png'});
const entry=(...parts)=>{console.log('CAMPAIGN',month,...parts);appendFileSync('war-ui/chronicle.jsonl',JSON.stringify([month,...parts])+'\n')};
const el=k=>page.locator(k).first(),exists=k=>el(k).isVisible(),click=k=>el(k).click();
async function service(order){
 await click('#field-service');
 await el('.front-service[open]').waitFor();
 if(month===0)await snap('service');
 if(await exists('[data-cmd=yes]'))await click('[data-cmd=yes]');
 if(await exists('[data-cmd='+order+']')){
  await click('[data-cmd='+order+']');
  entry(order,await el('.front-service [role=status]').innerText());
 }
 await click('.front-service [data-close]');
 await el('.front-service').waitFor({state:'detached'});
}
async function march(){
 await click('[data-tab=military]');
 const buttons=page.locator('.army-list [data-dispatch]');
 const ids=await buttons.evaluateAll(nodes=>nodes.map(b=>b.dataset.dispatch));
 for(const id of ids){
  if(n===3&&id==='pompey'||n===2&&month<8||n===1&&month<4)continue;
  await click('.army-list [data-dispatch="'+id+'"]');
  if(n===0||n===5)await el('#march-pace').selectOption('forced');
  const choices=await page.locator('#march-destination option:enabled').evaluateAll(nodes=>nodes.map(o=>o.value).filter(Boolean));
  const target=targets.find(k=>choices.includes(k));
  if(target){
   await el('#march-destination').selectOption(target);
   await click('[data-doctrine='+(n===0||n===5?'charge':n===2?'reserve':'cover')+']');
   if(month<3)await snap('orders');
   entry(id,target,await el('.field-orders').innerText());
   await click('#confirm-column');return;
  }
  await click('#cancel-march');await click('[data-tab=military]');
 }
 await click('[data-tab=map]');
 if(await exists('#close-panel'))await click('#close-panel');
}
try{
 await page.goto('http://127.0.0.1:5173/');
 await el('#faction-choice').selectOption(actor);
 await el('#campaign-difficulty').selectOption(difficulty);
 if(!await exists('#campaign-guide'))await click('.setup-advanced summary');
 await el('#campaign-guide').uncheck();
 await click('#start-campaign');
 entry(style,actor,difficulty,width,height);
 let last='';
 for(;month<480&&!await exists('#review-outcome');month++){
  if(month%6===0)await snap('campaign');
  if(await exists('#field-service')&&(month%6===0||(await el('#field-service').innerText()).includes('◆')))
   await service(month===0?['draft','depot','guard','guard','train','draft'][n]:month%12?'exchange':'draft');
  if(month<4||month%3===0)await march();
  const before=await el('.map-toolbar h2').innerText();
  await click('#step');
  const date=await el('.map-toolbar h2').innerText();assert.notEqual(date,before);
  entry(date,await el('.victory-progress').innerText());
  if(await exists('#review-battle')){
   await click('#review-battle');
   const battle=await el('.campaign-dialog[open]').innerText();
   if(battle!==last){entry('battle',battle);last=battle;await snap('battle')}
   await click('[data-dismiss]');
  }
 }
 assert.ok(await exists('#review-outcome'),'campaign unresolved after 480 months');
 entry('OUTCOME',await el('.victory-progress').innerText());
 await snap('end');await click('#review-outcome');await snap('legacy');
 assert.deepEqual(errors,[]);
}catch(e){await snap('failure');entry('failure',String(e),(await page.locator('body').innerText()).slice(0,1300));throw e}
finally{await browser.close()}
