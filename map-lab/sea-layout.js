// Bounds are in CSS pixels. Use the measured text in the selected language.
// Keep coast facilities close to their actual port. Standards move horizontally
// so the existing dashed leader continues to point to the correct land site.
export function placeSeaMarkers(items){
 const occupied=[];
 const results=new Map();
 const priority={port:0,contact:1,zone:2,army:3};
 for(const item of [...items].sort((a,b)=>priority[a.kind]-priority[b.kind])){
  const {x,y,width,height,kind,anchor,offset:[dx,dy]}=item;
  const left=x+dx-width/2;
  const top=y+dy-(anchor==='bottom'?height:anchor==='top'?0:height/2);
  const choices=[[0,0]];
  const limit={port:28,contact:40,zone:38,army:150}[kind];
  const step=kind==='army'?10:6;
  for(let d=step;d<=limit;d+=step){
   choices.push([d,0],[-d,0]);
   if(kind!=='army')choices.push([0,d],[0,-d],[d,d],[-d,d],[d,-d],[-d,-d]);
  }
  let best,score=Infinity;
  for(const [ox,oy] of choices){
   const l=left+ox,t=top+oy,r=l+width,b=t+height;
   let overlap=0;
   for(const box of occupied){
    const iw=Math.min(r,box.r+4)-Math.max(l,box.l-4);
    const ih=Math.min(b,box.b+4)-Math.max(t,box.t-4);
    if(iw>0&&ih>0)overlap+=iw*ih;
   }
   if(overlap<score){score=overlap;best={l,t,r,b,offset:[dx+ox,dy+oy]}}
   if(!score)break;
  }
  occupied.push(best);
  results.set(item,best.offset);
 }
 return results;
}
