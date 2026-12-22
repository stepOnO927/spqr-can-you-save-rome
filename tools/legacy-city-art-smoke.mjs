import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..'),base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const output=resolve(root,'outputs','legacy-city-art');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[],missing=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('response',response=>{if(response.status()>=400)missing.push(`${response.status()} ${response.url()}`)});
try{
 if(base==='http://spqr.test')await page.route('http://spqr.test/**',async route=>{
  const pathname=new URL(route.request().url()).pathname;
  const file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  if(!file.startsWith(root+sep)){await route.abort();return}
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.addInitScript(()=>{if(!localStorage.getItem('spqr-lang'))localStorage.setItem('spqr-lang','en');if(!localStorage.getItem('spqr-legacy-profile-v1'))localStorage.setItem('spqr-legacy-profile-v1',JSON.stringify({coins:2000,buildings:[],rewards:['founder-grant']}))});
 await page.goto(new URL('/legacy/',base).href,{waitUntil:'load'});
 assert.ok((await page.locator('.city-ground').evaluate(el=>getComputedStyle(el).backgroundImage)).includes('republican-rome-city.webp'));
 assert.equal(await page.locator('.city-building.built .city-miniature').count(),3,'The three starting buildings should appear as architecture');
 assert.equal(await page.locator('.city-building.foundation .city-miniature').count(),0,'Unpurchased sites should remain foundations');
 const inspectSites=async()=>{
  for(const width of [320,390,600,750,751,800,901,1024,1440,1920]){
   await page.setViewportSize({width,height:900});
   const issues=await page.evaluate(()=>{
    const rect=el=>el.getBoundingClientRect(),city=rect(document.querySelector('.city-ground'));
    const buttons=[...document.querySelectorAll('.city-building')],issues=[];
    for(const [i,button] of buttons.entries()){
     const a=rect(button),name=button.dataset.building;
     if(a.left<city.left||a.right>city.right||a.top<city.top||a.bottom>city.bottom)issues.push('outside '+name);
     for(const other of buttons.slice(i+1)){
      const b=rect(other);
      if(a.right>b.left&&a.left<b.right&&a.top<b.bottom&&a.bottom>b.top)issues.push(name+' / '+other.dataset.building);
     }
    }
    if(document.documentElement.scrollWidth>innerWidth+1)issues.push('viewport');
    return issues;
   });
   assert.deepEqual(issues,[],width+'px: '+issues.join(', '));
  }
 };
 await inspectSites();
 assert.equal(await page.locator('.city-foundation').count(),9);
 await page.setViewportSize({width:1440,height:900});
 await page.screenshot({path:resolve(output,'desktop-foundations.png')});
 await page.locator('#nav-city').click();
 await page.setViewportSize({width:320,height:844});
 const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spqr-legacy-profile-v1')));
 const before=(await profile()).coins;
 await page.locator('.city-building.circus').click();
 assert.ok(await page.locator('[data-buy="circus"]').isDisabled());
 assert.equal((await profile()).coins,before);
 await page.locator('.city-plan [data-building="temple"]').click();
 await page.locator('[data-buy="temple"]').click();
 assert.equal((await profile()).coins,before-450);
 await page.locator('.city-building.circus').click();
 await page.locator('#nav-lang').click();
 assert.match(await page.locator('.plan-budget').innerText(),/550/);
 await page.screenshot({path:resolve(output,'construction-preview-zh.png'),fullPage:true});
 await page.locator('[data-buy="circus"]').click();
 assert.ok(await page.locator('.city-building.built.circus:focus').isVisible());
 await page.reload({waitUntil:'domcontentloaded'});
 assert.equal(await page.locator('.city-building.built.circus .city-miniature').count(),1);
 assert.equal((await profile()).coins,before-1000);
 await page.locator('.city-building.palace').click();
 assert.ok(await page.locator('[data-buy="palace"]').isDisabled());
 assert.match(await page.locator('.plan-budget').innerText(),/200 ◉/);
 await page.locator('#nav-city').click();
 await page.locator('#nav-lang').click();
 await page.setViewportSize({width:1440,height:900});
 await page.evaluate(()=>localStorage.removeItem('spqr-legacy-profile-v1'));
 await page.reload({waitUntil:'domcontentloaded'});

 await page.locator('#nav-shop').click();
 await page.locator('[data-buy="museum"]').click();
 await page.locator('[data-buy="temple"]').click();
 await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
 assert.ok(await page.evaluate(()=>window.scrollY)>100,'the long shop can leave the player scrolled down');
 await page.locator('#nav-city').click();
 assert.equal(await page.evaluate(()=>window.scrollY),0,'returning to the city should show its title from the top');
 assert.equal(await page.locator('.city-building.museum.built').count(),1);
 assert.equal(await page.locator('.city-building.temple.built').count(),1);
 assert.equal(await page.locator('.city-building.built .city-miniature').count(),5,'Purchases should visibly add buildings');
 await page.screenshot({path:resolve(output,'desktop-grown.png')});
 await page.reload({waitUntil:'domcontentloaded'});
 assert.equal(await page.locator('.city-building.museum.built').count(),1,'Purchased museum must remain on the city after reload');
 assert.equal(await page.locator('.city-building.temple.built').count(),1,'Purchased temple must remain on the city after reload');
 assert.equal(await page.locator('.city-building.built .city-miniature').count(),5,'Building art must survive reload');
 await page.locator('#nav-lang').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:resolve(output,'mobile-grown-zh.png'),fullPage:true});
 const layouts=[];
 for(const width of [390,320]){
  await page.setViewportSize({width,height:844});
  const layout=await page.evaluate(()=>{
   const sites=[...document.querySelectorAll('.city-building')].map(el=>({id:el.dataset.building,rect:el.getBoundingClientRect()}));
   const overlaps=[];
   for(let i=0;i<sites.length;i++)for(let j=i+1;j<sites.length;j++){
    const a=sites[i].rect,b=sites[j].rect;
    if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>3&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>3)overlaps.push(`${sites[i].id}/${sites[j].id}`);
   }
   return {viewport:innerWidth,scroll:document.documentElement.scrollWidth,sites:sites.length,overlaps};
  });
  assert.ok(layout.scroll<=layout.viewport+1,JSON.stringify(layout));
  assert.equal(layout.sites,12);
  assert.deepEqual(layout.overlaps,[]);
  layouts.push(layout);
 }
 await page.evaluate(()=>scrollTo(0,0));
 await page.screenshot({path:resolve(output,'mobile-320-grown-zh.png'),fullPage:true});
 await inspectSites();
 await page.setViewportSize({width:320,height:844});

 await page.locator('[data-building="temple"]').click();
 assert.ok(await page.locator('.temple-festival').isVisible(),'An unlocked landmark must still open its activity at phone size');
 await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
 await page.locator('#back-city').click();
 assert.equal(await page.evaluate(()=>window.scrollY),0,'the phone building panel should return to the city title');
 await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
 await page.locator('#nav-shop').click();
 assert.equal(await page.evaluate(()=>window.scrollY),0,'the phone shop should open at its title');
 const profileText=await page.evaluate(()=>JSON.stringify({kind:'spqr-legacy-profile',version:2,profile:JSON.parse(localStorage.getItem('spqr-legacy-profile-v1'))}));
 await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
 await page.locator('#profile-file').setInputFiles({name:'city-round-trip.json',mimeType:'application/json',buffer:Buffer.from(profileText)});
 assert.equal(await page.evaluate(()=>window.scrollY),0,'importing a city from the shop should return to the city title');
 assert.equal(await page.locator('.city-building').count(),12);
 await page.evaluate(()=>{
  const key='spqr-legacy-profile-v1',profile=JSON.parse(localStorage.getItem(key));
  profile.archive=[{id:'finished-campaign',year:-48,month:3,result:'victory',faction:'caesar',territories:18,battles:1,summary:{method:'military',wins:1,losses:0},battleHistory:[{year:-48,month:3,region:'roma',attacker:'caesar',defender:'senate',winner:'caesar',casualties:120,commander:['Caesar','凯撒']}]}];
  localStorage.setItem(key,JSON.stringify(profile));
 });
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#nav-archive').click();
 assert.ok(await page.getByText('阵营胜绩').isVisible());
 await page.locator('.archive-details summary').click();
 assert.ok(await page.getByText('战斗纪事').isVisible());
 assert.ok(await page.getByText(/己方伤亡 120/).isVisible());
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Chinese mobile archive must fit the viewport');
 await page.screenshot({path:resolve(output,'archive-mobile-zh.png'),fullPage:true});
 await page.locator('#nav-lang').click();
 assert.ok(await page.getByText('Faction victories').isVisible());
 await page.locator('.archive-details summary').click();
 assert.ok(await page.getByText('Battle history').isVisible());
 assert.ok(await page.getByText(/own losses 120/).isVisible());
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'English mobile archive must fit the viewport');
 await page.screenshot({path:resolve(output,'archive-mobile-en.png'),fullPage:true});
 // The large purse is confined to this isolated layout fixture.
 await page.evaluate(()=>{const key='spqr-legacy-profile-v1',p=JSON.parse(localStorage.getItem(key));p.coins=8000;localStorage.setItem(key,JSON.stringify(p))});
 await page.reload();
 await page.locator('#nav-shop').click();
 for(const id of ['camp','circus','library','harbor','court','intelligence','palace'])await page.locator('[data-buy="'+id+'"]').click();
 await page.locator('#nav-city').click();
 assert.equal(await page.locator('.city-building.built .city-miniature').count(),12);
 await inspectSites();
 await page.locator('#nav-lang').click();
 await inspectSites();
 await page.setViewportSize({width:320,height:620});
 await page.mouse.move(1,1);
 await page.evaluate(()=>scrollTo(0,0));
 await page.screenshot({path:resolve(output,'city-complete-mobile-zh.png'),fullPage:true});
 const models=await page.locator('.city-miniature').evaluateAll(nodes=>nodes.map(el=>el.innerHTML));
 assert.equal(new Set(models).size,12);
 assert.ok(models.every(svg=>!svg.includes('NaN')&&!svg.includes('undefined')));
 await page.locator('#nav-city').focus();
 const visited=new Set();
 for(let i=0;i<24;i++){
  await page.keyboard.press('Tab');
  const result=await page.evaluate(()=>{
   const el=document.activeElement;
   if(!el.matches('.city-building'))return null;
   const box=el.getBoundingClientRect(),head=document.querySelector('.hub-header').getBoundingClientRect();
   return {id:el.dataset.building,visible:box.top>=head.bottom&&box.bottom<=innerHeight};
  });
  if(result)visited.add(result.id);
  if(result)assert.ok(result.visible,'Hidden keyboard focus on '+result.id);
 }
 assert.equal(visited.size,12);
 await page.evaluate(()=>{document.activeElement.blur();scrollTo(0,0)});
 await page.setViewportSize({width:1440,height:900});
 await page.mouse.move(1,1);
 await page.screenshot({path:resolve(output,'city-complete-zh.png'),fullPage:true});
 assert.deepEqual(errors,[]);
 assert.deepEqual(missing,[]);
 console.log(JSON.stringify({base,output,layouts,errors,missing}));
}finally{await browser.close()}
