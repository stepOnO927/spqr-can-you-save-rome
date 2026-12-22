import {chromium} from 'playwright';import assert from 'node:assert/strict';
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:1600,height:1000}}),errors=[];p.on('pageerror',e=>errors.push(e.message));try{await p.goto('http://127.0.0.1:5173/');await p.locator('.setup-advanced').evaluate(el=>el.open=true);await p.locator('#campaign-guide').uncheck();await p.locator('.setup-advanced').evaluate(el=>el.open=true);await p.locator('#campaign-mandate').check();await p.locator('#start-campaign').click();assert.equal(await p.locator('[data-tab="east"]').count(),1);await p.locator('[data-tab="east"]').click();await p.locator('#new').click();await p.locator('[data-slot="save"]').click();assert.equal(await p.locator('.setup-panel').count(),0);assert.deepEqual(errors,[]);console.log('Optional world map and campaign save work without script errors.')
 await checkHan(b)
}finally{await b.close()}

async function checkHan(browser){
 const p=await browser.newPage({viewport:{width:1440,height:900},locale:'en-US'})
 const errors=[]
 p.on('pageerror',error=>errors.push(error.message))
 await p.goto('http://127.0.0.1:5173/?embedded=1')
 const el=s=>p.locator(s).first(),click=s=>el(s).click()
 await click('#setup-language')
 await el('.setup-advanced').evaluate(node=>node.open=true)
 await el('#faction-choice').selectOption('han');await click('#start-campaign')
 await el('.han-town').waitFor()
 assert.equal(await p.locator('.han-town').count(),5)
 assert.equal(await p.locator('#map-svg .unit.own').count(),3)
 await click('[data-map-group=hanGuanzhong]');await click('[data-army=hanCapitalGuard]')
 await click('#inspect-supply');await click('#order')
 await click('[data-route-stop=hanHenan]')
 await click('#confirm-column');await click('#step')
 await click('[data-tab=chronicle]');await click('[data-tab=government]');await click('[data-tax=low]')
 assert.match(await el('.experience-lesson').innerText(),/8\/8/)
 await click('#campaign-progress');await click('[data-direction="political"]');await click('#experience-close')
 await click('[data-tab=map]');await click('#terrain-map');await click('#zoom-in');await click('#han-home')
 await click('#new');await click('[data-slot=save]')
 await p.reload();await click('.resume-game')
 assert.equal(await p.locator('.han-town').count(),5)
 await p.setViewportSize({width:390,height:844})
 await click('#han-home')
 await click('[data-map-group=hanShu]')
 assert.equal(await el('#region-choice').inputValue(),'hanShu')
 console.log('Han guide, government, movement, reload and mobile fit')
 assert.deepEqual(errors,[])
 await p.close()
}

