// Inventory where every displayed development effect reaches game rules.
import {IDEAS,BUILDINGS} from '../development.js';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const rules=['development.js','engine.js','recruitment.js','grand-operations.js','national-budget.js','naval.js','reconnaissance.js','character-system.js','local-society.js','grand-campaign.js','grand-campaign-ai.js'];
const files=(await Promise.all(rules.map(async path=>{
 try{return {path,lines:(await readFile(resolve(root,path),'utf8')).split(/\r?\n/)}}
 catch(error){if(error.code==='ENOENT')return null;throw error}
}))).filter(Boolean);
const keys=[...new Set([...IDEAS,...BUILDINGS].flatMap(item=>Object.keys(item.effects||{})))].sort();
const rows=keys.map(key=>{
 const hits=[],owners=[...IDEAS,...BUILDINGS].filter(item=>Object.hasOwn(item.effects||{},key)).map(item=>item.id);
 for(const {path,lines} of files)for(let i=0;i<lines.length;i++){
  if(path==='development.js'&&i<300)continue;
  if(new RegExp(`\\b${key}\\b`).test(lines[i]))hits.push(`${path}:${i+1}`);
 }
 const indirect=[];
 if(!hits.length)for(const {path,lines} of files)for(let i=0;i<lines.length;i++){
  if(path==='development.js'&&i<300)continue;
  if(owners.some(id=>lines[i].includes(`'${id}'`)))indirect.push(`${path}:${i+1}`);
 }
 return {key,owners,direct:hits,indirect};
});
console.log(JSON.stringify({effects:keys.length,unreferenced:rows.filter(row=>!row.direct.length&&!row.indirect.length),idBased:rows.filter(row=>!row.direct.length&&row.indirect.length),rows},null,2));
