import {sharedEdges,borderLines} from './control-borders.js';
import territories from '../grand-territory-polygons.js?v=20261213';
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
 cells??=prepareCells();
 edges??=sharedEdges(territories.features);
 frontiers=borderLines(edges,owners);
 ink.clearRect(0,0,width,height);
 ink.lineWidth=.75;ink.lineJoin='round';
 for(const {id,path} of cells){
  ink.strokeStyle=ink.fillStyle=identity(owners.get(id)).map;
  ink.fill(path,'evenodd');ink.stroke(path);
 }
 context.clearRect(0,0,width,height);
 context.save();
 // A light feather on the game partitions keeps long, artificial straight
 // cuts out of the close map. The coast itself is masked after this pass.
 context.filter='blur(3.6px)';
 context.globalAlpha=.21;
 context.drawImage(field,0,0);
 context.filter='blur(0.6px)';
 context.globalAlpha=.22;
 context.drawImage(field,0,0);
 context.restore();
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
 map.addSource('control-fronts',{type:'geojson',data:frontiers,tolerance:0});
 map.addLayer({id:'control-fronts',source:'control-fronts',type:'line',
  layout:{'line-cap':'round','line-join':'round'},
  paint:{'line-color':['get','color'],'line-opacity':['interpolate',['linear'],['zoom'],4,.72,6,.96,8,.64],
   'line-width':['interpolate',['linear'],['zoom'],4,1.2,6,2.1,9,2.7],
   'line-offset':['interpolate',['linear'],['zoom'],4,.72,6,1.27,9,1.62]}},'control');
 ready=true;
}

export function updatePoliticalWash(map,state,mode){
 if(!ready||!map.getLayer(layer))return false;
 const source=map.getSource(layer);
 if(typeof source?.updateImage!=='function')return false;
 if(paint(state)){
  source.updateImage({url:canvas.toDataURL('image/png')});
  map.getSource('control-fronts').setData(frontiers);
 }
 map.setPaintProperty(layer,'raster-opacity',political(mode)?['interpolate',['linear'],['zoom'],4,1,5.8,1,7.4,0]:0);
 return true;
}
