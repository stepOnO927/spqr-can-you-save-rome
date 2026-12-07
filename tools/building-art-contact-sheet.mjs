import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {BUILDINGS} from '../development.js';
import {buildingIllustration} from '../tech-art.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'outputs','building-art-contact-sheet.png');
await mkdir(path.dirname(output),{recursive:true});
const cards=BUILDINGS.map(building=>`<article><div class="art">${buildingIllustration(building)}</div><strong>${building.name[0]}</strong><span>${building.id}</span><small>From ${building.tech}</small></article>`).join('');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1050},deviceScaleFactor:1});
 await page.setContent(`<html><head><style>body{margin:0;padding:24px;background:#e5dcc2;color:#332b21;font-family:Georgia,serif}h1{margin:0 0 18px;font-size:28px}.grid{display:grid;grid-template-columns:repeat(6,1fr);gap:12px}article{height:170px;background:#f4ebd6;border:1px solid #bca988;box-shadow:0 2px 4px #776b5529;padding:10px;display:flex;flex-direction:column;align-items:center;text-align:center}.art{width:90px;height:90px;display:grid;place-items:center}.art svg{width:90px;height:90px}.tech-art-frame{fill:#ede0bd;stroke:#8b6b47;stroke-width:1.2}.tech-art-mark{fill:none;stroke:#644829;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.tech-art-building-corners{fill:none;stroke:#9b7955;stroke-width:1.2}strong{font-size:14px;margin:3px 0}span,small{font:11px Arial,sans-serif;color:#655747}small{margin-top:3px}</style></head><body><h1>SPQR · Constructible Building Drawings (33)</h1><div class="grid">${cards}</div></body></html>`);
 await page.screenshot({path:output,fullPage:true});
 console.log(output);
}finally{await browser.close()}
