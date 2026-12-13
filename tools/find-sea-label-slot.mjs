// Find a marine position for the wide English name in the campaign SVG.
// The real browser smoke measures final glyph bounds and remains the gate.
import land from '../mediterranean-land.js';

const rings=land.features.flatMap(feature=>feature.geometry.type==='Polygon'?[feature.geometry.coordinates[0]]:feature.geometry.coordinates.map(polygon=>polygon[0]));
function inside(ring,lon,lat){
 let hit=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[i],b=ring[j];
  if((a[1]>lat)!==(b[1]>lat)&&lon<(b[0]-a[0])*(lat-a[1])/(b[1]-a[1])+a[0])hit=!hit;
 }
 return hit;
}
const onLand=(x,y)=>rings.some(ring=>inside(ring,x*62/1200-12,55-y*31/650));
const width=280,height=27,choices=[];
const stepX=5,stepY=3,startX=250,startY=300,columns=181,rows=87,prefix=Array.from({length:rows+1},()=>new Int32Array(columns+1));
for(let row=1;row<=rows;row++)for(let col=1;col<=columns;col++)prefix[row][col]=Number(onLand(startX+(col-1)*stepX,startY+(row-1)*stepY))+prefix[row-1][col]+prefix[row][col-1]-prefix[row-1][col-1];
const landCount=(left,top,right,bottom)=>{
 const c0=Math.max(0,Math.floor((left-startX)/stepX)),c1=Math.min(columns,Math.ceil((right-startX)/stepX)+1);
 const r0=Math.max(0,Math.floor((top-startY)/stepY)),r1=Math.min(rows,Math.ceil((bottom-startY)/stepY)+1);
 return prefix[r1][c1]-prefix[r0][c1]-prefix[r1][c0]+prefix[r0][c0];
};
for(let x=260;x<=850;x+=5)for(let y=345;y<=505;y+=5){
 const left=x-2,top=y-22;
 if(!landCount(left-5,top-5,left+width+5,top+height+5))choices.push({x,y,score:Math.hypot(x-530,y-440)});
}
console.log(JSON.stringify(choices.sort((a,b)=>a.score-b.score).slice(0,20)));
