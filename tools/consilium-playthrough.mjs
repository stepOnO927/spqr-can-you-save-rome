import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[];
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 page.setDefaultTimeout(4500);
 const el=s=>page.locator(s),visible=s=>el(s).isVisible(),click=s=>el(s).click();
 await page.goto('http://127.0.0.1:5173/');
 await click('#setup-language');
 await click('#start-campaign');
 const report=async()=>console.log('ROMA',await el('main h2').first().innerText(),await el('#field-council,#review-battle,.field-risk,#review-outcome').allTextContents());
 const next=async()=>{await click('#step');await report()};
 async function march(id){
  await click('#order');
  await el('#march-destination').selectOption(id);
  if(id==='roma')await click('[data-doctrine=charge]');
  assert.ok(await visible('.field-risk'));
  await report();await click('#confirm-column');
 }
 await page.getByRole('button',{name:'装载一批行军口粮',exact:true}).click();
 await march('italiaN');await next();
 await click('#review-battle');
 await el('.battle-sketch').waitFor();
 await click('[data-dismiss]');
 await click('[data-tab=military]');await click('[data-select-army=xiii]');
 await march('roma');
 for(let i=0;i<3;i++)await next();
 await click('#field-council');
 await click('[data-pact=bread]');
 console.log('ROMA decree enacted');
 let accepted=0,prior='';
 for(let i=0;i<115&&!await visible('#review-outcome');i++){
  if(await visible('#field-council')){
   const title=await el('#field-council').innerText();
   if(title.includes('择策')){
    await click('#field-council');
    for(const key of ['drill','hold','rescue','granary','strike','drive']){
     if(key===prior)continue;
     const selector='[data-pact="'+key+'"]:enabled';
     if(await visible(selector)){
      console.log('ROMA accepted',await el(selector).innerText());await click(selector);accepted++;prior=key;break;
     }
    }
    if(await visible('.consilium[open]'))await click('.consilium[open] .leave');
   }
  }
  if(i===15||i===32||i===55||i===78||i===94){
   const marker=el('[data-army="xiii"]');
   if(await marker.count()&&await marker.first().isVisible()){
    await click('[data-tab=military]');await click('[data-select-army=xiii]');
    if(await visible('#order')&&await el('#order').isEnabled()){
     await click('#order');
     const options=await el('#march-destination option:enabled').evaluateAll(a=>a.map(o=>o.value));
     const dest=['italiaN','roma','picenum'].find(id=>options.includes(id));
     if(dest){await el('#march-destination').selectOption(dest);await click('#confirm-column')}
     else await click('#cancel-march');
    }
   }
  }
  await next();
 }
 assert.ok(accepted>=2);
 if(await visible('#review-outcome')){
  await click('#review-outcome');
  console.log('ROMA final',await el('.fasti').first().innerText());
  await click('#finalize-campaign');
  assert.ok(await visible('.legacy-entry .fasti'));
 }else console.log('ROMA still campaigning at turn limit');
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
