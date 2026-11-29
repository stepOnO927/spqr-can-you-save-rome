// Reconcile every bundled Terrarium PNG with the public upstream object's
// source metadata. This is a provenance audit, not a terrain reconstruction.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises';
import {resolve,relative,join,sep,dirname} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const terrain=resolve(root,'map-lab/terrain');
const partial=resolve(root,'outputs/terrain-provider-manifest.partial.json');
const destination=resolve(root,'map-lab/source/terrain-provider-manifest.json');
const all=(await readdir(terrain,{recursive:true})).filter(name=>name.endsWith('.png')).map(name=>name.replaceAll('\\','/')).sort((a,b)=>a.localeCompare(b));
assert.equal(all.length,3759,'unexpected tile inventory; review the source list before changing the manifest');
const limit=Number(process.env.SPQR_TERRAIN_AUDIT_LIMIT||all.length);
assert.ok(Number.isInteger(limit)&&limit>=1&&limit<=all.length);
let prior={};
try{prior=JSON.parse(await readFile(partial,'utf8'))}catch{}
const entries=new Map(Object.entries(prior).filter(([tile,record])=>all.includes(tile)&&Array.isArray(record?.sources)&&record.md5));
let cursor=0,completed=0,writing=Promise.resolve();
const work=all.slice(0,limit);
async function fetchOne(tile){
 const local=createHash('md5').update(await readFile(join(terrain,...tile.split('/')))).digest('hex');
 const cached=entries.get(tile);
 if(cached?.md5===local)return;
 const url=`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${tile}`;
 for(let attempt=1;attempt<=4;attempt++){
  try{
   const response=await fetch(url,{method:'HEAD',signal:AbortSignal.timeout(20000)});
   if(!response.ok)throw Error(`HTTP ${response.status}`);
   const etag=response.headers.get('etag')?.replaceAll('"','').toLowerCase();
   const header=response.headers.get('x-amz-meta-x-imagery-sources');
   if(!header||!etag||etag!==local)throw Error(`source metadata absent or local MD5 differs from upstream ETag (${etag||'none'} versus ${local})`);
   const sources=header.split(',').map(source=>source.trim()).filter(Boolean);
   if(!sources.every(source=>/^[a-z0-9_-]+\/.+\.tif$/i.test(source)))throw Error(`unrecognized source list: ${header}`);
   entries.set(tile,{md5:local,sources});return;
  }catch(error){if(attempt===4)throw Error(`${tile}: ${error.message}`);await new Promise(done=>setTimeout(done,attempt*700))}
 }
}
async function checkpoint(){
 writing=writing.then(async()=>{await mkdir(dirname(partial),{recursive:true});await writeFile(partial,JSON.stringify(Object.fromEntries([...entries].sort(([a],[b])=>a.localeCompare(b)))))});
 await writing;
}
const errors=[];
await Promise.all(Array.from({length:12},async()=>{
 while(cursor<work.length){
  const tile=work[cursor++];
  try{await fetchOne(tile)}catch(error){errors.push(error.message)}
  completed++;
  if(completed%100===0){await checkpoint();console.log(`${completed}/${work.length} checked; ${errors.length} errors`)}
 }
}));
await checkpoint();
if(errors.length){console.error(errors.slice(0,20).join('\n'));process.exitCode=1}
else if(limit===all.length){
 const tiles=Object.fromEntries([...entries].sort(([a],[b])=>a.localeCompare(b)));
 assert.equal(Object.keys(tiles).length,all.length);
 const providers={};for(const record of Object.values(tiles))for(const source of new Set(record.sources.map(value=>value.split('/')[0])))providers[source]=(providers[source]||0)+1;
 const manifest={dataset:'Mapzen Terrain Tiles on AWS, Terrarium PNG',source:'https://github.com/tilezen/joerd/blob/master/docs/data-sources.md',attribution:'https://github.com/tilezen/joerd/blob/master/docs/attribution.md',verification:'Each local PNG MD5 matched the upstream S3 ETag; source filenames came from x-amz-meta-x-imagery-sources on HEAD.',tiles:all.length,providers,files:tiles};
 await writeFile(destination,JSON.stringify(manifest));
 console.log(JSON.stringify({tiles:manifest.tiles,providers,manifest:relative(root,destination).split(sep).join('/')}));
}else console.log(`${limit} sample tiles verified; full manifest not written`);
