import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {newGrandGame} from '../engine.js';

const base=process.env.SPQR_PREVIEW_URL||'https://spqr-independent-preview.vercel.app';
const state=newGrandGame('caesar');
state.naval.intel.caesar={'senate-adriatic':{
 owner:'senate',zone:'adriatic',year:state.year,month:state.month,
 source:'harbor',range:[13,17],warshipRange:[0,2],confidence:'low'
}};
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage(),errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
 await page.goto(new URL('/',base).href,{waitUntil:'domcontentloaded'});
 for(const [lang,expected] of [
  ['en',/Harbor watch.*Estimated ships 13–17.*Estimated warships 0–2.*Confidence Low/],
  ['zh',/港口瞭望.*估计船数 13–17.*估计战船 0–2.*可信度 低/]
 ]){
  const content=await page.evaluate(async({state,lang})=>{
   const {renderNavalPanel}=await import('/map-lab/naval-ui.js?v=125');
   const root=document.createElement('main');document.body.append(root);
   renderNavalPanel({state,lang,root,section:'intelligence',onAction:()=>{},onZone:()=>{},onPort:()=>{}});
   const result=root.innerText;root.remove();return result;
  },{state,lang});
  assert.match(content.replaceAll('\n',' '),expected);
 }
 assert.deepEqual(errors,[]);
 console.log('Hosted bilingual naval intelligence shows dated total-hull and warship ranges.');
}finally{await browser.close()}
