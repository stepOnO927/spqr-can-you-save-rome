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
 if((await el('#setup-language').innerText()).includes('中文'))await click('#setup-language');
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
 // Respond to relief armies and failed assaults through the same field controls.
 for(let i=0;i<45&&!await visible('#review-outcome');i++){
  if(await visible('#field-council')&&(await el('#field-council').innerText()).includes('颁令'))break;
  if(await visible('#field-service')){
   await click('#field-service');
   if(await visible('[data-cmd=draft]'))await click('[data-cmd=draft]');
   await click('.front-service [data-close]');await el('.front-service').waitFor({state:'detached'});
  }
  await click('[data-tab=military]');
  const button=el('.army-list [data-dispatch=xiii]');
  if(await button.isVisible()){
   await button.click();
   for(const extra of await el('[data-column]:enabled').all())await extra.click();
   const choices=await el('#march-destination option:enabled').evaluateAll(a=>a.map(o=>o.value));
   const nextStop=['roma','italiaN','cisalpine'].find(k=>choices.includes(k));
   if(nextStop){
    await el('#march-destination').selectOption(nextStop);await click('[data-doctrine=charge]');await click('#confirm-column');
   }else await click('#cancel-march');
  }else await click('[data-tab=map]');
  await next();
 }
 await click('#field-council');
 await click('[data-pact=bread]');
 console.log('ROMA decree enacted');
 const played=new Set();let accepted=0,prior='';
 for(let i=0;i<180&&!await visible('#review-outcome');i++){
  if(await visible('#field-council')){
   const title=await el('#field-council').innerText();
   if(title.includes('择策')){
    await click('#field-council');
    for(const key of ['drill','hold','link','relief','rally','rescue','granary','strike','drive',...await el('[data-pact]:enabled').evaluateAll(nodes=>nodes.map(b=>b.dataset.pact))]){
     if(key===prior)continue;
     const selector='[data-pact="'+key+'"]:enabled';
     if(await visible(selector)){
      console.log('ROMA accepted',await el(selector).innerText());await click(selector);accepted++;played.add(key);prior=key;break;
     }
    }
    if(await visible('.consilium[open]'))await click('.consilium[open] .leave');
   }
  }
  // Read the same reports a player can see. Do not keep ordering the
  // legions back to Rome once the fight has moved on.
  if(i%3===0&&await visible('#field-service')){
   await click('#field-service');await click('.front-service details[data-levies] > summary');
   const reports=await el('[data-reported]').evaluateAll(nodes=>nodes.map(b=>b.dataset.reported));
   const home=await el('[data-cmd^="levy-"]').evaluateAll(nodes=>nodes.map(b=>b.dataset.cmd.slice(5)));
   if(await visible('[data-cmd=yes]'))await click('[data-cmd=yes]');
   if(await visible('[data-cmd=exchange]'))await click('[data-cmd=exchange]');
   if(i%12===0&&await visible('[data-cmd=draft]'))await click('[data-cmd=draft]');
   await click('.front-service [data-close]');await el('.front-service').waitFor({state:'detached'});
   await click('[data-tab=military]');
   const ids=await el('.army-list [data-dispatch]').evaluateAll(nodes=>nodes.map(b=>b.dataset.dispatch));
   let sent=false;
   for(const id of ids){
    await click('.army-list [data-dispatch="'+id+'"]');
    const options=await el('#march-destination option:enabled').evaluateAll(a=>a.map(o=>o.value).filter(Boolean));
    const dest=['roma','italiaN','italiaS','picenum',...reports].find(k=>reports.includes(k)&&options.includes(k))||options.find(k=>!home.includes(k));
    if(dest){
     for(const extra of await el('[data-column]:enabled').all())await extra.click();
     await el('#march-destination').selectOption(dest);
     await click('[data-doctrine=cover]');await click('#confirm-column');
     console.log('ROMA dispatched',i,id,dest);sent=true;break;
    }
    await click('#cancel-march');await click('[data-tab=military]');
   }
   if(!sent)await click('[data-tab=map]');
  }
  await next();
 }
 assert.ok(accepted>=2);assert.ok(played.size>=Math.min(3,accepted));
 console.log('ROMA distinct goals',...played);
 if(await visible('#review-outcome')){
  await click('#review-outcome');
  console.log('ROMA final',await el('.fasti').first().innerText());
  await click('#finalize-campaign');
  assert.ok(await visible('.legacy-entry .fasti'));
  const final=await el('.legacy-entry .fasti').innerText();
  assert.match(final,/占领罗马/);assert.match(final,/开仓安民/);
 }else assert.fail('Campaign still in progress after 184 months');
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
