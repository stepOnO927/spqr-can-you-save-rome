// Drive the normal atlas controls from an exported 240-month Senate save.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

assert.ok(process.argv[2],'pass an exported Senate campaign save');
const source=JSON.parse(readFileSync(process.argv[2],'utf8'));
const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')errors.push(`${response.status()} ${response.url()}`)});
const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-current-campaign-v1')));
const soldier=state=>state.armies.find(a=>a.id==='spain');
const territory=(state,id)=>state.regions.find(r=>r.id===id);
const selectArmy=()=>page.locator('[data-army="spain"]').first().evaluate(element=>element.click());
const advance=()=>page.locator('#advance').evaluate(element=>element.click());
const retreat=async(id)=>{await selectArmy();await page.locator('.operational-orders select').selectOption(id);await page.locator('.operational-orders button').last().click();assert.equal(soldier(await saved()).region,id)};
const scouts=async(id)=>{await selectArmy();await page.locator('#lab-orders select').selectOption(id);await page.locator('#lab-orders button').click();assert.equal(await page.locator('.prebattle-screen').count(),1);await page.locator('#screen-scouts').click();const pending=soldier(await saved()).reconPending;assert.equal(pending?.kind,'scouts');assert.equal(pending?.regionId,id)};
const attack=async(id)=>{await selectArmy();await page.locator('#lab-orders select').selectOption(id);await page.locator('#lab-orders button').click();assert.equal(await page.locator('.prebattle-screen').count(),1);assert.match(await page.locator('.prebattle-screen').innerText(),/uncertainty|不确定|risk|风险/i);await page.locator('#attack-anyway').click();assert.match(await page.locator('#lab-orders').innerText(),/CANCEL|取消/)};
try{
 await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep))return route.abort();
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
 await page.evaluate(state=>{localStorage.setItem('spqr-lang','en');localStorage.setItem('spqr-current-campaign-v1',JSON.stringify(state))},source);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('.grand-site').first().waitFor({state:'attached',timeout:120000});
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 if(await page.locator('#victory-continue').count())await page.locator('#victory-continue').click();
 await page.locator('#map-mode').selectOption('supply');
 assert.match(await page.locator('#map-mode-note').textContent(),/Green marks stronger links to friendly supply sources/);
 await selectArmy();assert.match(await page.locator('#command-detail').innerText(),/Operational supply[\s\S]*18%/);
 assert.equal(await page.locator('#command-detail button').filter({hasText:'VETERAN REST'}).isDisabled(),true);
 const opening=soldier(await saved()).men;

 await retreat('t035');await advance();
 await retreat('t034');await advance();
 await scouts('t033');await advance();
 assert.ok((await saved()).militaryRecon.some(report=>report.owner==='senate'&&report.regionId==='t033'));
 await attack('t033');await advance();
 assert.equal(territory(await saved(),'t033').owner,'senate');
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('.grand-site').first().waitFor({state:'attached',timeout:120000});
 assert.equal(territory(await saved(),'t033').owner,'senate');

 await page.locator('#map-mode').selectOption('supply');
 await page.locator('#language').click();
 assert.match(await page.locator('#map-mode-note').textContent(),/绿色表示与己方补给源连通/);
 await scouts('t032');await advance();
 assert.ok((await saved()).militaryRecon.some(report=>report.owner==='senate'&&report.regionId==='t032'));
 await attack('t032');await advance();
 const reconnected=await saved();
 assert.equal(territory(reconnected,'t032').owner,'senate');
 assert.ok(soldier(reconnected).men<opening&&soldier(reconnected).men>0);
 await selectArmy();
 const rest=page.locator('#command-detail button').filter({hasText:'老兵休整'});
 assert.equal(await rest.isEnabled(),true);
 await rest.click();
 assert.equal(soldier(await saved()).trainingRemaining,1);
 await advance();
 const ending=await saved();
 assert.equal(soldier(ending).morale,21);
 await selectArmy();assert.match(await page.locator('#command-detail').innerText(),/实际补给[\s\S]*7[0-9]%/);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({ok:true,openingMen:opening,endingMen:soldier(ending).men,endingMorale:soldier(ending).morale,endingDate:`${ending.year}/${ending.month}`,bibracte:territory(ending,'t033').owner,lugdunum:territory(ending,'t032').owner,english:true,chinese:true,saveReload:true,pageErrors:errors.length}));
}finally{await browser.close()}
