// Rasterize the exact bundled GSHHG land geometry into a Mercator alpha mask
// for a coast-clipped, dynamically colored political wash. Modern shoreline;
// no ancient border is inferred. The generated bitmap contains no color.
import {resolve} from 'node:path';
import {chromium} from 'playwright';
import land from '../mediterranean-land.js';

const width=2048,height=1024,bounds=[-20,18,70,58];
const mercator=lat=>Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));
const top=mercator(bounds[3]),bottom=mercator(bounds[1]);
const x=lon=>(lon-bounds[0])/(bounds[2]-bounds[0])*width;
const y=lat=>(top-mercator(lat))/(top-bottom)*height;
const outside=ring=>{
 let west=Infinity,east=-Infinity,south=Infinity,north=-Infinity;
 for(const [lon,lat] of ring){west=Math.min(west,lon);east=Math.max(east,lon);south=Math.min(south,lat);north=Math.max(north,lat)}
 return east<bounds[0]||west>bounds[2]||north<bounds[1]||south>bounds[3];
};
const paths=[];
for(const feature of land.features){
 const polygons=feature.geometry.type==='Polygon'?[feature.geometry.coordinates]:feature.geometry.coordinates;
 for(const polygon of polygons){
  if(outside(polygon[0]))continue;
  const rings=polygon.map(ring=>`M${ring.map(([lon,lat])=>`${x(lon).toFixed(2)} ${y(lat).toFixed(2)}`).join('L')}Z`).join('');
  paths.push(`<path d="${rings}"/>`);
 }
}
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><g fill="white" fill-rule="evenodd">${paths.join('')}</g></svg>`;
const output=resolve(process.env.SPQR_MASK_OUTPUT||'map-lab/political-land-mask.png');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
let png;
try{
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
 await page.setContent(svg);
 png=await page.locator('svg').screenshot({path:output,omitBackground:true});
}finally{await browser.close()}
console.log(JSON.stringify({output,features:paths.length,svgBytes:Buffer.byteLength(svg),pngBytes:png.length,width,height,bounds}));
