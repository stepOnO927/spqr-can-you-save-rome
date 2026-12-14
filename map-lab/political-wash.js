import {GRAND_SITES} from '../grand-map-data.js';
import {identity} from '../identity.js';

const width=2048,height=1024,bounds=[-20,18,70,58];
const mercator=lat=>Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));
const top=mercator(bounds[3]),bottom=mercator(bounds[1]);
const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
const context=canvas.getContext('2d');
let landMask=null,lastOwners='',ready=false;
const layer='grand-political-land-wash';
const political=mode=>['political','military','maritime'].includes(mode);

function paint(state){
 const owners=new Map(state.regions.map(region=>[region.id,region.owner]));
 const key=GRAND_SITES.map(site=>owners.get(site.id)||'shared').join('|');
 if(key===lastOwners)return false;
 context.clearRect(0,0,width,height);
 context.globalCompositeOperation='source-over';
 for(const site of GRAND_SITES){
  const x=(site.lon-bounds[0])/(bounds[2]-bounds[0])*width;
  const y=(top-mercator(site.lat))/(top-bottom)*height;
  const color=identity(owners.get(site.id)).map;
  const gradient=context.createRadialGradient(x,y,0,x,y,30);
  gradient.addColorStop(0,`${color}66`);
  gradient.addColorStop(.4,`${color}33`);
  gradient.addColorStop(1,`${color}00`);
  context.fillStyle=gradient;
  context.fillRect(x-30,y-30,60,60);
 }
 context.globalCompositeOperation='destination-in';
 context.drawImage(landMask,0,0);
 context.globalCompositeOperation='source-over';
 lastOwners=key;
 return true;
}

export async function addPoliticalWash(map,state){
 const image=new Image();image.src='./political-land-mask.png?v=20261215';
 await image.decode();landMask=image;
 paint(state);
 map.addSource(layer,{type:'image',url:canvas.toDataURL('image/png'),coordinates:[[bounds[0],bounds[3]],[bounds[2],bounds[3]],[bounds[2],bounds[1]],[bounds[0],bounds[1]]]});
 map.addLayer({id:layer,type:'raster',source:layer,paint:{'raster-opacity':0,'raster-fade-duration':0}},'control');
 ready=true;
}

export function updatePoliticalWash(map,state,mode){
 if(!ready||!map.getLayer(layer))return false;
 const source=map.getSource(layer);
 if(typeof source?.updateImage!=='function')return false;
 if(paint(state))source.updateImage({url:canvas.toDataURL('image/png')});
 map.setPaintProperty(layer,'raster-opacity',political(mode)?['interpolate',['linear'],['zoom'],4,1,5.8,1,7.4,0]:0);
 return true;
}
