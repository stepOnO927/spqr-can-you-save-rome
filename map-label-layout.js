// Place regional names near their geographic anchors after the SVG is drawn.
// Browser text metrics matter here: English and Chinese glyphs have different widths.
let cachedLandMask=null;
function landMask(land){
 if(cachedLandMask)return cachedLandMask;
 if(typeof Path2D!=='function')return null;
 // The operational SVG has a fixed 1200 × 650 world projection across views.
 // Rasterizing its existing shoreline once avoids thousands of expensive path queries per redraw.
 const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=650;
 const context=canvas.getContext('2d',{willReadFrequently:true});if(!context)return null;
 context.fillStyle='#fff';context.fill(new Path2D(land.getAttribute('d')),'evenodd');
 cachedLandMask=context.getImageData(0,0,canvas.width,canvas.height).data;
 return cachedLandMask;
}
export function avoidGrandLabelCollisions(svg){
 const labels=[...svg.querySelectorAll('.grand-region-label')];
 if(!labels.length)return;
 const land=svg.querySelector('#landclip path');
 const mask=land&&landMask(land),canTestLand=!!mask||land&&typeof land.isPointInFill==='function'&&typeof DOMPoint==='function';
 const isLand=(x,y)=>{
  if(mask){const ix=Math.floor(x),iy=Math.floor(y);return ix>=0&&ix<1200&&iy>=0&&iy<650&&mask[(iy*1200+ix)*4+3]>127}
  return land.isPointInFill(new DOMPoint(x,y));
 };
 const units=[...svg.querySelectorAll('.unit')].map(el=>el.getBoundingClientRect());
 const bounds=svg.getBoundingClientRect(),placed=[];
 const view=svg.viewBox.baseVal,scale=Math.min(bounds.width/view.width,bounds.height/view.height);
 const candidates=[[0,0],[0,-23],[0,23],[-38,0],[38,0],[-38,-23],[38,-23],[-38,23],[38,23],[0,-43],[0,43],[-65,0],[65,0],[-65,-23],[65,-23],[-65,23],[65,23],[0,-65],[0,65],[-95,0],[95,0]];
 const intersection=(a,b)=>Math.max(0,Math.min(a.right+4,b.right+4)-Math.max(a.left-4,b.left-4))*Math.max(0,Math.min(a.bottom+3,b.bottom+3)-Math.max(a.top-3,b.top-3));
 const score=(rect,box,dx,dy)=>{
  const outside=Math.max(0,bounds.left-rect.left)+Math.max(0,rect.right-bounds.right)+Math.max(0,bounds.top-rect.top)+Math.max(0,rect.bottom-bounds.bottom);
  const collisions=[...units,...placed].reduce((total,other)=>{const area=intersection(rect,other);return total+(area?2000+area*2:0)},0);
  // A landward anchor can still leave half a long name hanging over the sea.
  // Sample the rendered glyph span, not only its middle point.
  let water=0;
  if(canTestLand){
   const samples=11;
   for(let i=0;i<samples;i++){
    const x=box.x+dx+box.width*(i+.5)/samples,y=box.y+dy+box.height*.55;
    if(!isLand(x,y))water++;
   }
   water=water/samples*2000;
  }
  return collisions+outside*100+water+Math.hypot(dx,dy)*.15;
 };
 for(const label of labels){
  const x=Number(label.getAttribute('x')),y=Number(label.getAttribute('y')),base=label.getBoundingClientRect(),box=label.getBBox();
  let best=null;
  for(const [dx,dy] of candidates){
   const sx=dx*scale,sy=dy*scale,rect={left:base.left+sx,right:base.right+sx,top:base.top+sy,bottom:base.bottom+sy};
   const value=score(rect,box,dx,dy);
   if(!best||value<best.value)best={dx,dy,value,rect};
   if(value===0)break;
  }
  label.setAttribute('x',String(x+best.dx));label.setAttribute('y',String(y+best.dy));
  placed.push(best.rect);
 }
}
