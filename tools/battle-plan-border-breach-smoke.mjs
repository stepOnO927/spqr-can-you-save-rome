import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
try {
  await page.addInitScript(()=>localStorage.setItem('spqr-lang','zh'));
  await page.goto((process.env.SPQR_URL||'http://127.0.0.1:5173')+'/',{waitUntil:'domcontentloaded'});
  await page.evaluate(async()=>{
    const {newGame}=await import('/engine.js?v=world-main-merge-1');
    const state=newGame('numidia');
    state.wars.push(['numidia','senate']);
    sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'campaign',state}));
  });
  await page.reload();
  await page.locator('[data-tab="plans"]').click();
  await page.fill('#imp-pname','Iberian Transit');
  await page.locator('[data-imp-new-plan]').click();
  await page.selectOption('#imp-mode','automatic');
  await page.locator('#imp-breach').check();
  await page.locator('[data-imp-draw]').click();
  for(const theater of ['mauretania','hispaniaS']){
    await page.evaluate(id=>document.querySelector(`[data-map-group*="${id}"]`).dispatchEvent(new MouseEvent('click',{bubbles:true})),theater);
  }
  assert.match(await page.locator('.imp-path').innerText(),/毛里塔尼亚/);
  await page.locator('[data-imp-finish]').click();
  assert.equal(await page.locator('#imp-overlay .imp-breach-arrow').count(),1);
  await page.locator('[data-imp-approve]').click();
  await page.locator('#step').click();
  await page.locator('#new').click();
  await page.locator('[data-slot="save"]').click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-save-1')));
  const plan=saved.world.battlePlans.find(item=>item.name==='Iberian Transit');
  assert.equal(plan.allowUnauthorized,true);
  assert.equal(plan.status,'active');
  assert.equal(saved.armies.find(army=>army.id===plan.roles[0].armyId).move?.intent,'unauthorized_entry');
  assert.deepEqual(errors,[]);
  console.log('Player consent, drawn border route, automatic order and save verified in Chrome');
} finally {
  await browser.close();
}
