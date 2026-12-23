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
 // A few paired strokes keep large close-up sea areas readable at a glance.
 // The pattern is decorative and stays inside the same ocean mask as the
 // water fill; it does not indicate shoals, currents or a sailing route.
 for(let i=0;i<9;i++){
  const x=8+Math.floor(next()*(size-42)),y=8+Math.floor(next()*(size-20));
  const length=16+Math.floor(next()*12),phase=next()*6.28;
  for(let row=0;row<2;row++)for(let dx=0;dx<length;dx++){
   const fade=Math.min(1,dx/5,(length-dx)/5);
   const dy=Math.round(Math.sin(dx/8+phase));
   put(x+dx,y+row*5+dy,Math.round((row?27:38)*fade));
  }
 }
 map.addImage('sea-paper',{width:size,height:size,data},{pixelRatio:1});
 map.addLayer({
  id:'sea-paper',type:'fill',source:'ocean',minzoom:7,
  paint:{'fill-pattern':'sea-paper','fill-opacity':['interpolate',['linear'],['zoom'],7,0,8,.6,9,1]}
 },'coastal-halo');
}

// At basin scale the uniform ocean read as an empty color block. Sparse
// engraved strokes supply a sea-chart texture, clipped by the same GSHHG
// ocean geometry as the water fill. They encode neither depth nor routes.
export function addSeaEngraving(map){
 if(map.getLayer('sea-engraving'))return;
 const size=256,data=new Uint8Array(size*size*4);
 let seed=4931;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const put=(x,y,alpha)=>{const i=((y%size)*size+(x%size))*4;data[i]=192;data[i+1]=217;data[i+2]=207;data[i+3]=Math.max(data[i+3],alpha)};
 for(let i=0;i<70;i++){
  const x=Math.floor(random()*size),y=Math.floor(random()*size),length=10+Math.floor(random()*22),phase=random()*6.28;
  for(let row=0;row<2;row++)for(let dx=0;dx<length;dx++){
   const dy=Math.round(Math.sin(dx/8+phase)*1.2),fade=Math.min(1,dx/5,(length-dx)/5);
   put(x+dx,(y+row*5+dy+size)%size,Math.round((row?15:25)*fade));
  }
 }
 map.addImage('sea-engraving',{width:size,height:size,data},{pixelRatio:1});
 map.addLayer({
  id:'sea-engraving',type:'fill',source:'ocean',minzoom:3.6,maxzoom:7,
  paint:{'fill-pattern':'sea-engraving','fill-opacity':['interpolate',['linear'],['zoom'],3.6,.42,6,.34,7,0]}
 },'coastal-halo');
}
