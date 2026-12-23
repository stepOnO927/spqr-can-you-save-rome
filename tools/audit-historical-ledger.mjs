// Compare the maintained passage ledger with the live invention and idea catalog.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {MATERIALS,IDEAS} from '../development.js';

const ledger=(await readFile(new URL('../docs/historical-card-audit.md',import.meta.url),'utf8'))
 .split('### Additional building cards')[0];
const rows=[...ledger.matchAll(/^\| `([a-z0-9-]+)` \|([^|]*)\|([^|]*)\|([^|]*)\|/gm)]
 .map(([,id,passage,scope,status])=>({id,passage,scope,status}));
const catalog=[...MATERIALS,...IDEAS];
assert.equal(catalog.length,84,'The audit assumes the current 34+50 development catalog');
assert.equal(rows.length,catalog.length,'Each development card needs exactly one ledger row');
const byId=new Map(rows.map(row=>[row.id,row]));
assert.equal(byId.size,rows.length,'Duplicate ledger ID');
const missing=[],wrongSource=[],unreviewed=[],missingBilingualContext=[];
for(const card of catalog){
 const row=byId.get(card.id);
 if(!row){missing.push(card.id);continue}
 for(const ref of [card.source,...(card.additionalSources||[])]){
  if(!row.passage.includes(`](${ref?.url})`))wrongSource.push({id:card.id,url:ref?.url});
 }
 if(!/^\s*checked\b/i.test(row.status))unreviewed.push({id:card.id,status:row.status.trim()});
 if(!card.context?.[0]||!card.context?.[1])missingBilingualContext.push(card.id);
}
const extra=rows.filter(row=>!catalog.some(card=>card.id===row.id)).map(row=>row.id);
assert.deepEqual({missing,extra,wrongSource,unreviewed,missingBilingualContext},
 {missing:[],extra:[],wrongSource:[],unreviewed:[],missingBilingualContext:[]});
console.log(JSON.stringify({materials:MATERIALS.length,ideas:IDEAS.length,ledgerRows:rows.length,sourceUrlsMatch:true,firstPassChecked:true,bilingualContext:true}));
