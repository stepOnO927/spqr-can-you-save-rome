// Run against a dist/ server on port 5174, not the source tree.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import {checkConsent} from './analytics-consent-browser.mjs';
import {chromium} from 'playwright';

const base='http://127.0.0.1:5174',other='http://localhost:5174',failures=[];
const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function open(url){
  const page=await browser.newPage({acceptDownloads:true,viewport:{width:1920,height:1080}});
  await page.route(/cloudflareinsights\.com|googletagmanager\.com/,route=>route.abort());
  page.on('pageerror',error=>{const message=`${url}: ${error.stack||error.message}`;failures.push(message);console.error(`BROWSER_PAGE_ERROR ${message}`)});
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).origin===new URL(url).origin&&!response.url().endsWith('/favicon.ico'))failures.push(`${response.status()} ${response.url()}`)});
  const response=await page.goto(url,{waitUntil:'domcontentloaded'});
  assert.equal(response.status(),200,url);
  assert.equal(await page.locator('script[src*="cloudflareinsights.com"]').count(),0,'test server must remove the public beacon');
  assert.equal(await page.evaluate(()=>window.__SPQR_TEST_MODE?.kind),'local_preview');
  const loaded=await page.evaluate(async()=>{const faces=await document.fonts.load('24px "SPQR CJK"','罗马军团');return faces.some(f=>f.family.replace(/["']/g,'')==='SPQR CJK'&&f.status==='loaded')});
  assert.equal(loaded,true,'packaged entry must load its bundled Chinese font');
  await page.locator('#save-transfer-open').waitFor();
  await page.locator('.spqr-version').click();
  assert.match(await page.locator('.spqr-release-dialog').innerText(),/0\.1\.0/);
  await page.locator('.spqr-release-close').click();
  return page;
}
async function assertTransferLanguage(page){
  const zh=await page.evaluate(()=>document.documentElement.lang.toLowerCase().startsWith('zh'));
  assert.equal(await page.locator('#save-transfer-open').innerText(),zh?'迁移存档':'Transfer saves');
  await page.locator('#save-transfer-open').click();
  assert.equal(await page.locator('#save-transfer-dialog h2').innerText(),zh?'跨网站迁移存档':'Transfer saves to another site');
  await page.locator('#save-transfer-dialog .transfer-close').click();
}
try{
  await checkConsent(browser);
  const main=await open(base+'/');
  await main.locator('.setup-panel.capitol .title-stack').waitFor();
  const artwork=await main.evaluate(async()=>Promise.all(['roma-ranks.jpg','roma-dusk.jpg'].map(async src=>{
    const image=new Image();
    image.src=src;
    await image.decode();
    return [image.naturalWidth,image.naturalHeight];
  })));
  assert.ok(artwork.every(([width,height])=>width>0&&height>0),'both campaign title images must decode from dist');
  await assertTransferLanguage(main);
  const font=await main.request.get(base+'/assets/fonts/noto-sans-sc-chinese-simplified-400-normal.woff2');
  assert.equal(font.status(),200);
  assert.equal(createHash('sha256').update(await font.body()).digest('hex'),'95e3633b6a98f764ba3adfb54504a0cd4799328c009adf9081d6c1850f9c4c78','unchanged font is included in the actual distribution');
  const licenseUrl=await main.locator('link[rel="license"]').evaluate(el=>el.href),license=await main.request.get(licenseUrl);
  assert.equal(license.status(),200,'full license must ship with the font');
  assert.match(await license.text(),/SIL OPEN FONT LICENSE Version 1.1/);
  assert.match(await license.text(),/Copyright 2014-2021 Adobe/);
  assert.equal(await main.locator('#save-transfer-open').evaluate(button=>button.parentElement.classList.contains('setup-saves')),true);
  await main.locator('.setup-advanced').evaluate(el=>el.open=true);
  await main.locator('#campaign-guide').uncheck();
  await main.locator('#start-campaign').click();
  assert.equal(await main.locator('#save-transfer-open').evaluate(button=>button.parentElement.classList.contains('controls')),true);
  const seals=main.locator('.court-rail [data-court]');
  assert.ok(await seals.count()>1,'multiple reported courts in the Roman opening');
  await seals.first().click();
  const audience=main.locator('dialog.audience[open]');
  const heading=audience.locator('.audience-nav strong');
  const initial=await heading.innerText();
  assert.ok((await audience.locator('#audience-title').innerText()).trim());
  await audience.locator('[data-next]').click();
  assert.notEqual(await heading.innerText(),initial);
  await main.keyboard.press('ArrowLeft');
  assert.equal(await heading.innerText(),initial);
  await audience.locator('[data-exit]').click();
  assert.equal(await audience.count(),0);
  console.log('PASS: packaged title artwork and court audience navigation by mouse and keyboard');
  await main.locator('#step').click();
  await main.locator('#save').evaluate(button=>button.click());
  const campaign=await main.evaluate(()=>localStorage.getItem('spqr-save-1'));
  assert.ok(campaign?.includes('"regions"'));
  await main.locator('#load').evaluate(button=>button.click());
  await main.locator('#save-transfer-open').click();
  const dialog=main.locator('#save-transfer-dialog[open]');
  await dialog.waitFor({state:'visible'});
  const exportButton=dialog.locator('#save-transfer-export');
  await exportButton.waitFor({state:'visible'});
  // Arm the event and handle its rejection together with the real click.
  // A reported export error must fail immediately, even on a slow runner.
  const [download]=await Promise.all([
    main.waitForEvent('download',{timeout:90000}),
    (async()=>{
      await exportButton.click();
      const status=dialog.locator('#save-transfer-status');
      await status.waitFor({state:'visible'});
      assert.match(await status.innerText(),/^Save file exported\.|^存档文件已导出/);
      console.log('Transfer dialog confirmed export. Waiting for the browser file.');
    })()
  ]);
  assert.equal(await download.failure(),null);
  const exported=JSON.parse(await fs.readFile(await download.path(),'utf8'));
  assert.ok(exported.saves['spqr-save-1']===campaign,'download must contain the exact campaign slot');
  await main.close();

  const atlas=await open(base+'/map-lab/');
  await atlas.locator('#start-overlay:not([hidden])').waitFor({timeout:15000}).catch(async error=>{throw Error(`Map Lab startup failed: ${error.message}; page errors: ${failures.join(' | ')}; status: ${await atlas.locator('#status').textContent().catch(()=>'<unavailable>')}`)});
  await atlas.locator('#start-free').click();
  await atlas.locator('#status').waitFor({state:'hidden',timeout:30000});
  await assertTransferLanguage(atlas);
  await atlas.locator('#language').click();
  await assertTransferLanguage(atlas);
  await atlas.locator('#save').click();
  assert.ok(await atlas.evaluate(()=>localStorage.getItem('spqr-save-1')));
  await atlas.locator('#advance').click();
  await atlas.locator('#load').click();
  await atlas.close();

  const han=await open(base+'/han/');
  await han.locator('#begin').waitFor();
  await assertTransferLanguage(han);
  await han.locator('#lang').click();
  await assertTransferLanguage(han);
  await han.locator('#begin').click();
  await han.locator('#advance').click();
  await han.locator('#save').click();
  assert.ok(await han.evaluate(()=>localStorage.getItem('spqr-han-save-browser')));
  await han.locator('#load').click();
  await han.close();

  const migrated=await open(other+'/');
  // The receiving origin has a cold font and title cache. Wait for the
  // final setup toolbar and its text layout before the real pointer click.
  const transfer=migrated.locator('.setup-panel.capitol .setup-saves #save-transfer-open');
  await transfer.waitFor({state:'visible'});
  await migrated.evaluate(async()=>{
    await document.fonts.ready;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
  await transfer.click();
  const receiver=migrated.locator('#save-transfer-dialog[open]');
  await receiver.waitFor({state:'visible'});
  const importedStatus=receiver.locator('#save-transfer-status');
  const chinese=await migrated.evaluate(()=>document.documentElement.lang.toLowerCase().startsWith('zh'));
  async function submitFile(name,payload){
    const previous=await importedStatus.textContent();
    await receiver.locator('#save-transfer-file').setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload))});
    // Wait for a fresh response, including a failure. Never accept a stale
    // message or log the contents of the player's save when a check fails.
    await migrated.waitForFunction(last=>{
      const status=document.querySelector('#save-transfer-dialog[open] #save-transfer-status');
      return !!status?.textContent&&status.textContent!==last;
    },previous,{timeout:90000});
    await importedStatus.waitFor({state:'visible'});
    return importedStatus.innerText();
  }
  const imported=await submitFile('spqr-saves.json',exported);
  assert.match(imported,chinese?/^已导入 1 项，已有 0 项，跳过 0 项。/:/^Imported 1; already present 0; skipped 0\./);
  assert.ok(await migrated.evaluate(raw=>localStorage.getItem('spqr-save-1')===raw,campaign),'import changed campaign bytes');
  const bad={format:'spqr-save-transfer',version:1,saves:{'evil-key':'value'}};
  const rejected=await submitFile('bad.json',bad);
  // Unknown keys never enter the allowlisted import plan.
  assert.match(rejected,chinese?/^已导入 0 项，已有 0 项，跳过 0 项。/:/^Imported 0; already present 0; skipped 0\./);
  assert.equal(await migrated.evaluate(()=>localStorage.getItem('evil-key')),null);
  assert.ok(await migrated.evaluate(raw=>localStorage.getItem('spqr-save-1')===raw,campaign),'rejected import changed campaign bytes');
  await migrated.close();
  assert.deepEqual(failures,[]);
  console.log('PASS: three routes, campaign/Map Lab/Han advance and saves, cross-origin import, unknown key rejection, no page errors or local asset failures');
}finally{await browser.close()}
