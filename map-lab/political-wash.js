import {sharedEdges,borderLines,frontierInk} from './control-borders.js?v=20261224r';
import territories from '../grand-territory-polygons.js?v=20261223n';
import {GRAND_SITES} from '../grand-map-data.js';
import {identity} from '../identity.js';

let strips,latestOwners;
async function addFrontierInk(map){
 const response=await fetch(new URL('./frontier-ink.json?v=20261224r',import.meta.url));
 if(!response.ok)throw Error('Frontier ink '+response.status);
 strips=await response.json();
 map.addSource('frontier-ink',{type:'geojson',data:frontierInk(strips,latestOwners),tolerance:0});
 map.addLayer({id:'frontier-ink',source:'frontier-ink',type:'fill',minzoom:5,
  layout:{visibility:showInk?'visible':'none'},
  paint:{'fill-antialias':false,'fill-color':['get','color'],
   'fill-opacity':['interpolate',['linear'],['zoom'],5,0,6.5,['*',.85,['get','weight']],7.5,['get','weight'],9.5,['*',.7,['get','weight']]]}},'control-fronts');
}
let showInk=false;
const width=2048,height=1024,bounds=[-20,18,70,58];
const mercator=lat=>Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));
const top=mercator(bounds[3]),bottom=mercator(bounds[1]);
const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
const context=canvas.getContext('2d');
let landMask=null,lastOwners='',ready=false;
const layer='grand-political-land-wash';
const local='local-control-tint';
const corners=[[bounds[0],bounds[3]],[bounds[2],bounds[3]],[bounds[2],bounds[1]],[bounds[0],bounds[1]]];
// The historical extent ends inland of several modern shores. Soften its
// exterior at local scale. Only draw this beneath the opaque ocean at 7.5+.
// Shared borders, city hit targets and the ownership data stay independent.
function localTint(){
 const tint=document.createElement('canvas');
 tint.width=width/2;tint.height=height/2;
 const ctx=tint.getContext('2d');
 ctx.filter='blur(1.65px)';
 ctx.drawImage(field,0,0,tint.width,tint.height);
 return tint.toDataURL('image/png');
}
const political=mode=>['political','military','maritime'].includes(mode);

// Rasterize the playable cells in the same Mercator frame as the land mask.
// A single opaque field gives adjacent towns of the same faction an even tint.
const field=document.createElement('canvas');field.width=width;field.height=height;
const ink=field.getContext('2d');
const project=([lon,lat])=>[(lon-bounds[0])/(bounds[2]-bounds[0])*width,(top-mercator(lat))/(top-bottom)*height];
let cells,edges,frontiers;
function prepareCells(){
 return territories.features.map(({properties,geometry})=>{
  const path=new Path2D();
  for(const ring of geometry.coordinates.flat()){
   path.moveTo(...project(ring[0]));
   for(let i=1;i<ring.length;i++)path.lineTo(...project(ring[i]));
   path.closePath();
  }
  return {id:properties.id,path};
 });
}
function paint(state){
 const owners=new Map(state.regions.map(region=>[region.id,region.owner]));
 const key=GRAND_SITES.map(site=>owners.get(site.id)||'shared').join('|');
 if(key===lastOwners)return false;

 edges??=sharedEdges(territories.features);
 latestOwners=owners;
 frontiers=borderLines(edges,owners);
 lastOwners=key;
 if(landMask)drawRaster(owners);
 return true;
}
// The outer landward edge follows the extent of the playable cells. Fade
// inward there without blurring the boundary between two real commands.
// Sea and lakes are absent from the unclaimed land mask, so an island
// keeps its colour. Cell geometry is static even when the owner changes.
let inlandMargin;
function fadeInlandMargin(){
 if(!inlandMargin){
  const outside=document.createElement('canvas');
  outside.width=width;outside.height=height;
  const ctx=outside.getContext('2d');
  ctx.drawImage(landMask,0,0);
  ctx.globalCompositeOperation='destination-out';
  ctx.drawImage(field,0,0);
  inlandMargin=document.createElement('canvas');
  inlandMargin.width=width;inlandMargin.height=height;
  const feather=inlandMargin.getContext('2d');
  feather.filter='blur(4px)';
  feather.drawImage(outside,0,0);
 }
 context.globalCompositeOperation='destination-out';
 for(let pass=0;pass<3;pass++)context.drawImage(inlandMargin,0,0);
}
function drawRaster(owners){
 cells??=prepareCells();
 ink.clearRect(0,0,width,height);
 ink.lineWidth=.75;ink.lineJoin='round';
 for(const {id,path} of cells){
  ink.strokeStyle=ink.fillStyle=identity(owners.get(id)).map;
  ink.fill(path,'evenodd');ink.stroke(path);
 }
 context.clearRect(0,0,width,height);
 context.save();
 // Preserve the interior opacity of the two former coats (0.21 and
 // 0.22). Limit antialiasing to a fraction of a mask pixel, so color
 // does not spread several kilometres away from the control line.
 context.filter='blur(0.55px)';
 context.globalAlpha=.384;
 context.drawImage(field,0,0);
 context.restore();
 fadeInlandMargin();
 context.globalCompositeOperation='destination-in';
 context.drawImage(landMask,0,0);
 context.globalCompositeOperation='source-over';
}
export async function addPoliticalWash(map,state){
 paint(state);
 map.addSource('control-fronts',{type:'geojson',data:frontiers,tolerance:0});
 map.addLayer({id:'control-fronts',source:'control-fronts',type:'line',
  layout:{'line-cap':'round','line-join':'round'},
  paint:{'line-color':['get','color'],'line-opacity':['interpolate',['linear'],['zoom'],4,.72,6,.96,8,.64],
   'line-width':['interpolate',['linear'],['zoom'],4,1.2,6,2.1,9,2.7],
   'line-offset':['interpolate',['linear'],['zoom'],4,.72,6,1.27,9,1.62]}},'control');
 ready=true;
 addFrontierInk(map).catch(error=>console.warn('Frontier shading unavailable',error));
 const image=new Image();image.src='./political-land-mask.png?v=20261215';
 try{await image.decode()}catch{return}
 landMask=image;
 drawRaster(latestOwners);
 map.addSource(layer,{type:'image',url:canvas.toDataURL('image/png'),coordinates:corners});
 map.addSource(local,{type:'image',url:localTint(),coordinates:corners});
 map.addLayer({id:local,type:'raster',source:local,minzoom:7.5,layout:{visibility:showInk?'visible':'none'},
  paint:{'raster-opacity':['interpolate',['linear'],['zoom'],7.5,.105,7.8,.17,9.2,.12],'raster-fade-duration':0}},map.getLayer('frontier-ink')?'frontier-ink':'control-fronts');
 map.addLayer({id:layer,type:'raster',source:layer,paint:{'raster-opacity':0,'raster-fade-duration':0}},map.getLayer('frontier-ink')?'frontier-ink':'control-fronts');
}

export function updatePoliticalWash(map,state,mode){
 showInk=political(mode);
 if(!ready)return false;
 const source=map.getSource(layer);
 const raster=!!map.getLayer(layer)&&typeof source?.updateImage==='function';
 if(paint(state)){
  if(map.getLayer(local))map.getSource(local).updateImage({url:localTint()});
  if(raster)source.updateImage({url:canvas.toDataURL('image/png')});
  map.getSource('control-fronts').setData(frontiers);
  if(strips&&map.getSource('frontier-ink'))map.getSource('frontier-ink').setData(frontierInk(strips,latestOwners));
 }
 if(map.getLayer('frontier-ink'))map.setLayoutProperty('frontier-ink','visibility',showInk?'visible':'none');
 if(map.getLayer(local))map.setLayoutProperty(local,'visibility',showInk?'visible':'none');
 if(raster)map.setPaintProperty(layer,'raster-opacity',political(mode)?['interpolate',['linear'],['zoom'],4,1,5.45,1,6.4,.52,7.49,.29,7.5,0]:0);
 return raster;
}
