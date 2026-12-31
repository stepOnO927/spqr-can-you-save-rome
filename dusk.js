// All stage positions are in the painting's 1672 × 941 coordinates.
const W=1672,H=941, {sin,cos,PI}=Math;
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
function surface(w,h){
 const c=document.createElement('canvas');
 c.width=w;c.height=h;
 return c;
}

// Two articulated chains carry the lower cape. The shoulder, brooch and armour
// stay on the fixed plate. The wind reaches the outer joints last.
export function hemJoint(side,index,t){
 const length=(side<0?590:494)/8;
 const lag=t-index*.145;
 const gust=.68+.23*sin(lag*1.24)+.09*cos(lag*2.5);
 const roll=gust*(.065*sin(lag*2.34+side)+.026*cos(lag*4.3+side));
 const yaw=.16*gust*sin(lag*2.34+side+.75);
 return [side*length*cos(roll)*cos(yaw),length*sin(roll),length*cos(roll)*sin(yaw)];
}
function chain(side,t){
 const links=[[0,0,0]];
 for(let i=0;i<8;i++){
  const step=hemJoint(side,i,t);
  links.push(links[i].map((v,k)=>v+step[k]));
 }
 return links;
}

function vertex(x,y,bones,side,t){
 const anchor=side<0?1030:1210,span=side<0?590:494;
 const f=clamp((x-anchor)*side/span)*8, i=Math.min(7,Math.floor(f));
 const [dx,dy,dz]=bones[i].map((v,j)=>v+(bones[i+1][j]-v)*(f-i));
 const freedom=smooth((y-512)/175)*smooth(f/2)*smooth((H-y)/115);
 const ripple=sin(f*1.83+(y-690)*.021-t*3.1);
 const z=(dz+11*ripple)*freedom;
 const perspective=3000/(3000-z);
 return {u:x,v:y,x:anchor+(x-anchor+freedom*(dx-side*f*span/8))*perspective,
  y:665+(y-665+(dy+4*ripple)*freedom)*perspective};
}

// Project each triangular facet and map its piece of the painted fabric.
// A small overlap keeps antialiased triangle edges from showing through.
function facet(ctx,cloth,a,b,c){
 const du=b.u-a.u,dv=b.v-a.v,eu=c.u-a.u,ev=c.v-a.v;
 const d=du*ev-eu*dv;
 const xx=((b.x-a.x)*ev-(c.x-a.x)*dv)/d,xy=((c.x-a.x)*du-(b.x-a.x)*eu)/d;
 const yx=((b.y-a.y)*ev-(c.y-a.y)*dv)/d,yy=((c.y-a.y)*du-(b.y-a.y)*eu)/d;
 const mx=(a.x+b.x+c.x)/3,my=(a.y+b.y+c.y)/3;
 ctx.save();ctx.beginPath();
 for(const p of [a,b,c])ctx.lineTo(mx+(p.x-mx)*1.065,my+(p.y-my)*1.065);
 ctx.closePath();ctx.clip();
 ctx.transform(xx,yx,xy,yy,a.x-a.u*xx-a.v*xy,a.y-a.u*yx-a.v*yy);
 const x=Math.min(a.u,b.u,c.u)-3,y=Math.min(a.v,b.v,c.v)-3;
 const w=Math.max(a.u,b.u,c.u)-x+3,h=Math.max(a.v,b.v,c.v)-y+3;
 ctx.drawImage(cloth,x,y,w,h,x,y,w,h);ctx.restore();
}
function puppet(source,ranks){
 // Each pose samples the same cloth in 680 small clipped triangles.
 // Keep both ends of that operation in CPU-friendly canvases. The visible
 // canvas can composite one finished layer instead of replaying every clip.
 const raster={willReadFrequently:true};
 const fabric=surface(W+70,H),ink=fabric.getContext('2d',raster);
 const cut=new Path2D('M420 1011 Q501 835 557 786 L596 742 L651 721 L695 682 Q776 630 852 620 L943 606 L981 600 L1017 544 L1037 501 L1143 501 L1197 594 L1237 634 L1289 721 Q1380 713 1434 723 Q1517 735 1663 811 L1742 798 L1742 1011 Z');
 ink.clip(cut);ink.drawImage(source,0,0,W,H);
 // Reflect a narrow margin around the right seam during a gust.
 ink.save();ink.translate(W*2,0);ink.scale(-1,1);
 ink.drawImage(source,W-70,0,70,H,W-70,0,70,H);
 ink.restore();
 const backing=surface(W,H),base=backing.getContext('2d');
 base.drawImage(source,0,0,W,H);
 // The backing extends above the moving edge, with no fixed silhouette.
 const hem=surface(W,H),under=hem.getContext('2d');
 under.drawImage(ranks,0,0,W,H);
 const fade=under.createLinearGradient(0,530,0,647);
 fade.addColorStop(0,'transparent');fade.addColorStop(1,'black');
 under.globalCompositeOperation='destination-in';under.fillStyle=fade;
 under.fillRect(0,0,W,H);base.drawImage(hem,0,0);
 const layer=surface(1252,440),ctx=layer.getContext('2d',raster);
 ctx.translate(-420,-501);
 return {backing,layer,pose(t){
  ctx.clearRect(420,501,1252,440);
  for(const side of [-1,1]){
   const bones=chain(side,t),anchor=side<0?1030:1210;
   const dx=side<0?-37:31;
   let prev;
   for(let j=0;j<=10;j++){
    const row=[];
    for(let k=0;k<=17;k++){
     const p=vertex(anchor+dx*k,501+j*44,bones,side,t);
     row.push(p);
     if(j&&k){
      facet(ctx,fabric,prev[k-1],prev[k],row[k-1]);
      facet(ctx,fabric,row[k-1],prev[k],p);
     }
    }
    prev=row;
   }
  }
  ctx.drawImage(fabric,1030,501,180,440,1030,501,180,440);
 }};
}
function glow(size,stops){
 const c=surface(size,size),ctx=c.getContext('2d'),r=size/2,g=ctx.createRadialGradient(r,r,0,r,r,r);
 stops.forEach(([p,color])=>g.addColorStop(p,color));
 ctx.fillStyle=g;ctx.fillRect(0,0,size,size);return c;
}
function firelight(){
 const orange=glow(128,[[0,'#ffbd4b'],[.2,'#f65111ab'],[.56,'#c92f0843'],[1,'#9a230000']]);
 const ash=glow(96,[[0,'#261a17d9'],[.4,'#382723ac'],[1,'#301c1400']]);
 const spark=glow(32,[[0,'#fffedd'],[.14,'#ffc05a'],[.48,'#fb54034a'],[1,'#fa490000']]);
 const sites=[[575,506,.64],[676,500,.88],[832,501,.54],[1377,438,.68],[1528,451,1.14],[1622,474,.6],[1460,559,.44],[791,557,.38]];
 return (c,t)=>{
  c.save();
  for(const [x,y,scale] of sites){
   c.save();c.translate(x,y);c.scale(scale,scale);
   const time=t+x,gust=sin(time*1.3),pulse=.8+.12*sin(time*8)+.08*cos(time*17);
   for(let i=0;i<20;i++){
    const life=(time*.16+i/20)%1,r=14+life*54;
    const drift=-life*(56+18*gust)+sin(i*1.7+time)*life*17;
    c.globalAlpha=.32*(1-life)*smooth(life*6)*smooth((1-life)*4);
    c.drawImage(ash,drift-r,-life*170-r-19,r*2,r*2);
   }
   c.globalCompositeOperation='lighter';c.globalAlpha=.66*pulse;
   c.drawImage(orange,-93,-105,186,176);
   for(let i=0;i<15;i++){
    const u=i*14.3%38-19,age=(time*(.94+.13*(i%5))+i*.32)%1;
    const h=(18+18*cos(u*.066))*(1+.35*sin(i*9))*(.4+.75*age);
    const r=(1-age)*6+1,lean=-h*(.26+.2*sin(time*4+i)),twist=sin(i*1.5+time*7)*7;
    const bottom=4*sin(i*12+time*1.5);
    c.globalAlpha=sin(age*PI)*.68;
    const flame=c.createLinearGradient(0,bottom,0,-h);
    flame.addColorStop(0,'#f64f0b66');flame.addColorStop(.28,'#ff9d31');
    flame.addColorStop(.66,'#ff4e11ae');flame.addColorStop(1,'#e1390400');
    c.fillStyle=flame;
    c.beginPath();c.moveTo(u-r,bottom);
    c.bezierCurveTo(u-r*2+twist,-h*.49,u+lean-twist,-h*.57,u+lean,-h);
    c.bezierCurveTo(u+lean-twist+r,-h*.55,u+r*2+twist,-h*.42,u+r,bottom);c.fill();
    c.globalAlpha=.48*sin(PI*age);c.drawImage(spark,u+lean*age-3,-age*55-3,6,7);
   }
   c.globalAlpha=.7*pulse;c.drawImage(orange,-45,-28,90,40);c.restore();
  }
  c.globalCompositeOperation='lighter';
  // An occasional burning projectile arcs behind the foreground ranks.
  for(let i=0;i<3;i++){
   const phase=((t+i*.19+4.8)%9)/1.45;
   if(phase>1.18)continue;
   for(let j=0;j<17;j++){
    const u=phase-j*.009;
    if(u<0||u>1)continue;
    const x=1690-(315-i*75)*u,y=506-(68-i*13)*u-(430-i*44)*u*(1-u);
    c.globalAlpha=(1-j/17)**2*(i===0 ? .96 : .73);
    c.drawImage(spark,x-8,y-7,16,14);
   }
  }
  // Sporadic showers go with the gusts. Use elapsed time, never frame count.
  for(let i=0;i<104;i++){
   const near=i<8,phase=(t/(near?4.7:7.8)+i*.618034)%1;
   const drift=sin(i*317.1)*.5+.5;
   const x=540+(i*391%1300)-phase*(near?610:320)+23*sin(i+phase*6);
   const y=965-phase*(430+drift*570)+12*cos(i*.7+phase*14);
   const r=(near?10:3)*(1+drift);
   c.globalAlpha=(.34+.6*drift)*sin(PI*phase)*(.69+.3*sin(t*6+i));
   c.save();c.translate(x,y);c.rotate(.83+sin(i+t)*.4);
   c.drawImage(spark,-r,-r*.48,r*2,r*.96);c.restore();
  }
  const sweep=(t+1.1)%8;
  if(sweep<2.4)for(let i=0;i<13;i++){
   const phase=(sweep-(i%5)*.13)/1.72;
   if(phase<=0||phase>=1)continue;
   const x=1730-phase*1180+sin(i*32)*90,y=920-phase*575+cos(i*19)*108+45*sin(phase*5+i);
   c.globalAlpha=sin(PI*phase)*.88;
   c.save();c.translate(x,y);c.rotate(.42+.14*cos(i+phase*5));
   c.drawImage(spark,-28,-5,56,10);c.restore();
  }
  c.restore();
 };
}

export function stageDusk(host){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 canvas.className='living-rome';canvas.setAttribute('aria-hidden','true');host.prepend(canvas);
 const source=new Image(),ranks=new Image();
 source.src='./roma-dusk.jpg';ranks.src='./roma-ranks.jpg';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const phone=matchMedia('(max-width:760px) and (orientation:portrait)');
 const fire=firelight();
 let scale=1,slowFrames=0,framePeriod=1000/26;
 let stage,frame=0,last=-100,previousPose=-1,elapsed=0,then=0;
 function draw(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h||!stage)return;
  const ratio=Math.min(devicePixelRatio||1,1600*scale/w,1050*scale/h);
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
   canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  }
  const k=Math.max(w/W,h/H),x=(w-k*W)*(phone.matches ? .78 : .65),y=phone.matches?0:(h-k*H)/2;
  ctx.setTransform(k*ratio,0,0,k*ratio,x*ratio,y*ratio);
  const t=elapsed/1000,pose=Math.floor(t*12);
  if(previousPose!==pose){stage.pose(pose/12);previousPose=pose}
  ctx.drawImage(stage.backing,0,0);
  ctx.drawImage(stage.layer,420,501);
  fire(ctx,t);
 }
 function loop(now){
  if(!host.isConnected){clean();return}
  // Keep the last painted frame while a native dialog owns input.
  if(document.querySelector('dialog[open]')){
   then=0;
  }else if(now-last>=framePeriod){
   // Keep the full-resolution backdrop. Reduce only the moving canvas when
   // the compositor cannot keep up (including software rendering).
   if(then&&now-then>120&&++slowFrames>=3&&scale>.55){
    scale=.55;framePeriod=1000/12;
   }
   elapsed+=then?Math.min(100,now-then):0;
   last=then=now;draw();
  }
  frame=requestAnimationFrame(loop);
 }
 function refresh(){
  if(!stage)return;
  cancelAnimationFrame(frame);then=0;
  if(!host.isConnected){clean();return}
  if(document.hidden)return;
  draw();
  if(!reduced.matches)frame=requestAnimationFrame(loop);
 }
 function clean(){
  cancelAnimationFrame(frame);observer.disconnect();removed.disconnect();
  document.removeEventListener('visibilitychange',refresh);
  reduced.removeEventListener('change',refresh);
 }
 const removed=new MutationObserver(()=>{if(!host.isConnected)clean()});
 removed.observe(host.parentElement,{childList:true});
 const observer=new ResizeObserver(refresh);observer.observe(canvas);
 document.addEventListener('visibilitychange',refresh);
 reduced.addEventListener('change',refresh);
 Promise.all([source.decode(),ranks.decode()]).then(()=>{
  if(!host.isConnected)return;
  // Let the menu paint before composing the decorative layers on a warm reload.
  frame=requestAnimationFrame(()=>{
   if(!host.isConnected)return;
   frame=requestAnimationFrame(()=>{
    if(!host.isConnected)return;
    try{stage=puppet(source,ranks);refresh()}catch{clean();canvas.remove()}
   });
  });
 }).catch(()=>{clean();canvas.remove()});
}
