import {chromium} from 'playwright';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import rivers from '../mediterranean-rivers.js';

// A soft cartographic wash bounded by the two modern mapped Nile branches and
// varied by the bundled modern Terrarium DEM. It is neither an ancient farmland
// map nor a surveyed alluvium boundary.
const rosetta=rivers.features.find(feature=>feature.properties.name==='Rosetta Branch').geometry.coordinates;
const damietta=rivers.features.find(feature=>feature.properties.name==='Damietta Branch').geometry.coordinates;
const ring=[...rosetta,...damietta.slice().reverse(),rosetta[0]];
const bounds={left:29.8,right:32,top:31.7,bottom:30};
const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const tiles=[];
for(let x=298;x<=301;x++)for(let y=208;y<=211;y++)tiles.push({x,y,data:(await readFile(join(root,'map-lab','terrain','9',String(x),`${y}.png`))).toString('base64')});
const browser=await chromium.launch({headless:true,executablePath:process.env.SPQR_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage();
 const data=await page.evaluate(async ({ring,bounds,tiles})=>{
  const size=1024,canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const context=canvas.getContext('2d'),merc=lat=>Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));
  const dem=document.createElement('canvas');dem.width=dem.height=1024;
  const demContext=dem.getContext('2d',{willReadFrequently:true});
  await Promise.all(tiles.map(async tile=>{
   const image=new Image();image.src=`data:image/png;base64,${tile.data}`;await image.decode();
   demContext.drawImage(image,(tile.x-298)*256,(tile.y-208)*256);
  }));
  const pixels=demContext.getImageData(0,0,1024,1024).data;
  const top=merc(bounds.top),bottom=merc(bounds.bottom),path=new Path2D();
  for(const [index,[lon,lat]] of ring.entries()){
   const x=(lon-bounds.left)/(bounds.right-bounds.left)*size,y=(top-merc(lat))/(top-bottom)*size;
   if(index)path.lineTo(x,y);else path.moveTo(x,y);
  }
  path.closePath();
  context.filter='blur(75px)';context.fillStyle='#829a72';context.fill(path);
  context.filter='none';
  const wash=context.getImageData(0,0,size,size);
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const lon=bounds.left+(x+.5)/size*(bounds.right-bounds.left);
   const latitudeMerc=top-(y+.5)/size*(top-bottom);
   const tileX=(lon+180)/360*512*256-298*256;
   const tileY=(1-latitudeMerc/Math.PI)/2*512*256-208*256;
   let height=0,points=0;
   for(const dy of [-3,0,3])for(const dx of [-3,0,3]){
    const sx=clamp(Math.round(tileX+dx),0,1023),sy=clamp(Math.round(tileY+dy),0,1023),p=(sy*1024+sx)*4;
    height+=pixels[p]*256+pixels[p+1]+pixels[p+2]/256-32768;points++;
   }
   height/=points;
   const lowland=.16+.84*Math.exp(-Math.max(0,height)/15);
   wash.data[(y*size+x)*4+3]=Math.round(wash.data[(y*size+x)*4+3]*lowland);
  }
  context.putImageData(wash,0,0);
  return canvas.toDataURL('image/webp',.65).split(',')[1];
 },{ring,bounds,tiles});
 const file=process.env.SPQR_NILE_WASH_OUTPUT?resolve(process.env.SPQR_NILE_WASH_OUTPUT):join(root,'map-lab','nile-delta-wash.webp');
 await writeFile(file,Buffer.from(data,'base64'));
 console.log(`Generated ${file} from Natural Earth branches and the bundled modern DEM.`);
}finally{await browser.close()}
