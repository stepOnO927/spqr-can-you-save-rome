function inside(ring,x,y){
 let hit=false;
 for(let i=1;i<ring.length;i++){
  const [a,b]=ring[i-1],[c,d]=ring[i];
  if((b>y)!==(d>y)&&x<a+(y-b)*(c-a)/(d-b))hit=!hit;
 }
 return hit;
}
export function contains({geometry:g},x,y){
 const parts=g.type==='Polygon'?[g.coordinates]:g.coordinates;
 return parts.some(([outer,...holes])=>inside(outer,x,y)&&!holes.some(h=>inside(h,x,y)));
}
