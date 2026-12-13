import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {IDEAS,MATERIALS} from '../development.js';
import {techIllustration} from '../tech-art.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'docs','images');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
 const groups=[['materials',MATERIALS],['ideas-a',IDEAS.slice(0,25)],['ideas-b',IDEAS.slice(25)]];
 for(const [name,items] of groups){
  const cards=items.map(item=>`<article><div class="art">${techIllustration(item)}</div><strong>${item.name[0]}</strong><span>${item.name[1]}</span><small>${item.id}</small></article>`).join('');
  await page.setContent(`<html><head><meta charset="utf-8"><style>body{margin:0;padding:24px;background:#e5dcc2;color:#332b21;font-family:Georgia,serif}h1{margin:0 0 18px;font-size:28px}.grid{display:grid;grid-template-columns:repeat(6,1fr);gap:12px}article{height:170px;background:#f4ebd6;border:1px solid #bca988;box-shadow:0 2px 4px #776b5529;padding:10px;display:flex;flex-direction:column;align-items:center;text-align:center}.art{width:90px;height:90px;display:grid;place-items:center}.art svg{width:90px;height:90px}.tech-art-frame{fill:#ede0bd;stroke:#8b6b47;stroke-width:1.2}.tech-art-mark{fill:none;stroke:#644829;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}strong{font-size:13px;margin:3px 0}span,small{font:11px Arial,sans-serif;color:#655747}small{margin-top:3px}</style></head><body><h1>SPQR · ${name} (${items.length})</h1><div class="grid">${cards}</div></body></html>`);
  const target=path.join(output,`phase-xiv-development-art-${name}-2026-12-13.png`);
  await page.screenshot({path:target,fullPage:true});
  console.log(target);
 }
}finally{await browser.close()}
