// Keep the campaign map's full source note readable beside its controls.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const output=resolve(root,'outputs','main-map-attribution-layout');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const errors=[];
try{
 for(const width of [1440,1051,1050,1024,701,700,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}});
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400&&new URL(response.url()).host==='spqr.test')errors.push(`${response.status()} ${response.url()}`)});
  await page.route('http://spqr.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+sep))return route.abort();
   const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'}[extname(file)]||'application/octet-stream';
   try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
  });
  await page.goto('http://spqr.test/',{waitUntil:'domcontentloaded'});
  await page.locator('#entry-continue').click();
  await page.locator('#map-svg .grand-area').first().waitFor();
  async function check(language){
   const layout=await page.evaluate(()=>{
    const credit=document.querySelector('.map-attribution'),toolbar=document.querySelector('.map-toolbar'),map=document.querySelector('.map-wrap');
    const c=credit.getBoundingClientRect(),t=toolbar.getBoundingClientRect(),m=map.getBoundingClientRect();
    return {credit:{left:c.left,top:c.top,right:c.right,bottom:c.bottom,width:c.width},toolbar:{left:t.left,top:t.top,right:t.right,bottom:t.bottom},map:{left:m.left,top:m.top,right:m.right,bottom:m.bottom},scrollWidth:credit.scrollWidth,clientWidth:credit.clientWidth,text:credit.textContent};
   });
   const {credit:c,toolbar:t,map:m}=layout;
   assert.ok(c.width>100&&c.left>=m.left&&c.right<=m.right+1&&c.top>=m.top&&c.bottom<=m.bottom,`${width} ${language} source note stays in map: ${JSON.stringify(layout)}`);
   assert.ok(c.right<=t.left||c.bottom<=t.top||c.top>=t.bottom,`${width} ${language} source note clears toolbar: ${JSON.stringify(layout)}`);
   assert.ok(layout.scrollWidth<=layout.clientWidth+1,`${width} ${language} source note wraps rather than clipping`);
   assert.match(layout.text,/GSHHG/);
  }
  await check('en');
  if(width===1440)await page.screenshot({path:resolve(output,'desktop-en.png')});
  if(width===390){
   await page.locator('#lang').click();await check('zh');await page.screenshot({path:resolve(output,'phone-zh.png')});
   const collisions=await page.locator('#map-svg .grand-place text').evaluateAll(nodes=>{
    const boxes=nodes.map(node=>({name:node.textContent,rect:node.getBoundingClientRect()})).filter(item=>item.rect.width&&item.rect.height);
    return boxes.flatMap((a,i)=>boxes.slice(i+1).filter(b=>a.rect.left<b.rect.right&&a.rect.right>b.rect.left&&a.rect.top<b.rect.bottom&&a.rect.bottom>b.rect.top).map(b=>`${a.name}/${b.name}`));
   });
   console.log(JSON.stringify({width,language:'zh',labelCollisions:collisions}));
  }
  await page.close();
 }
 assert.deepEqual(errors,[]);
 console.log('Main-map source credit fits 1440/1051/1050/1024/701/700/390/320 px, clears controls, and remains bilingual without page or asset errors');
}finally{await browser.close()}
