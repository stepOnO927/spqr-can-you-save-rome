// Keep the 84 passage-ledger rows tied to the source links players actually open.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {IDEAS,MATERIALS,BUILDINGS} from '../development.js';

const ledger=await readFile(resolve(import.meta.dirname,'../docs/historical-card-audit.md'),'utf8');
const catalog=[...MATERIALS,...IDEAS],rows=new Map();
for(const line of ledger.split(/\r?\n/)){
 const match=line.match(/^\|\s*`([^`]+)`\s*\|/);
 if(!match)continue;
 const id=match[1];
 assert.ok(!rows.has(id),`duplicate passage-ledger row: ${id}`);
 rows.set(id,line);
}
const missing=catalog.filter(card=>!rows.has(card.id)).map(card=>card.id);
const stale=catalog.filter(card=>rows.has(card.id)&&!rows.get(card.id).includes(`](${card.source.url})`)).map(card=>({id:card.id,current:card.source.url}));
const buildingIds=new Set(BUILDINGS.map(building=>building.id));
const orphan=[...rows.keys()].filter(id=>!catalog.some(card=>card.id===id)&&!buildingIds.has(id));
assert.deepEqual({missing,stale,orphan},{missing:[],stale:[],orphan:[]});
console.log(JSON.stringify({cards:catalog.length,rows:rows.size,matched:catalog.length}));
