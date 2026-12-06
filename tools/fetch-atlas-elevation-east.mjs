// Complete the existing Mapzen/AWS Terrarium coverage through 70°E.
// Existing local tiles are reused; source metadata is audited separately.
import {mkdir,readFile,rename,rm,writeFile} from 'node:fs/promises';
import {resolve,join,dirname} from 'node:path';

const root=resolve(import.meta.dirname,'..','map-lab/terrain');
const tileY=(lat,z)=>Math.floor((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*2**z);
const jobs=[];
for(const z of [4,5,6,7]){
 const scale=2**z;
 for(let x=Math.floor(240/360*scale);x<=Math.floor(250/360*scale);x++)
  for(let y=tileY(58,z);y<=tileY(18,z);y++)jobs.push({z,x,y});
}
const signature=Buffer.from([137,80,78,71,13,10,26,10]);
const valid=bytes=>bytes.length>100&&bytes.subarray(0,8).equals(signature);
let next=0,downloaded=0,reused=0;
const failures=[];
async function processTile({z,x,y}){
 const target=join(root,String(z),String(x),`${y}.png`);
 try{if(valid(await readFile(target))){reused++;return}}catch{}
 await mkdir(dirname(target),{recursive:true});
 const url=`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
 for(let attempt=1;attempt<=3;attempt++){
  try{
   const response=await fetch(url,{signal:AbortSignal.timeout(25000)});
   if(!response.ok)throw Error(`HTTP ${response.status}`);
   const bytes=Buffer.from(await response.arrayBuffer());
   if(!valid(bytes))throw Error('invalid PNG');
   await writeFile(target+'.part',bytes);await rename(target+'.part',target);downloaded++;return;
  }catch(error){await rm(target+'.part',{force:true});if(attempt===3)throw Error(`${z}/${x}/${y}: ${error.message}`)}
 }
}
await Promise.all(Array.from({length:8},async()=>{
 while(next<jobs.length){const job=jobs[next++];try{await processTile(job)}catch(error){failures.push(error.message)}}
}));
console.log(JSON.stringify({requested:jobs.length,downloaded,reused,failures}));
if(failures.length)process.exitCode=1;
