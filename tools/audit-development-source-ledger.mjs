// Keep the 84 passage-ledger rows tied to the source links players actually open.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {IDEAS,MATERIALS,BUILDINGS} from '../development.js';

const ledger=await readFile(resolve(import.meta.dirname,'../docs/historical-card-audit.md'),'utf8');
const overview=await readFile(resolve(import.meta.dirname,'../TECH_SOURCE_AUDIT.md'),'utf8');
const catalog=[...MATERIALS,...IDEAS],rows=new Map();
for(const line of ledger.split(/\r?\n/)){
 const match=line.match(/^\|\s*`([^`]+)`\s*\|/);
 if(!match)continue;
 const id=match[1];
 assert.ok(!rows.has(id),`duplicate passage-ledger row: ${id}`);
 rows.set(id,line);
}
const missing=catalog.filter(card=>!rows.has(card.id)).map(card=>card.id);
const stale=catalog.flatMap(card=>[card.source,...(card.additionalSources||[])]
 .filter(ref=>!rows.get(card.id)?.includes(']('+ref.url+')'))
 .map(ref=>({id:card.id,current:ref.url})));
for(const building of BUILDINGS.filter(item=>item.additionalSources?.length)){
 for(const ref of [building.source,...building.additionalSources]){
  assert.ok(rows.get(building.id)?.includes(']('+ref.url+')'),building.id+' missing '+ref.url);
 }
}
const buildingIds=new Set(BUILDINGS.map(building=>building.id));
const orphan=[...rows.keys()].filter(id=>!catalog.some(card=>card.id===id)&&!buildingIds.has(id));
assert.deepEqual({missing,stale,orphan},{missing:[],stale:[],orphan:[]});
// The narrative audit is older and intentionally covers selected cards, but
// each exact card row must still identify the link shown in the game today.
const catalogById=new Map(catalog.map(card=>[card.id,card]));
const overviewRows=overview.split(/\r?\n/).map(line=>({line,id:line.match(/^\|\s*`([^`]+)`\s*\|/)?.[1]})).filter(row=>catalogById.has(row.id));
const overviewStale=overviewRows.filter(({line,id})=>!line.includes(`](${catalogById.get(id).source.url})`)).map(row=>row.id);
assert.deepEqual(overviewStale,[],`narrative audit source links differ from the live encyclopedia`);
console.log(JSON.stringify({cards:catalog.length,rows:rows.size,matched:catalog.length,overviewMatched:overviewRows.length}));
