// A restrained cartographic paper grain for close seas. This is deliberately
// decorative: neither the marks nor their placement claim measured depth.
export function addSeaPaper(map){
 if(map.getLayer('sea-paper'))return;
 const size=256,data=new Uint8Array(size*size*4);
 let seed=20261129;
 const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const put=(x,y,alpha)=>{
  const i=(y*size+x)*4;
  data[i]=214;data[i+1]=229;data[i+2]=220;data[i+3]=Math.max(data[i+3],alpha);
 };
 for(let i=0;i<580;i++){
  const x=Math.floor(next()*size),y=Math.floor(next()*size);
  put(x,y,12+Math.floor(next()*14));
 }
 for(let i=0;i<115;i++){
  const x=Math.floor(next()*(size-6)),y=Math.floor(next()*size),length=2+Math.floor(next()*4);
  for(let dx=0;dx<length;dx++)put(x+dx,y,9+Math.floor(next()*9));
 }
 map.addImage('sea-paper',{width:size,height:size,data},{pixelRatio:1});
 map.addLayer({
  id:'sea-paper',type:'fill',source:'ocean',minzoom:7,
  paint:{'fill-pattern':'sea-paper','fill-opacity':['interpolate',['linear'],['zoom'],7,0,8,.6,9,1]}
 },'coastal-halo');
}
