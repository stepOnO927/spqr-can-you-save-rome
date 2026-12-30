// Offline integrity check of the inventory recorded by audit-terrain-providers.mjs.
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const atlas=new URL('../map-lab/',import.meta.url);
const ledger=readFileSync(new URL('../docs/non-card-asset-audit.md',import.meta.url),'utf8');
const manifest=JSON.parse(readFileSync(new URL('source/terrain-provider-manifest.json',atlas)));
const providers={};
for(const layer of ['terrain','landcover','shaded-relief','overview-coast']){
 const root=new URL(layer+'/',atlas);
 const names=readdirSync(root,{recursive:true}).filter(file=>/\.(?:webp|png)$/.test(file)).map(file=>file.replaceAll('\\','/'));
 const label='`map-lab/'+layer+'/` ('+names.length.toLocaleString('en-US')+' ';
 assert.ok(names.length&&ledger.includes(label),'Update the asset ledger for '+layer);
 if(layer==='terrain'){
  assert.equal(names.length,manifest.tiles);
  assert.deepEqual(names.sort(),Object.keys(manifest.files).sort());
  for(const name of names){
   const {md5,sources}=manifest.files[name];
   // Match the existing S3 object identifier format, not a security check.
   assert.equal(createHash('md5').update(readFileSync(new URL(name,root))).digest('hex'),md5,name);
   assert.ok(sources.length,name);
   for(const provider of new Set(sources.map(src=>src.split('/')[0])))providers[provider]=(providers[provider]||0)+1;
  }
  assert.deepEqual(providers,manifest.providers);
 }
 console.log(layer,names.length);
}
console.log(providers);
