import {chromium} from 'playwright';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,dirname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

// Project the already bundled Mapzen/AWS Terrarium elevation into the SVG
// campaign map's equirectangular frame. Regenerate after replacing DEM tiles.
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const scale=Number(process.env.SPQR_RELIEF_SCALE||1);
if(!Number.isInteger(scale)||scale<1||scale>2)throw Error('SPQR_RELIEF_SCALE must be 1 or 2');
const format=process.env.SPQR_RELIEF_FORMAT||'png';
if(!['png','webp'].includes(format)||format==='webp'&&!process.env.SPQR_RELIEF_OUTPUT)throw Error('WebP output needs an explicit .webp path');
const style=process.env.SPQR_RELIEF_STYLE||'classic';
if(!['classic','bands','soft-bands','ochre'].includes(style))throw Error('SPQR_RELIEF_STYLE must be classic, bands, soft-bands or ochre');
const contourOutput=process.env.SPQR_MAIN_CONTOUR_OUTPUT;
if(contourOutput&&scale!==2)throw Error('Main-map contours require SPQR_RELIEF_SCALE=2');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-sandbox']});
const page=await browser.newPage();
page.route('http://spqr.test/**',async route=>{
 const pathname=new URL(route.request().url()).pathname;
 if(pathname==='/generate')return route.fulfill({contentType:'text/html',body:'<!doctype html><html><body></body></html>'});
 const file=resolve(root,'.'+pathname);
 if(!file.startsWith(root+sep)||!pathname.startsWith('/map-lab/terrain/'))return route.abort();
 try{await route.fulfill({contentType:'image/png',body:await readFile(file)})}catch{await route.fulfill({status:404,body:'Missing bundled elevation tile'})}
});
try{
 await page.goto('http://spqr.test/generate');
 const result=await page.evaluate(async({scale,format,contourLevels,style})=>{
  const width=Math.round(2400*82/62)*scale,height=Math.round(1300*33/31)*scale,zoom=7,n=2**zoom,values=new Float32Array(width*height),tiles=new Map();let fallbackCount=0;
  const palettes={
   classic:[[0,[225,214,183]],[100,[211,202,166]],[300,[181,188,151]],[700,[143,164,132]],[1200,[119,143,121]],[1900,[130,139,125]],[2700,[169,168,148]],[3600,[223,218,197]]],
   bands:[[0,[239,230,210]],[200,[239,230,210]],[260,[228,216,188]],[500,[228,216,188]],[560,[214,198,163]],[900,[214,198,163]],[960,[187,183,155]],[1400,[187,183,155]],[1460,[150,155,134]],[2000,[150,155,134]],[2060,[198,189,164]],[3000,[198,189,164]],[3150,[231,224,202]],[3600,[231,224,202]]],
   'soft-bands':[[0,[235,225,204]],[180,[235,225,204]],[320,[225,214,187]],[520,[225,214,187]],[720,[202,194,164]],[1000,[202,194,164]],[1240,[174,174,150]],[1640,[174,174,150]],[1900,[154,159,140]],[2400,[154,159,140]],[2800,[202,197,176]],[3600,[228,222,202]]],
   ochre:[[0,[239,225,196]],[200,[232,217,184]],[500,[216,196,160]],[900,[192,169,133]],[1400,[161,141,110]],[2000,[142,128,110]],[3000,[198,192,173]]]
  };
  const palette=palettes[style];
  const tileFor=async(x,y)=>{
   const key=`${x}/${y}`;if(tiles.has(key))return tiles.get(key);
   let response=await fetch(`/map-lab/terrain/${zoom}/${x}/${y}.png`),fallback=false;
   if(!response.ok){response=await fetch(`/map-lab/terrain/6/${Math.floor(x/2)}/${Math.floor(y/2)}.png`);fallback=true;fallbackCount++}
   if(!response.ok)throw Error(`Missing DEM tile ${key} and its zoom-6 parent`);
   const bitmap=await createImageBitmap(await response.blob()),canvas=document.createElement('canvas');canvas.width=canvas.height=256;
   const context=canvas.getContext('2d',{willReadFrequently:true});
   if(fallback)context.drawImage(bitmap,(x%2)*128,(y%2)*128,128,128,0,0,256,256);else context.drawImage(bitmap,0,0);
   bitmap.close();
   const data=context.getImageData(0,0,256,256).data;tiles.set(key,data);return data;
  };
  const columns=Array.from({length:width},(_,x)=>{
   const lon=-12+82*(x+.5)/width,tileX=(lon+180)/360*n;
   return {tx:Math.floor(tileX),px:Math.min(255,Math.floor((tileX%1)*256))};
  });
  const rows=Array.from({length:height},(_,y)=>{
   const lat=(55-33*(y+.5)/height)*Math.PI/180;
   const tileY=(1-Math.asinh(Math.tan(lat))/Math.PI)/2*n;
   return {ty:Math.floor(tileY),py:Math.min(255,Math.floor((tileY%1)*256))};
  });
  const required=new Set();
  for(const tx of new Set(columns.map(p=>p.tx)))for(const ty of new Set(rows.map(p=>p.ty)))required.add(`${tx}/${ty}`);
  await Promise.all([...required].map(key=>{const [x,y]=key.split('/').map(Number);return tileFor(x,y)}));
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const column=columns[x],row=rows[y],data=tiles.get(`${column.tx}/${row.ty}`),offset=(row.py*256+column.px)*4;
   values[y*width+x]=data[offset]*256+data[offset+1]+data[offset+2]/256-32768;
  }
  // The campaign image covers roughly three kilometres per pixel. Low-pass
  // the DEM at that display scale, while leaving the vector coast untouched.
  // This suppresses tile noise and tiny ridges that look like crumpled foil.
  const kernel=[1,4,6,4,1],horizontal=new Float32Array(values.length),smooth=new Float32Array(values.length);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   let sum=0;for(let k=-2;k<=2;k++)sum+=values[y*width+Math.max(0,Math.min(width-1,x+k))]*kernel[k+2];
   horizontal[y*width+x]=sum/16;
  }
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   let sum=0;for(let k=-2;k<=2;k++)sum+=horizontal[Math.max(0,Math.min(height-1,y+k))*width+x]*kernel[k+2];
   smooth[y*width+x]=sum/16;
  }
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d'),image=context.createImageData(width,height),pixels=image.data;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const index=y*width+x,elevation=Math.max(0,smooth[index]);
   let upper=palette.findIndex(stop=>stop[0]>=elevation);if(upper<1)upper=elevation<=0?1:palette.length-1;
   const lower=palette[upper-1],high=palette[upper],mix=Math.max(0,Math.min(1,(elevation-lower[0])/(high[0]-lower[0])));
   // Sample a wider slope so individual DEM pixels do not read as crumpled foil
   // at the campaign-map scale. Keep the underlying elevation and coastline.
   const slopeRadius=style==='classic'?4:style==='ochre'?5:8;
   const west=Math.max(0,smooth[y*width+Math.max(0,x-slopeRadius)]),east=Math.max(0,smooth[y*width+Math.min(width-1,x+slopeRadius)]);
   const north=Math.max(0,smooth[Math.max(0,y-slopeRadius)*width+x]),south=Math.max(0,smooth[Math.min(height-1,y+slopeRadius)*width+x]);
   const light=style==='classic'?Math.max(.88,Math.min(1.07,.98+(west-east)*.00023/slopeRadius+(south-north)*.00018/slopeRadius)):style==='ochre'?Math.max(.9,Math.min(1.07,.99+(west-east)*.00020/slopeRadius+(south-north)*.00015/slopeRadius)):Math.max(.94,Math.min(1.04,.99+(west-east)*.00016/slopeRadius+(south-north)*.00012/slopeRadius));
   for(let c=0;c<3;c++)pixels[index*4+c]=Math.round((lower[1][c]+(high[1][c]-lower[1][c])*mix)*light);
   pixels[index*4+3]=255;
  }
  context.putImageData(image,0,0);
  const contours={};
  if(contourLevels.length){
   const cw=Math.round(1200*82/62),ch=Math.round(650*33/31),pixelStep=width/cw,heights=new Float32Array(cw*ch);
   for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){
    let total=0,count=0;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
     const sx=Math.max(0,Math.min(width-1,(x+dx)*pixelStep)),sy=Math.max(0,Math.min(height-1,(y+dy)*pixelStep));
     total+=smooth[sy*width+sx];count++;
    }
    heights[y*cw+x]=total/count;
   }
   const key=point=>`${point[0].toFixed(4)},${point[1].toFixed(4)}`;
   const simplify=points=>{
    if(points.length<3)return points;
    const keep=new Uint8Array(points.length),stack=[[0,points.length-1]];keep[0]=keep[points.length-1]=1;
    while(stack.length){const [start,end]=stack.pop(),a=points[start],b=points[end],vx=b[0]-a[0],vy=b[1]-a[1],span=vx*vx+vy*vy;let far=0,index=-1;
     for(let i=start+1;i<end;i++){const p=points[i],t=span?Math.max(0,Math.min(1,((p[0]-a[0])*vx+(p[1]-a[1])*vy)/span)):0,d=(p[0]-a[0]-t*vx)**2+(p[1]-a[1]-t*vy)**2;if(d>far){far=d;index=i}}
     if(index>=0&&far>.45**2){keep[index]=1;stack.push([start,index],[index,end])}
    }
    return points.filter((_,i)=>keep[i]);
   };
   for(const level of contourLevels){
    const segments=[];
    for(let y=0;y<ch-1;y++)for(let x=0;x<cw-1;x++){
     const a=heights[y*cw+x],b=heights[y*cw+x+1],c=heights[(y+1)*cw+x+1],d=heights[(y+1)*cw+x],edges=[];
     const cross=(v,w,p,q)=>{if((v>=level)===(w>=level))return;const t=(level-v)/(w-v);edges.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])])};
     cross(a,b,[x,y],[x+1,y]);cross(b,c,[x+1,y],[x+1,y+1]);cross(c,d,[x+1,y+1],[x,y+1]);cross(d,a,[x,y+1],[x,y]);
     if(edges.length===2)segments.push(edges);
     else if(edges.length===4)segments.push([edges[0],edges[1]],[edges[2],edges[3]]);
    }
    const ends=new Map(),used=new Uint8Array(segments.length),paths=[];let retained=0;
    for(let i=0;i<segments.length;i++)for(const point of segments[i]){const k=key(point);if(!ends.has(k))ends.set(k,[]);ends.get(k).push(i)}
    for(let i=0;i<segments.length;i++){
     if(used[i])continue;used[i]=1;const line=[segments[i][0],segments[i][1]];
     for(const side of [0,1])for(;;){const endpoint=side?line.at(-1):line[0],next=(ends.get(key(endpoint))||[]).find(j=>!used[j]);if(next===undefined)break;used[next]=1;const [p,q]=segments[next],other=key(p)===key(endpoint)?q:p;if(side)line.push(other);else line.unshift(other)}
     const length=line.slice(1).reduce((sum,p,j)=>sum+Math.hypot(p[0]-line[j][0],p[1]-line[j][1]),0);
     if(length<8)continue;
     const points=simplify(line);retained++;
     paths.push(points.map((p,j)=>`${j?'L':'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(''));
    }
    contours[level]={path:paths.join(''),lines:retained,segments:segments.length};
   }
  }
  return {image:canvas.toDataURL(`image/${format}`,format==='webp'?.92:undefined).split(',')[1],tiles:required.size,fallbacks:fallbackCount,contours};
 },{scale,format,style,contourLevels:contourOutput?[800,1600,2400]:[]});
 const file=process.env.SPQR_RELIEF_OUTPUT?resolve(root,process.env.SPQR_RELIEF_OUTPUT):resolve(root,'assets/mediterranean-relief-main.png');
 await writeFile(file,Buffer.from(result.image,'base64'));
 console.log(`Wrote ${file} from ${result.tiles} bundled zoom-7 DEM tiles (${result.fallbacks} used zoom-6 parents).`);
 if(contourOutput){
  const target=resolve(root,contourOutput);
  await writeFile(target,`// Generalized modern Mapzen/AWS elevation contours in the main map's SVG frame.\nexport default ${JSON.stringify(result.contours)};\n`);
  console.log('Main contours',target,Object.entries(result.contours).map(([level,item])=>`${level}m: ${item.lines} lines, ${item.segments} segments, ${item.path.length} chars`).join('; '));
 }
}finally{await browser.close()}
