import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {newGrandGame,proposeKnowledgeSale} from '../engine.js';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const base=process.env.SPQR_PREVIEW_URL||'http://spqr.test';
const width=Number(process.env.SPQR_TREE_WIDTH)||1440;
const compact=width<=700;
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width,height:900}});
try{
 if(!process.env.SPQR_PREVIEW_URL)await page.route('http://spqr.test/**',async route=>{
  const url=new URL(route.request().url()),file=resolve(root,'.'+(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname));
  if(!file.startsWith(root+sep)){await route.abort();return}
  const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'}[extname(file)]||'application/octet-stream';
  try{await route.fulfill({status:200,contentType:mime,body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto(new URL('/',base).href,{waitUntil:'domcontentloaded'});
 const state=newGrandGame('senate');state.relations['egypt:senate']=20;proposeKnowledgeSale(state,'egypt','senate','material','water-control');
 await page.evaluate(value=>{localStorage.setItem('spqr-lang','zh');sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state:value}))},state);
 await page.goto(new URL('/map-lab/',base).href,{waitUntil:'domcontentloaded'});
 if(width<=700)await page.locator('#mobile-menu').click();
 await page.locator('#development').click();
 await page.locator('[data-dev-jump="trade"]').click();
 const tradeScroll=await page.locator('.selection').evaluate(panel=>panel.scrollTop);
 if(tradeScroll<=0)throw Error('Atlas family navigation did not scroll the panel');
 const crossFamily=page.locator('[data-dev-lane="military"] .dev-prereq-link[href="#tech-metal-extraction"]');
 if(compact)await crossFamily.locator('xpath=ancestor::article[1]').locator('.dev-node-toggle').click();
 await crossFamily.click();
 const position=await page.locator('#tech-metal-extraction').evaluate(card=>{const panel=card.closest('.selection'),nav=document.querySelector('.dev-lane-nav').getBoundingClientRect(),rect=card.getBoundingClientRect(),tree=card.closest('.dev-tree'),steps=card.closest('.dev-tree-steps');return {cardTop:rect.top,cardBottom:rect.bottom,cardLeft:rect.left,cardRight:rect.right,navBottom:nav.bottom,panelTop:panel.getBoundingClientRect().top,panelBottom:panel.getBoundingClientRect().bottom,treeLeft:tree.getBoundingClientRect().left,treeRight:tree.getBoundingClientRect().right,treeScrollLeft:tree.scrollLeft,laneWidth:steps.scrollWidth,scrollTop:panel.scrollTop,scrollHeight:panel.scrollHeight,clientHeight:panel.clientHeight}});
 const contrast=async()=>page.evaluate(()=>{
  const rgb=value=>value.match(/\d+/g).slice(0,3).map(Number),luminance=value=>rgb(value).map(channel=>{const x=channel/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,part,index)=>sum+part*[.2126,.7152,.0722][index],0);
  const ratio=(front,back)=>{const a=luminance(getComputedStyle(front).color),b=luminance(getComputedStyle(back).backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
  const card=document.querySelector('#tech-metal-extraction'),paragraph=card.querySelector('.dev-card-body>p:not(.dev-prerequisite)'),status=document.querySelector('.selection .dev-status'),tree=document.querySelector('.dev-tree'),panel=document.querySelector('.selection');
  return {card:ratio(paragraph,card),status:ratio(status,status),paragraph:getComputedStyle(paragraph).color,treeWidth:Math.round(tree.getBoundingClientRect().width),panelWidth:Math.round(panel.getBoundingClientRect().width)};
 });
 const chineseContrast=await contrast();
 if(chineseContrast.card<4.5||chineseContrast.status<4.5)throw Error(`Chinese atlas research text lacks contrast: ${JSON.stringify(chineseContrast)}`);
 await page.screenshot({path:`outputs/atlas-development-tree-${width}.png`});
 console.log(JSON.stringify(position));
 if(position.cardTop<position.navBottom-1||position.cardTop>=position.panelBottom)throw Error('Atlas prerequisite is obscured after navigation');
 if(position.cardLeft<position.treeLeft-1||position.cardRight>position.treeRight+1)throw Error('Atlas prerequisite is horizontally obscured after navigation');
 if(width>700&&position.treeScrollLeft>1)throw Error('Shorter destination lane kept unrelated horizontal scroll and left blank space');
 const pan=page.locator('[data-tree-pan="right"]'),panBox=await pan.boundingBox();
 if(!panBox||panBox.y<position.panelTop-1||panBox.y+panBox.height>position.navBottom-1||panBox.x<0||panBox.x+panBox.width>width)throw Error(`Research stage controls disappear after prerequisite navigation: ${JSON.stringify({panBox,position})}`);
 if(await pan.isDisabled())throw Error('Later research stages cannot be reached from the selected card');
 await pan.click();
 if(compact){
  await page.waitForFunction(previous=>document.querySelector('.selection').scrollTop>previous,position.scrollTop);
  const afterRight=await page.locator('.selection').evaluate(panel=>panel.scrollTop);
  await page.locator('[data-tree-pan="left"]').click();
  await page.waitForFunction(previous=>document.querySelector('.selection').scrollTop<previous,afterRight);
 }else{
  await page.waitForFunction(previous=>document.querySelector('.dev-tree').scrollLeft>previous,position.treeScrollLeft);
  await page.locator('[data-tree-pan="left"]').click();
  await page.waitForFunction(previous=>Math.abs(document.querySelector('.dev-tree').scrollLeft-previous)<2,position.treeScrollLeft);
 }
 await page.locator('.dev-reference summary').click();
 if(await page.locator('.dev-reference-art svg').count()!==33)throw Error('Atlas building illustrations are missing');
 if(!await page.locator('[data-building-reference="milestone"]').textContent().then(text=>text.includes('史料来源: Plutarch, Life of Caius Gracchus 7.2')))throw Error('Atlas building source title is missing in Chinese');
 const referenceColors=await page.locator('[data-building-reference="milestone"]').evaluate(article=>({title:getComputedStyle(article.querySelector('b')).color,description:getComputedStyle(article.querySelector('p')).color}));
 if(referenceColors.title!=='rgb(59, 46, 33)'||referenceColors.description!=='rgb(75, 58, 41)')throw Error(`Atlas building text lacks dark contrast: ${JSON.stringify(referenceColors)}`);
 await page.locator('[data-building-reference="milestone"]').scrollIntoViewIfNeeded();
 await page.screenshot({path:`outputs/atlas-building-reference-${width}.png`});
 await page.locator('#language').click();
 const englishContrast=await contrast();
 if(englishContrast.card<4.5||englishContrast.status<4.5)throw Error(`English atlas research text lacks contrast: ${JSON.stringify(englishContrast)}`);
 console.log(JSON.stringify({chineseContrast,englishContrast}));
}finally{await browser.close()}
