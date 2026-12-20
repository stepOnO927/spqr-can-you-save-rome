// Confirm that an old over-cap army save is corrected in the real atlas UI.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 for(const [language,width,height] of [['en',1440,900],['zh',390,844]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&response.url().startsWith('http://spqr.test/'))missing.push(response.url())});
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
  await page.locator('#roman-faction').selectOption('caesar');
  await page.locator('#start-guide').evaluate(element=>{element.checked=false;element.dispatchEvent(new Event('change',{bubbles:true}))});
  await page.locator('#start-free').click();
  if(language==='zh')await page.locator('#language').click();
  const headerClick=async selector=>{
   if(width<700&&!await page.locator('#mobile-actions').isVisible())await page.locator('#mobile-menu').click();
   await page.locator(selector).click();
  };
  await headerClick('#save');
  await page.evaluate(()=>{
   const key='spqr-save-1',saved=JSON.parse(localStorage.getItem(key));
   saved.armies.find(unit=>unit.id==='xiii').morale=103;
   localStorage.setItem(key,JSON.stringify(saved));
  });
  await headerClick('#load');
  await page.locator('[data-army="xiii"]').first().evaluate(element=>element.click());
  const morale=await page.locator('#command-detail .detail-grid b').nth(2).innerText();
  assert.equal(Number(morale),100,`${language}: live army morale after old save load`);
  await headerClick('#save');
  const savedMorale=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')).armies.find(unit=>unit.id==='xiii').morale);
  assert.equal(savedMorale,100);
  const before=await page.evaluate(()=>{
   const key='spqr-save-1',saved=JSON.parse(localStorage.getItem(key));
   saved.wars=[];
   saved.factions.caesar.treasury=-100;
   for(const route of saved.naval.routes)route.pausedBy=['caesar'];
   saved.armies.find(unit=>unit.id==='xiii').morale=10;
   localStorage.setItem(key,JSON.stringify(saved));
   return saved.month;
  });
  await headerClick('#load');
  await page.locator('#advance').click();
  await page.locator('[data-army="xiii"]').first().evaluate(element=>element.click());
  const low=Number(await page.locator('#command-detail .detail-grid b').nth(2).innerText());
  assert.equal(low,10);
  await headerClick('#save');
  const after=await page.evaluate(()=>{
   const saved=JSON.parse(localStorage.getItem('spqr-save-1'));
   return {month:saved.month,treasury:saved.factions.caesar.treasury,morale:saved.armies.find(unit=>unit.id==='xiii').morale};
  });
  assert.notEqual(after.month,before);
  assert.ok(after.treasury<0);
  assert.equal(after.morale,low);
  await headerClick('#load');
  for(let i=0;i<2;i++)await page.locator('#advance').click();
  await headerClick('#save');
  const payroll=await page.evaluate(()=>{
   const s=JSON.parse(localStorage.getItem('spqr-save-1'));
   return {months:s.factions.caesar.unpaidMonths,men:s.armies.find(a=>a.id==='xiii').men,
    notices:s.campaignEvents.filter(e=>e.type==='armyArrears').map(e=>e.departed)};
  });
  assert.equal(payroll.months,3);
  assert.equal(payroll.men,7056);
  assert.equal(payroll.notices.length,2);
  assert.ok(payroll.notices[0]>0);
  await headerClick('#chronicle');
  const briefing=await page.locator('.monthly-briefing').innerText();
  assert.ok(briefing.includes(language==='zh'?'军队因欠饷出现逃兵':'Troops desert over unpaid wages'));
  assert.ok(briefing.includes(String(payroll.notices[0])));
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(JSON.stringify({language,width,morale:Number(morale),savedMorale,after,payroll,errors,missing}));
  await page.close();
 }
}finally{await browser.close()}
