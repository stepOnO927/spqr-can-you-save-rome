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
const browser=await chromium.launch({args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',isMobile:width<900,hasTouch:width<900});
page.setDefaultTimeout(8000);
const errors=[];
page.on('pageerror',err=>{errors.push(err.message);console.error(err)});
mkdirSync('war-ui',{recursive:true});
let month=0;
const shots=[];
async function snap(key){
 const path='war-ui/'+style+'-'+month+'-'+key+'.png';
 try{
  await page.screenshot({animations:'disabled',scale:'css',path});
  shots.push(key);
 }catch(err){
  entry('screenshot-error',key,String(err));
  errors.push(String(err)); // Keep playing to capture the outcome. Fail at the end.
 }
}
const entry=(...parts)=>{console.log('CAMPAIGN',month,...parts);appendFileSync('war-ui/chronicle.jsonl',JSON.stringify([month,...parts])+'\n')};
const el=k=>page.locator(k).first(),exists=k=>el(k).isVisible(),click=k=>el(k).click();
let front=[],home=[];
const lastOrders=new Map(),regroup=new Map(),failedAssaults=new Map();
let highSince=-12;
let mostRecent;
const roads='gaul-narbo narbo-cisalpine narbo-hispaniaN hispaniaN-hispaniaS hispaniaS-africa africa-sicilia sicilia-italiaS italiaS-roma italiaS-epirus italiaS-illyricum epirus-illyricum epirus-achaia achaia-anatolia anatolia-syria roma-italiaN roma-picenum picenum-italiaN italiaN-cisalpine'.split(' ').map(x=>x.split('-'));
function nextRoad(choices){
 // If the capital is reported lost, prefer a direct counterattack to
 // rotating through distant fronts. Retain the original opening plan.
 if(month>=12&&front.includes('roma')&&choices.includes('roma'))return 'roma';
 const queue=[...new Set([...targets.filter(k=>front.includes(k)),...front])];
 for(const k of queue){
  if(choices.includes(k))return k;
  for(const link of roads)if(link.includes(k))for(const to of link)if(!queue.includes(to)&&home.includes(to))queue.push(to);
 }
}
async function service(order){
 await click('#field-service');
 await el('.front-service[open]').waitFor();
 if(month===0)await snap('service');
 await click('.front-service details[data-levies] > summary');
 await el('.front-service details[data-levies][open][data-ready]').waitFor({state:'visible'});
 front=await page.locator('[data-reported]').evaluateAll(nodes=>nodes.map(b=>b.dataset.reported));
 home=await page.locator('[data-cmd^="levy-"]').evaluateAll(nodes=>nodes.map(b=>b.dataset.cmd.slice(5)));
 const budget=async()=>el('[data-cash]').evaluate(p=>[Number(p.dataset.cash),Number(p.dataset.granary)]);
 const net=Number(await el('[data-net]').getAttribute('data-net'));
 const [openingGold,openingFood]=await budget();
 assert.ok([openingGold,openingFood,net].every(Number.isFinite),'Invalid treasury / provisions forecast');
 entry('opening budget',{openingGold,openingFood,net});
 if(openingGold>=40&&openingFood>=22&&await exists('[data-cmd=govern-roma]')){
  await click('[data-cmd=govern-roma]');entry('administer Rome',await el('.front-service [role=status]').innerText());
 }
 if(actor==='caesar'&&openingGold<32&&net<0&&month-highSince>=12&&await exists('[data-cmd=warTax]')){
  await click('[data-cmd=warTax]');highSince=month;entry('temporary tax',net)
 }else if((month-highSince>=4||openingGold>=48)&&await exists('[data-cmd=standardTax]')){
  await click('[data-cmd=standardTax]');entry('normal tax',net);
 }
 const [cash,food]=await budget();
 entry('ledger',cash,food,await page.locator('.front-service select option').allTextContents());
 if(cash<12&&food>=18&&await exists('[data-cmd=bonds]')){await click('[data-cmd=bonds]');entry('bonds',await el('.front-service [role=status]').innerText())}
 if(food<22&&cash>=12&&await exists('[data-cmd=grain]')){await click('[data-cmd=grain]');entry('buy grain',await el('.front-service [role=status]').innerText())}
 if((month>0&&month%6===0||month===0&&[1,2].includes(n))&&await page.locator('.front-service select option').count()<(actor==='caesar'?3:5)){
  const ready=await page.locator('[data-after-gold]:enabled:not([data-shared])').evaluateAll(nodes=>nodes.filter(b=>Number(b.dataset.afterGold)>=16&&Number(b.dataset.afterFood)>=22).map(b=>b.dataset.cmd.slice(5)));
  const towns=ready.filter(k=>roads.some(r=>r.includes(k)&&r.some(t=>front.includes(t))));
  if(towns.length){
   const town=towns.find(k=>k===(month===0?'cisalpine':'roma'))||towns[Math.floor(month/6)%towns.length];
   await click('[data-cmd=levy-'+town+']');entry('levy',town,await el('.front-service [role=status]').innerText());
  }
 }
 if(month>0&&food>=60&&cash<30&&await exists('[data-cmd=sell]')&&month%6===0){
  await click('[data-cmd=sell]');entry('grain auction',await el('.front-service [role=status]').innerText());
 }
 if(month>=12&&month%3===0&&cash>=42&&food>=30&&await exists('[data-cmd=regroup]')){
  const proposal=await el('[data-cmd=regroup]').innerText();
  await click('[data-cmd=regroup]');
  const result=await el('.front-service [role=status]').innerText();
  entry('rebuild',proposal,result);assert.match(result,/Reinforced/);
  order='exchange';
 }
 if(cash<0&&net<=0&&await exists('[data-cmd=discharge]')){
  await click('[data-cmd=discharge]');entry('demobilize',await el('.front-service [role=status]').innerText());
 }
 if(await exists('[data-cmd=recoverTown]')){await click('[data-cmd=recoverTown]');entry('civil relief',await el('.front-service [role=status]').innerText())}
 if(await exists('[data-cmd=rejectTerms]')){await click('[data-cmd=rejectTerms]');entry('resist',await el('.front-service [role=status]').innerText())}
 if(cash>=24&&food>=24&&await exists('[data-cmd=fieldTerms]')){
  await click('[data-cmd=fieldTerms]');entry('field terms',await el('.front-service [role=status]').innerText());
 }
 if(await exists('[data-cmd=petition]')){await click('[data-cmd=petition]');entry('petition',await el('.front-service [role=status]').innerText())}
 if(await exists('[data-cmd=yes]'))await click(cash>=18&&food>=18?'[data-cmd=yes]':'[data-cmd=no]');
 if((order!=='draft'||month===0||cash>=24&&food>=24)&&await exists('[data-cmd='+order+']')){
  await click('[data-cmd='+order+']');
  const result=await el('.front-service [role=status]').innerText();entry(order,result);
  if(order==='draft'&&food>=48&&result!=='Done'&&await exists('[data-cmd=levyGrain]')){
   await click('[data-cmd=levyGrain]');entry('grain levy',await el('.front-service [role=status]').innerText());
  }
 }
 await click('.front-service [data-close]');
 await el('.front-service').waitFor({state:'detached'});
}
async function march(){
 await click('[data-tab=military]');
 const buttons=page.locator('.army-list [data-dispatch]');
 const ids=await buttons.evaluateAll(nodes=>nodes.sort((a,b)=>{
  const men=node=>Number(node.closest('.station-line').querySelector('strong').innerText.replace(/\D/g,''));
  return men(b)-men(a);
 }).map(b=>b.dataset.dispatch));
 for(const id of ids){
  if(n===3&&(id==='pompey'&&month<18||id==='italy'&&month<7)||n===2&&month<8||n===1&&month<2)continue;
  await click('.army-list [data-dispatch="'+id+'"]');
  if(n===0||n===5)await el('#march-pace').selectOption('forced');
  const choices=await page.locator('#march-destination option:enabled').evaluateAll(nodes=>nodes.map(o=>o.value).filter(Boolean));
  const last=lastOrders.get(id);
  const forward=choices.filter(k=>(regroup.get(k)??-1)<=month&&(!last||last.from!==k||month-last.month>4||front.includes(k)));
  const target=month<8&&!(n===4&&month>=3)?targets.find(k=>forward.includes(k)):nextRoad(forward)||forward.find(k=>!home.includes(k));
  if(target){
   // Each added unit changes capacity, sea costs and shared destinations.
   // Undo only the selection that makes this order unavailable.
   if(month>=8&&!home.includes('roma')){
    const column=page.locator('[data-column]:enabled');
    const units=await column.evaluateAll(nodes=>nodes.map(b=>b.dataset.column));
    for(const extra of units){
     const selector='[data-column="'+extra+'"]';
     if(!await exists(selector)||!await el(selector).isEnabled())continue;
     await click(selector);
     const valid=()=>page.locator('#march-destination option:enabled').evaluateAll((opts,to)=>opts.some(o=>o.value===to),target);
     if(!await valid()){await click(selector);assert.ok(await valid(),'removing extra army must restore route')}
    }
   }
   await el('#march-destination').selectOption(target);
   if(await exists('[data-vote-risk]')&&(!['roma','italiaN','italiaS','picenum'].includes(target)||home.includes(target))&&n!==4){
    entry('hold',id,target,await el('[data-vote-risk]').innerText());
    await click('#cancel-march');await click('[data-tab=military]');continue;
   }
   // A defensive player can still change tactics after repeated losses
   // at a reported enemy stronghold. Keep the ordinary regroup interval.
   const retry=(failedAssaults.get(target)||0)>=2&&front.includes(target);
   const doctrine=n===0||n===5||retry?'charge':n===2?'reserve':'cover';
   if(retry)entry('change tactics',target,doctrine);
   await click('[data-doctrine='+doctrine+']');
   if(month===0)await snap('orders');
   entry(id,target,await el('.field-orders').innerText());
   const origin=await el('.field-orders b').innerText();
   const names={'Cisalpine Gaul':'cisalpine','Northern Italy':'italiaN','Latium':'roma','Southern Italy':'italiaS','Picenum':'picenum','Hispania Citerior':'hispaniaN','Hispania Ulterior':'hispaniaS','Narbonensis':'narbo','Epirus':'epirus','Illyricum':'illyricum'};
   const departure=await el('.field-orders').innerText();
   const sent=Number(departure.match(/→ ([\d,]+)/)?.[1]?.replaceAll(',',''));
   // Protect Latium with troops actually stationed there. A small column
   // in Hispania cannot deplete the garrison in Rome. After a year with
   // no marching orders, allow a sortie if 2,000 defenders stay behind.
   const stay=Number(departure.match(/Stay ([\d,]+)/)?.[1]?.replaceAll(',',''));
   const sortie=month-(mostRecent?.month??0)>=12&&stay>=2000;
   if(actor==='caesar'&&home.includes('roma')&&origin==='Latium'&&
      ((sent<4800&&!sortie)||(target!=='italiaN'&&!front.includes('roma')&&home.includes('italiaN')))){
    entry('protect capital',id,target,sent);await click('#cancel-march');await click('[data-tab=military]');continue;
   }
   await click('#confirm-column');mostRecent={target,month};lastOrders.set(id,{from:names[origin],month});return;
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
 await page.evaluate(()=>document.fonts.ready.then(()=>true));
 await click('#start-campaign');
 entry(style,actor,difficulty,width,height);
 let last='';
 for(;month<480&&!await exists('#review-outcome');month++){
  if(month%12===0)await snap('campaign');
  if(await exists('#field-service')&&(month%3===0||(await el('#field-service').innerText()).includes('◆')))
   await service(month===0?['draft','depot','guard','guard','train','draft'][n]:month%12?'exchange':'draft');
  if(month<4||month%3===0)await march();
  const before=await el('.map-toolbar h2').innerText();
  await click('#step');
  // A four-path milestone can pause the command campaign before its outcome.
  const notice='dialog.imm[open] [data-do="close"]';
  if(await exists(notice)){
   entry('milestone',(await el('dialog.imm[open]').innerText()).slice(0,140));
   await click(notice);
  }
  const date=await el('.map-toolbar h2').innerText();assert.notEqual(date,before);
  entry(date,await el('.victory-progress').innerText());
  if(await exists('#review-battle')&&await el('#review-battle').getAttribute('data-battle-id')!==last){
   last=await el('#review-battle').getAttribute('data-battle-id');
   await click('#review-battle');
   const battle=await el('.campaign-dialog[open]').innerText();
   if(mostRecent&&month-mostRecent.month<=2&&battle.includes('Attacking')){
    const names={italiaS:'Southern Italy',hispaniaN:'Hispania Citerior',roma:'Latium',italiaN:'Northern Italy',narbo:'Narbonensis',cisalpine:'Cisalpine Gaul',picenum:'Picenum'};
    const {target}=mostRecent;
    if(battle.startsWith(names[target]||'—')){
     if(battle.split('\n')[0].includes('Defeat')){
      failedAssaults.set(target,(failedAssaults.get(target)||0)+1);
      regroup.set(target,month+7);entry('regroup',target);
     }else failedAssaults.delete(target);
    }
   }
   entry('battle',battle);if(month<8||month%6===0)await snap('battle')
   await click('[data-dismiss]');
  }
 }
 assert.ok(await exists('#review-outcome'),'campaign unresolved after 480 months');
 entry('OUTCOME',await el('.victory-progress').innerText());
 await snap('end');await click('#review-outcome');await snap('legacy');
 assert.ok(shots.includes('campaign')&&shots.includes('end')&&shots.includes('legacy'));
 assert.deepEqual(errors,[]);
}catch(e){entry('failure',String(e),(await page.locator('body').innerText()).slice(0,1300));await snap('failure').catch(err=>console.error(err));throw e}
finally{await browser.close()}
