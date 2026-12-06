// Regional overlay from Natural Earth SR_LR (public-domain shaded relief).
// Supply local crops of the 16,200 × 8,100 SR_LR.tif at 58°N..18°N.
// In Pillow: Image.open('SR_LR.tif').crop((7200,1440,10800,3240)).save('sr-med.png').
// For --east: crop((10800,1440,11250,3240)).save('sr-east.png').
// Natural Earth source: https://www.naturalearthdata.com/downloads/10m-raster-data/10m-shaded-relief/
// The source ZIP and TIFF are intentionally not committed.
import {chromium} from 'playwright';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const east=process.argv.includes('--east');
const crop=resolve(root,east?'outputs/downloads/sr-east.png':'outputs/downloads/sr-med.png');
const destination=resolve(root,'map-lab/shaded-relief');
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage();
await page.route('http://spqr.test/**',async route=>{
 const pathname=new URL(route.request().url()).pathname;
 if(pathname==='/')return route.fulfill({contentType:'text/html',body:'<html><body></body></html>'});
 if(pathname==='/shade.png')return route.fulfill({contentType:'image/png',body:await readFile(crop)});
 return route.abort();
});
try{
 await page.goto('http://spqr.test/');
 await page.evaluate(async()=>{
  const image=new Image();image.src='/shade.png';await image.decode();
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
  const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(image,0,0);
  window.shade={width:image.width,height:image.height,pixels:context.getImageData(0,0,image.width,image.height).data};
 });
 const merc=lat=>Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));
 const inverse=value=>(2*Math.atan(Math.exp(value))-Math.PI/2)*180/Math.PI;
 const top=merc(58),bottom=merc(18);
 let count=0,bytes=0;
 for(let row=0;row<2;row++)for(let col=east?4:0;col<(east?5:4);col++){
   const north=inverse(top+(bottom-top)*row/2),south=inverse(top+(bottom-top)*(row+1)/2);
   const base64=await page.evaluate(({row,col,north,south,east})=>{
    const source=window.shade,out=document.createElement('canvas');out.width=east?450:900;out.height=900;
    const context=out.getContext('2d'),image=context.createImageData(out.width,out.height),pixels=image.data;
    const read=(sx,sy)=>source.pixels[(Math.min(source.height-1,Math.max(0,sy))*source.width+Math.min(source.width-1,Math.max(0,sx)))*4];
    const merc=lat=>Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));
    const inverse=value=>(2*Math.atan(Math.exp(value))-Math.PI/2)*180/Math.PI;
    const top=merc(north),bottom=merc(south);
    for(let py=0;py<900;py++){
     const lat=inverse(top+(bottom-top)*(py+.5)/900);
     const sy=(58-lat)*45-.5;
     if(sy<0||sy>=source.height-1)continue;
     const iy=Math.floor(sy),dy=sy-iy;
     for(let px=0;px<out.width;px++){
      const lon=-20+col*20+(px+.5)*20/900,sx=(lon-(east?60:-20))*45-.5;
      if(sx<0||sx>=source.width-1)continue;
      const ix=Math.floor(sx),dx=sx-ix;
      const value=read(ix,iy)*(1-dx)*(1-dy)+read(ix+1,iy)*dx*(1-dy)+read(ix,iy+1)*(1-dx)*dy+read(ix+1,iy+1)*dx*dy;
      const diff=value-212,at=(py*out.width+px)*4;
      if(diff<0){pixels[at]=52;pixels[at+1]=51;pixels[at+2]=41;pixels[at+3]=Math.min(120,Math.round(-diff*1.45))}
      else{pixels[at]=255;pixels[at+1]=247;pixels[at+2]=214;pixels[at+3]=Math.min(80,Math.round(diff*1.2))}
     }
    }
    context.putImageData(image,0,0);
    return out.toDataURL('image/png').split(',')[1];
   },{row,col,north,south,east});
   const target=resolve(destination,`relief-${row}-${col}.png`);
   await mkdir(dirname(target),{recursive:true});
   const png=Buffer.from(base64,'base64');await writeFile(target,png);
   count++;bytes+=png.length;
 }
 console.log(JSON.stringify({count,bytes,source:crop,destination}));
}finally{await browser.close()}

