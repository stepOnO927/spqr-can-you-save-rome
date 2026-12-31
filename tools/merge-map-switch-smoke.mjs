import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const part=process.argv[2]||'all';
const stages=['map','han','estate','living'];
assert.ok(part==='all'||stages.includes(part));
for(const stage of stages){
 if(part!=='all'&&part!==stage)continue;
 // The estate scenario exercises DOM controls and save/load. Forcing an
 // emulated GPU here can stall the compositor on the animated title screen.
 // Keep the explicit GL backend on the atlas and Han rendering checks.
 const b=await chromium.launch({headless:true,args:stage==='estate'?[]:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  if(stage==='han'){
   await checkHan(b);
   continue;
  }
  const errors=[];
  const p=await b.newPage(stage==='map'?{viewport:{width:1600,height:1000}}:{viewport:{width:1440,height:900},locale:'en-US'});
  p.on('pageerror',e=>errors.push(e.message));
  if(stage==='map'){
   await p.goto('http://127.0.0.1:5173/');await p.locator('.setup-advanced').evaluate(el=>el.open=true);await p.locator('#campaign-guide').uncheck();await p.locator('.setup-advanced').evaluate(el=>el.open=true);await p.locator('#campaign-mandate').check();await p.locator('#start-campaign').click();assert.equal(await p.locator('[data-tab="east"]').count(),1);await p.locator('[data-tab="east"]').click();await p.locator('#new').click();await p.locator('[data-slot="save"]').click();assert.equal(await p.locator('.setup-panel').count(),0);assert.deepEqual(errors,[]);console.log('Optional world map and campaign save work without script errors.')
  }else{
   await p.goto('http://127.0.0.1:5173/?embedded=1');
   if(stage==='estate')await checkWork(p);
   else await checkLiving(p);
  }
  assert.deepEqual(errors,[]);
  await p.close();
 }finally{await b.close()}
}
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


async function checkWork(p){
 const click=s=>p.locator(s).first().click()
 await click('#setup-language')
 await p.locator('.setup-advanced').evaluate(e=>e.open=true)
 await p.selectOption('#faction-choice','senate')
 await click('#start-campaign')
 
 await click('#estate-open')
 await click('.estate-atlas [data-site=italiaS]');
 await p.locator('.estate-dialog h2').dblclick()
 assert.equal(await p.evaluate(()=>window.getSelection().toString()),'')
 await click('[data-value="estate"]')
 await click('[data-value="free"]')
 await click('[data-value="hire"]')
 await click('[data-field=wage][data-value="3"]')
 assert.match(await p.locator('.estate-order').innerText(),/佳酿/)
 assert.equal(await p.locator('.estate-dialog h2').evaluate(el=>el.dispatchEvent(new Event('copy',{bubbles:true,cancelable:true}))),false)
 await click('[data-work]')
 await click('#new')
 await p.selectOption('#slot-choice','2')
 await click('[data-slot=save]')
 assert.deepEqual(await p.evaluate(()=>[
  localStorage.getItem('spqr-last-slot'),JSON.parse(localStorage.getItem('spqr-save-2')).player
 ]),['2','senate'])
 await p.reload({waitUntil:'domcontentloaded'})
 const resume=p.locator('.resume-game')
 assert.match(await resume.innerText(),/2\s*·\s*元老院/)
 await p.waitForFunction(()=>document.fonts.status==='loaded'&&document.querySelector('.living-rome')?.width>300,
  null,{timeout:60000})
 await resume.click()
 await p.locator('.setup-panel').waitFor({state:'detached'})
 await p.locator('#step').waitFor({state:'visible'})
 await click('#step')
 await click('#estate-open')
 console.log(await p.locator('.estate-dialog header').innerText())
 assert.match(await p.locator('.estate-dialog header').innerText(),/7\/12/)
 await click('[data-close]')
 await p.setViewportSize({width:390,height:844})
 
 await click('#estate-open')
 
 await click('.estate-sites [data-site=italiaN]')
 await click('[data-value=keep]')
 await click('[data-work]')
 await click('#step')
 await click('#estate-open')
 assert.equal(await p.locator('.estate-dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+2),true)
 console.log('estate ok')
}

async function checkLiving(p){
 const click=s=>p.locator(s).first().click(),act=async id=>click((await p.locator('dialog.lv-dialog').count()?'.lv-dialog ':'.lv-card ')+'[data-lv="'+id+'"]:visible')
 await click('#setup-language')
 // Exercise the project, law and save controls on the funded travel opening.
 await p.locator('.setup-advanced').evaluate(el=>el.open=true)
 await p.selectOption('#campaign-difficulty','travel')
 await click('#start-campaign')
 
 await act('open')
 
 await act('march')
 assert.equal(await p.locator('#march-destination').inputValue(),'italiaN')
 await click('[data-doctrine=reserve]')
 await click('#confirm-column')
 await click('#step')
 await act('bulletin')
 
 await act('war')
 
 await act('field')
 
 await p.selectOption('[data-district]','narbo')
 await act('work')
 await act('next')
 await act('works')
 // The map can focus a newly occupied or besieged district after advancing.
 // Select a legal work site through the same visible picker as the player.
 const districts=p.locator('.lv-dialog [data-district]')
 const sites=await districts.locator('option').evaluateAll(options=>options.map(o=>o.value))
 const aqueduct=p.locator('.lv-dialog [data-lv="build:0"]')
 for(const site of sites){
  if(await aqueduct.isEnabled())break
  await districts.selectOption(site)
 }
 assert.ok(await aqueduct.isEnabled(),await p.locator('.lv-dialog').innerText())
 await act('build:0')
 await act('council')
 
 await act('law:0')
 await act('road');assert.equal(await p.locator('[data-lv=caravan]').count(),1)
 await act('mill')
 
 await act('close')
 await click('#new');await click('[data-slot=save]');await p.reload();await click('.resume-game')
 await act('works')
 assert.match(await p.locator('.lv-dialog section').innerText(),/◇◇◇◇/)
 await act('close')
 await p.setViewportSize({width:390,height:844})
 
 await click('.lv-compact')
 await act('field')
 
 assert.ok(await p.locator('.lv-dialog').evaluate(x=>x.scrollWidth<=x.clientWidth+1))
 console.log('living world smoke passed')
}
