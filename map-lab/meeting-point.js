// Match the ordered waypoints in the march preview. Scale longitude to
// local distance so a turn in the road doesn't pull the pin off the route.
export function meetingPoint(path,fraction){
 if(!path.length)return null;
 const lengths=path.slice(1).map(([x,y],i)=>{
  const [u,v]=path[i];
  return Math.hypot((x-u)*Math.cos((y+v)*Math.PI/360),y-v);
 });
 let remaining=lengths.reduce((a,b)=>a+b,0)*(fraction??0.5);
 for(const [i,length] of lengths.entries()){
  if(length&&remaining<=length)return path[i].map((v,k)=>v+(path[i+1][k]-v)*remaining/length);
  remaining-=length;
 }
 return path.at(-1);
}
