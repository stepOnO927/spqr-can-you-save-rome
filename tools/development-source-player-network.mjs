// Check cited catalog pages in actual Chrome, using the player's public network path.
// This establishes page availability; passage relevance is a separate historical review.
import {chromium} from 'playwright';
import {MATERIALS,IDEAS,BUILDINGS} from '../development.js';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';

const root=path.resolve(import.meta.dirname,'..');
const sources=new Map();
for(const item of [...MATERIALS,...IDEAS,...BUILDINGS]){
 const card=item.source?item:MATERIALS.find(material=>material.id===item.tech);
 for(const source of [card?.source,...(card?.additionalSources||[])]){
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
}
// Static passages share a document. Verify each fragment in the same DOM.
const documents=new Map(),results=[];
for(const record of sources.values()){
 const url=new URL(record.url);
 const shared=record.sections.length||url.hostname==='www.attalus.org'&&url.pathname.startsWith('/cicero/')&&url.hash;
 const key=shared?record.url.split('#')[0]:record.url;
 if(!documents.has(key))documents.set(key,[]);
 documents.get(key).push(record);
}
const queue=[...documents.values()];
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const context=await browser.newContext({viewport:{width:1280,height:800}});
await context.route(/\.(?:png|jpg|jpeg|webp|gif|svg|woff2?|mp4)(?:\?|$)/i,route=>route.abort());
const blockedPattern=/(?:just a moment|verify you are human|access denied|web page blocked|url you requested has been blocked|checking your browser|captcha|enable javascript to continue)/i;
async function check(group,timeout=22000){
 const page=await context.newPage();
 try{
  const response=await page.goto(group[0].url,{waitUntil:'domcontentloaded',timeout});
  let body=await page.locator('body').innerText({timeout:4000}).catch(()=>''),title=await page.title();
  if(body.trim().length<200&&!response?.headers()['content-type']?.includes('application/pdf')){
   await page.waitForFunction(()=>document.body?.innerText.trim().length>=200,null,{timeout:12000}).catch(()=>{});
   body=await page.locator('body').innerText({timeout:4000}).catch(()=>body);
  }
  const finalUrl=page.url().split("#")[0];
  return await Promise.all(group.map(async source=>{
   const anchor=new URL(source.url).hash.slice(1);
   const target=anchor&&!anchor.startsWith('page=')?await page.evaluate(({id,sections})=>{
    const element=document.getElementById(id)||document.getElementsByName(id)[0];
    if(!element)return 'missing';
    if(!element.getClientRects().length||getComputedStyle(element).visibility==='hidden')return 'hidden';
    const reference=element.querySelector('.ref')?.textContent?.trim();
    return sections.every(section=>section===reference)?'visible':'wrong section';
   },{id:anchor,sections:source.sections}):null;
   const result={...source,target,status:response?.status()??null,contentType:response?.headers()['content-type']??'',finalUrl:group.length>1||source.sections.length?finalUrl+new URL(source.url).hash:page.url(),title,bodyLength:body.trim().length,blocked:blockedPattern.test(`${title}\n${body.slice(0,1600)}`)||/under construction/i.test(title)&&body.trim().length<300,excerpt:body.trim().slice(0,220).replaceAll(/\s+/g,' ')};
   return result;
  }));
 }catch(error){return group.map(source=>({...source,status:null,finalUrl:page.url(),error:String(error?.message||error).split('\n')[0]}))}
 finally{await page.close()}
}
try{
 await Promise.all(Array.from({length:3},async()=>{
  while(queue.length){
   const group=queue.shift();let batch=await check(group);
   if(batch[0].error){
    const firstError=batch[0].error;
    batch=await check(group,90000);
    for(const result of batch)if(result.error)result.firstError=firstError;
   }
   results.push(...batch);
   const result=batch[0],host=new URL(result.url).host;
   console.log(`${String(result.status??'ERR').padStart(3)} ${String(result.bodyLength??0).padStart(6)} ${result.blocked?'BLOCKED ':''}${host} · ${group.length} links`);
  }
 }));
}finally{await browser.close()}
results.sort((a,b)=>a.url.localeCompare(b.url));
const readable=r=>(!r.target||r.target==='visible')&&r.status>=200&&r.status<400&&!r.blocked&&(r.bodyLength>=200||r.contentType?.includes('application/pdf'));
const summary={cards:new Set(results.flatMap(r=>r.items)).size,citations:results.reduce((n,r)=>n+r.items.length,0),visibleTargets:results.filter(r=>r.target==='visible').length,total:results.length,opened:results.filter(readable).length,blocked:results.filter(r=>r.blocked).length,failed:results.filter(r=>!readable(r)).length};
await mkdir(path.join(root,'outputs'),{recursive:true});
await writeFile(path.join(root,'outputs','development-source-player-network.json'),JSON.stringify({checkedAt:new Date().toISOString(),summary,results},null,2));
console.log(JSON.stringify(summary));
if(summary.failed)process.exitCode=1;
