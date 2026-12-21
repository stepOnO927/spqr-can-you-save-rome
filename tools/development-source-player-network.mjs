// Check cited catalog pages in actual Chrome, using the player's public network path.
// This establishes page availability; passage relevance is a separate historical review.
import {chromium} from 'playwright';
import {MATERIALS,IDEAS,BUILDINGS} from '../development.js';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';

const root=path.resolve(import.meta.dirname,'..');
const sources=new Map();
for(const item of [...MATERIALS,...IDEAS,...BUILDINGS]){
 const source=item.source||MATERIALS.find(material=>material.id===item.tech)?.source;
 if(!source?.url)throw Error(`Missing historical source: ${item.id}`);
 if(!sources.has(source.url))sources.set(source.url,{url:source.url,items:[],sections:[]});
 const record=sources.get(source.url);
 record.items.push(item.id);
 if(new URL(source.url).hostname==='adfonteslibrary.org'){
  const section=source.title.match(/\d+\.\d+/)?.[0];
  if(!section||!new URL(source.url).hash)throw Error('No passage locator for '+item.id);
  if(!record.sections.includes(section))record.sections.push(section);
 }
}
const queue=[...sources.values()],results=[];
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const context=await browser.newContext({viewport:{width:1280,height:800}});
await context.route(/\.(?:png|jpg|jpeg|webp|gif|svg|woff2?|mp4)(?:\?|$)/i,route=>route.abort());
const blockedPattern=/(?:just a moment|verify you are human|access denied|web page blocked|url you requested has been blocked|checking your browser|captcha|enable javascript to continue)/i;
async function check(source){
 const page=await context.newPage();
 try{
  const response=await page.goto(source.url,{waitUntil:'domcontentloaded',timeout:22000});
  let body=await page.locator('body').innerText({timeout:4000}).catch(()=>''),title=await page.title();
  if(body.trim().length<200){await page.waitForTimeout(1200);body=await page.locator('body').innerText({timeout:4000}).catch(()=>body)}
  const anchor=new URL(source.url).hash.slice(1);
  const target=anchor&&!anchor.startsWith('page=')?await page.evaluate(({id,sections})=>{
   const element=document.getElementById(id)||document.getElementsByName(id)[0];
   if(!element)return 'missing';
   if(!element.getClientRects().length||getComputedStyle(element).visibility==='hidden')return 'hidden';
   const reference=element.querySelector('.ref')?.textContent?.trim();
   return sections.every(section=>section===reference)?'visible':'wrong section';
  },{id:anchor,sections:source.sections}):null;
  const result={...source,target,status:response?.status()??null,contentType:response?.headers()['content-type']??'',finalUrl:page.url(),title,bodyLength:body.trim().length,blocked:blockedPattern.test(`${title}\n${body.slice(0,1600)}`)||/under construction/i.test(title)&&body.trim().length<300,excerpt:body.trim().slice(0,220).replaceAll(/\s+/g,' ')};
  return result;
 }catch(error){return {...source,status:null,finalUrl:page.url(),error:String(error?.message||error).split('\n')[0]}}
 finally{await page.close()}
}
try{
 await Promise.all(Array.from({length:3},async()=>{
  while(queue.length){
   const source=queue.shift();let result=await check(source);
   if(result.error){const retry=await check(source);result=retry.error?{...retry,firstError:result.error}:retry}
   results.push(result);
   const host=new URL(source.url).host;
   console.log(`${String(result.status??'ERR').padStart(3)} ${String(result.bodyLength??0).padStart(6)} ${result.blocked?'BLOCKED ':''}${host} · ${source.items.length} cards`);
  }
 }));
}finally{await browser.close()}
results.sort((a,b)=>a.url.localeCompare(b.url));
const readable=r=>(!r.target||r.target==='visible')&&r.status>=200&&r.status<400&&!r.blocked&&(r.bodyLength>=200||r.contentType?.includes('application/pdf'));
const summary={cards:results.reduce((n,r)=>n+r.items.length,0),visibleTargets:results.filter(r=>r.target==='visible').length,total:results.length,opened:results.filter(readable).length,blocked:results.filter(r=>r.blocked).length,failed:results.filter(r=>!readable(r)).length};
await mkdir(path.join(root,'outputs'),{recursive:true});
await writeFile(path.join(root,'outputs','development-source-player-network.json'),JSON.stringify({checkedAt:new Date().toISOString(),summary,results},null,2));
console.log(JSON.stringify(summary));
if(summary.failed)process.exitCode=1;
