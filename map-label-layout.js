// Place regional names near their geographic anchors after the SVG is drawn.
// Browser text metrics matter here: English and Chinese glyphs have different widths.
let cachedLandMask=null;
// Text beneath the persistent controls and source credit is only half visible.
// Keep the settlement marker selectable while removing an obscured caption.
export function avoidGrandPlaceObstructions(svg){
 const overlays=[...document.querySelectorAll('.map-toolbar,.map-wrap .map-attribution,.map-wrap .map-tools,.map-wrap .map-cartouche')]
  .filter(element=>getComputedStyle(element).display!=='none')
  .map(element=>element.getBoundingClientRect())
  .filter(box=>box.width&&box.height);
 for(const text of svg.querySelectorAll('.grand-place text')){
  text.style.display='';
  const box=text.getBoundingClientRect();
  if(!box.width||!box.height)continue;
  if(overlays.some(other=>Math.min(box.right,other.right)-Math.max(box.left,other.left)>1&&Math.min(box.bottom,other.bottom)-Math.max(box.top,other.top)>1))text.style.display='none';
 }
}
function landMask(land,width,height){
 if(cachedLandMask?.width===width&&cachedLandMask?.height===height)return cachedLandMask;
 if(typeof Path2D!=='function')return null;
 // Rasterize the full operational world, including its eastern and southern
 // extensions. The viewport may show only part of this fixed projection.
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const context=canvas.getContext('2d',{willReadFrequently:true});if(!context)return null;
 context.fillStyle='#fff';context.fill(new Path2D(land.getAttribute('d')),'evenodd');
 cachedLandMask={width,height,data:context.getImageData(0,0,canvas.width,canvas.height).data};
 return cachedLandMask;
}
export function avoidGrandLabelCollisions(svg){
 const labels=[...svg.querySelectorAll('.grand-region-label')];
 if(!labels.length)return;
 const land=svg.querySelector('#landclip path');
 const world=svg.querySelector(':scope > rect[width][height]');
 const width=Math.ceil(Number(world?.getAttribute('width'))||1200),height=Math.ceil(Number(world?.getAttribute('height'))||650);
 const mask=land&&landMask(land,width,height),canTestLand=!!mask||land&&typeof land.isPointInFill==='function'&&typeof DOMPoint==='function';
 const isLand=(x,y)=>{
  if(mask){const ix=Math.floor(x),iy=Math.floor(y);return ix>=0&&ix<width&&iy>=0&&iy<height&&mask.data[(iy*width+ix)*4+3]>127}
  return land.isPointInFill(new DOMPoint(x,y));
 };
 const territories=new Map();
 for(const path of svg.querySelectorAll('.grand-area[data-macro]')){
  const macro=path.dataset.macro;
  if(!territories.has(macro))territories.set(macro,[]);
  territories.get(macro).push(path);
 }
 const units=[...svg.querySelectorAll('.unit')].map(el=>el.getBoundingClientRect());
 // Settlement names are drawn separately from the regional names. Protect
 // their rendered glyphs too, especially Roma and Ravenna at overview scale.
 const places=[...svg.querySelectorAll('.grand-place text')].map(el=>el.getBoundingClientRect()).filter(rect=>rect.width&&rect.height);
 const bounds=svg.getBoundingClientRect(),placed=[];
 const view=svg.viewBox.baseVal,scale=Math.min(bounds.width/view.width,bounds.height/view.height);
 const candidates=[[0,0],...[-22,0,22].flatMap(y=>[-50,-25,0,25,50].map(x=>[x,y])),...[-45,45].flatMap(y=>[-50,-25,0,25,50].map(x=>[x,y])),[-65,0],[65,0],[0,-65],[0,65]];
 const intersection=(a,b)=>Math.max(0,Math.min(a.right+4,b.right+4)-Math.max(a.left-4,b.left-4))*Math.max(0,Math.min(a.bottom+3,b.bottom+3)-Math.max(a.top-3,b.top-3));
 const score=(rect,box,dx,dy,macro)=>{
  const outside=Math.max(0,bounds.left-rect.left)+Math.max(0,rect.right-bounds.right)+Math.max(0,bounds.top-rect.top)+Math.max(0,rect.bottom-bounds.bottom);
  const collisions=[...units,...places,...placed].reduce((total,other)=>{const area=intersection(rect,other);return total+(area?2000+area*2:0)},0);
  // A landward anchor can still leave half a long name hanging over the sea.
  // Sample the rendered glyph span, not only its middle point.
  let water=0;
  if(canTestLand){
   const samples=11;
   for(let i=0;i<samples;i++){
    const x=box.x+dx+box.width*(i+.5)/samples,y=box.y+dy+box.height*.55;
    if(!isLand(x,y))water++;
   }
   water=water/samples*6000;
  }
  const paths=territories.get(macro)||[];
  const center=new DOMPoint(box.x+dx+box.width/2,box.y+dy+box.height*.55);
  const wrongTerritory=paths.length&&!paths.some(path=>path.isPointInFill(center))?9000:0;
  return {value:collisions+outside*100+water+wrongTerritory+Math.hypot(dx,dy)*.15,collisions,outside,water,wrongTerritory};
 };
 for(const label of labels){
  label.style.display='';
  const x=Number(label.dataset.anchorX??label.getAttribute('x')),y=Number(label.dataset.anchorY??label.getAttribute('y'));
  label.dataset.anchorX=String(x);label.dataset.anchorY=String(y);
  label.setAttribute('x',String(x));label.setAttribute('y',String(y));
  const base=label.getBoundingClientRect(),box=label.getBBox();
  let best=null;
  for(const [dx,dy] of candidates){
   const sx=dx*scale,sy=dy*scale,rect={left:base.left+sx,right:base.right+sx,top:base.top+sy,bottom:base.bottom+sy};
   const result=score(rect,box,dx,dy,label.dataset.macro);
   if(!best||result.value<best.value)best={dx,dy,...result,rect};
   if(result.value===0)break;
  }
  // A missing regional title is preferable to naming another land or covering
  // an army. The selectable settlement names remain available at closer zoom.
  if(best.collisions||best.outside||best.water>600||best.wrongTerritory){label.style.display='none';continue}
  label.setAttribute('x',String(x+best.dx));label.setAttribute('y',String(y+best.dy));
  placed.push(best.rect);
 }
}
