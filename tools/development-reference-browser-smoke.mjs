import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {newGrandGame} from '../engine.js';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
try{
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],missing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')missing.push(`${response.status()} ${response.url()}`)});
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.goto('http://spqr.test/map-lab/',{waitUntil:'domcontentloaded'});
  await page.locator('#start-overlay').waitFor({state:'visible'});
  const game=newGrandGame('senate'),millSite=game.regions.find(site=>site.owner==='senate');
  millSite.food=1;millSite.buildings.push('grain-mill');
  await page.locator('#upload-save-file').setInputFiles({name:'senate.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(game))});
  await page.locator('#start-overlay').waitFor({state:'hidden'});
  await page.locator(`.grand-site[data-site="${millSite.id}"]`).first().evaluate(element=>element.click());
  assert.match(await page.locator('.dev-construction').innerText(),/Grain mill output: 1\/month/);
  await page.locator('#language').click();
  assert.match(await page.locator('.dev-construction').innerText(),/磨坊粮食产量: 1\/月/);
  await page.locator('#language').click();
  if(width<700)await page.locator('#mobile-menu').click();
  await page.locator('#development').click();
  const reference=page.locator('.dev-reference');
  await reference.locator('summary').click();
  assert.ok(await reference.evaluate(element=>element.open));
  assert.match(await reference.innerText(),/Connected river crossing: up to 1 month less march delay/);
  assert.match(await reference.innerText(),/Army sea crossing departing this shipyard: up to 1 month less travel/);
  assert.match(await reference.innerText(),/Caesar, Civil Wars 1\.36, 1\.57–58/);
  assert.match(await reference.innerText(),/Cost of each research project nationwide −3¤ \(minimum 8¤\)/);
  assert.match(await reference.innerText(),/Cost of each building project nationwide −2¤ \(minimum 5¤\)/);
  assert.match(await reference.innerText(),/Monthly illness chance for characters here −0\.2 percentage points/);
  assert.match(await reference.innerText(),/Monthly illness chance for characters here −0\.4 percentage points/);
  assert.match(await reference.innerText(),/Starting morale for armies raised here \+4/);
  assert.match(await reference.innerText(),/Recruitment cost here −3¤ \(minimum 12¤\)/);
  assert.match(await reference.innerText(),/Food per month up to \+2 \(limited by local harvest\)/);
  await page.locator('#language').click();
  assert.ok(await reference.evaluate(element=>element.open),'the open building reference must survive language switching');
  assert.match(await reference.innerText(),/相连河道渡口：行军延误最多减少1个月/);
  assert.match(await reference.innerText(),/从此船厂出发的陆军渡海：行程最多减少1个月/);
  assert.match(await reference.innerText(),/桨手与舵手训练不足/);
  assert.match(await reference.innerText(),/全国每项研究费用 −3¤ （最低 8¤）/);
  assert.match(await reference.innerText(),/全国每项建筑费用 −2¤ （最低 5¤）/);
  assert.match(await reference.innerText(),/身处此地人物的月度患病概率 −0\.2 个百分点/);
  assert.match(await reference.innerText(),/身处此地人物的月度患病概率 −0\.4 个百分点/);
  assert.match(await reference.innerText(),/在此地新征军队的初始士气 \+4/);
  assert.match(await reference.innerText(),/在此地征兵费用 −3¤ （最低 12¤）/);
  assert.match(await reference.innerText(),/每月粮食最多 \+2（不超过当地收成）/);
  assert.match(await page.locator('.dev-tree').innerText(),/驶往己方港口的商船计划货量每航次 \+1（每艘商船最多 4）/);
  await page.locator('[data-dev-branch="idea"]').click();
  assert.match(await page.locator('.dev-tree').innerText(),/驶往己方港口的商船计划货量每航次 \+1（每艘商船最多 4）/);
  assert.match(await page.locator('.dev-tree').innerText(),/舰队海上侦察：发现目标概率 \+15 个百分点（最高 90%）；目击舰数误差从 ±2 缩至 ±1/);
  assert.match(await page.locator('.dev-tree').innerText(),/驶往己方港口的商船：航线安全值 \+8 点（最高 100）/);
  assert.match(await page.locator('.dev-tree').innerText(),/驶往己方港口的商船：航线安全值 \+10 点（最高 100）/);
  assert.match(await page.locator('.dev-tree').innerText(),/全国新征军队的初始士气 \+6/);
  await page.locator('#language').click();
  assert.match(await page.locator('.dev-tree').innerText(),/Planned merchant cargo into an owned port \+1 per shipment \(maximum 4 per merchant ship\)/);
  assert.match(await page.locator('.dev-tree').innerText(),/Fleet reconnaissance at sea: \+15 percentage points to detection \(maximum 90%\); sighting error narrows from ±2 to ±1 ships/);
  assert.match(await page.locator('.dev-tree').innerText(),/Merchant shipment into an owned port: route security \+8 points \(maximum 100\)/);
  assert.match(await page.locator('.dev-tree').innerText(),/Merchant shipment into an owned port: route security \+10 points \(maximum 100\)/);
  assert.match(await page.locator('.dev-tree').innerText(),/Starting morale for newly raised armies nationwide \+6/);
  assert.deepEqual(errors,[]);
  assert.deepEqual(missing,[]);
  console.log(JSON.stringify({width,bilingual:true,referenceStayedOpen:true,pageErrors:errors.length,missing:missing.length}));
  await page.close();
 }
}finally{await browser.close()}
