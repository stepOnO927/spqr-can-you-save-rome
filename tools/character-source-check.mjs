// Opt-in online check. Only the public source links are requested.
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {CHARACTER_CATALOG as people} from '../characters.js';

const directory=new URL('../assets/portraits/',import.meta.url);
const credits=await readFile(new URL('SOURCES.md',directory),'utf8');
const files=new Set((await readdir(directory)).filter(name=>/\.(jpg|png)$/.test(name)));
const pages=new Map();
const terms={
 caesar:'Rubicon',pompey:'Pompey',antony:'Antony',cicero:'Cicero',cato:'Cato',
 lepidus:'Lepidus',scipio:'Scipio',labienus:'Labienus',ptolemy:'Ptolomaeus',cleopatra:'Cleopatra',
 pacorus:'Pacorus',artavasdes:'Artavasdes',orodes:'Hyrodes',juba:'Juba',bocchus:'Bocchus',
 bogud:'Bogud',deiotarus:'Deiotarus',pharnaces:'Pharnaces',mamurra:'Mamurra',varro:'Varro'
};
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const local=await browser.newPage();
 let checked=0;
 for(const [id,person] of Object.entries(people)){
  const url=person.source;
  assert.equal(new URL(url).protocol,'https:');
  assert.ok(credits.split('\n').some(line=>line.startsWith('| '+id+' |')&&line.includes(url)),id);
  if(!pages.has(url))pages.set(url,[]);
  pages.get(url).push(id);
  if(['mamurra','varro'].includes(id))continue;
  for(const [suffix,width] of [['-master.png',0],['.jpg',512],['-128.jpg',128],['-64.jpg',64]]){
   const name=id+suffix;
   assert.ok(files.delete(name),name);
   const bytes=await readFile(new URL(name,directory));
   const dimensions=await local.evaluate(async src=>{
    const image=new Image();
    image.src=src;
    await image.decode();
    return [image.naturalWidth,image.naturalHeight];
   },'data:image/'+(width?'jpeg':'png')+';base64,'+bytes.toString('base64'));
   if(width)assert.deepEqual(dimensions,[width,width],name);
   else assert.ok(Math.min(...dimensions)>=512,name);
   checked++;
  }
 }
 assert.deepEqual([...files],[]);
 await local.close();
 console.log(checked+' portrait files decoded');
 const queue=[...pages],failures=[];
 await Promise.all(Array.from({length:3},async()=>{
  while(queue.length){
   const [url,ids]=queue.shift(),page=await browser.newPage();
   try{
    const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:35000});
    assert.equal(response.status(),200);
    const body=await page.locator('body').innerText({timeout:8000});
    for(const id of ids)assert.ok(body.toLowerCase().includes(terms[id].toLowerCase()),id+' text missing');
    const hash=new URL(url).hash.slice(1);
    if(hash)assert.ok(await page.evaluate(h=>!!(document.getElementById(h)||document.getElementsByName(h)[0]),hash),'missing anchor '+hash);
    console.log(ids.join(', '),await page.title());
   }catch(error){failures.push([url,error.message])}
   finally{await page.close()}
  }
 }));
 assert.deepEqual(failures,[]);
 console.log(Object.keys(people).length+' people, '+pages.size+' source targets');
}finally{await browser.close()}
