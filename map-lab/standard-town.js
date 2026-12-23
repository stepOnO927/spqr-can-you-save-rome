// CSS pixel bounds. Never move a geographic point to make room for text.
export function standardTownBox(dot,width,height,viewport,blocked){
 if(!(dot.width>0&&dot.width<=18&&width>0&&height>0))return null;
 const x=dot.left+dot.width/2,y=dot.top+dot.height/2;
 // A fractional river-label bound can close the lower slot by less
 // than a pixel. Try a tighter baseline without reducing clearance.
 const positions=[[-width-13,-height-3],[12,9],[-width-13,9],[12,-height-3],[-width/2,15],
  [-width-13,6],[12,6]];
 for(const [dx,dy] of positions){
  const b={left:x+dx,top:y+dy,right:x+dx+width,bottom:y+dy+height,dx,dy};
  if(b.left<viewport.left+5||b.right>viewport.right-5||b.top<viewport.top+5||b.bottom>viewport.bottom-5)continue;
  if(!blocked.some(o=>b.left<o.right+4&&b.right+4>o.left&&b.top<o.bottom+4&&b.bottom+4>o.top))return b;
 }
 return null;
}

// A displaced standard has two occupied points, the town at the end of
// the dashed leader and the banner itself. Only rendered reports enter here.
export function standardPoints(markers,project){
 const points=[];
 for(const mark of markers){
  if(!mark.unitRegion||!mark.displayPoint)continue;
  points.push(mark.displayPoint);
  if(mark.currentOffset&&mark.unitPoint)points.push(project(mark.unitPoint));
 }
 return points;
}

// The flag's bottom center is displaced horizontally from its map point.
// Reserve the entire visible leader, including the gap between two towns.
export function standardLeader(point,offset,width){
 if(!point||!(width>0)||Math.abs(offset)<=width/2)return null;
 const edge=point.x-Math.sign(offset)*width/2,anchor=point.x-offset;
 return {left:Math.min(edge,anchor),right:Math.max(edge,anchor),top:point.y-1,bottom:point.y+1};
}

// Consider all visible anchor points before drawing the player's first flag.
// Keep stacked units at a shared anchor eligible for normal spacing.
export function standardOffset(point,base,anchors,placed){
 const offsets=[base,base+72,base-72,base+144,base-144];
 const space=offsets.filter(x=>placed.every(p=>Math.abs(point.x+x-p.x)>=72||Math.abs(point.y-p.y)>=56));
 return space.find(x=>anchors.every(p=>p===point||(p.x===point.x&&p.y===point.y)||
  Math.abs(point.x+x-p.x)>=49||p.y>point.y+9||p.y<point.y-65))??space[0]??base;
}
