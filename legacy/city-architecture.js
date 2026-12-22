// Interpretive miniatures, projected from a shared ground plane.
// x runs along the sunlit facade, y into the site and z vertically up.
const ink='#523524',sand='#edd1a1',ivory='#fff0c8',shadow='#a87954',clay='#bc5331',umber='#713b29';
const outline='stroke="#493c34" stroke-width="2" stroke-linejoin="round"';
const point=(x,y,z=0)=>[72+.94*x+.72*y,72+.27*x-.39*y-z].map(n=>+n.toFixed(2));
const face=(fill,...points)=>'<polygon fill="'+fill+'" points="'+points.map(p=>point(...p).join(',')).join(' ')+'"/>';
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
function slab(x,y,z,w,d,h,front=sand,side=shadow,top=ivory){
 const r=x+w,b=y+d,t=z+h;
 return face(front,[x,y,z],[r,y,z],[r,y,t],[x,y,t])+
  face(side,[r,y,z],[r,b,z],[r,b,t],[r,y,t])+
  face(top,[x,y,t],[r,y,t],[r,b,t],[x,b,t]);
}
function roof(x,y,z,w,d,h){
 const r=x+w,m=x+w/2,b=y+d;
 return face(umber,[x,y,z],[m,y,z+h],[m,b,z+h],[x,b,z])+
  face(clay,[r,y,z],[m,y,z+h],[m,b,z+h],[r,b,z])+
  '<g stroke="none">'+repeat(8,i=>face('#ec9661',[r,y+i*d/8,z],[m,y+i*d/8,z+h],[m,y+i*d/8+1,z+h],[r,y+i*d/8+1,z]))+'</g>'+
  face(ivory,[x,y,z],[m,y,z+h],[r,y,z])+
  face('#b68b60',[x+6,y,z+2],[m,y,z+h-3],[r-6,y,z+2]);
}
function arcade(x,y,z,w,h,n,side=false){
 const [a,b]=point(x,y,z),step=w/n,r=step*.34;
 return '<g transform="matrix('+(side?'.72 -.39':'.94 .27')+' 0 1 '+a+' '+b+')" stroke-width=".6">'+
  repeat(n,i=>'<path fill="'+(side?'#4c3024':'#644532')+'" d="M'+(i*step+step*.16)+' 0v-'+(h-r)+'a'+r+' '+r+' 0 0 1 '+2*r+' 0V0Z"/>')+'</g>';
}
function hall(x,y,z,w,d,h,n=5){
 return slab(x,y,z,w,d,h)+arcade(x,y,z+2,w,h-6,n)+arcade(x+w,y,z+2,d,h-6,Math.max(2,Math.round(d/10)),true)+
  slab(x-1,y-1,z+h-3,w+2,d+2,3)+roof(x-2,y-2,z+h,w+4,d+4,Math.min(w*.26,13));
}
function portico(x,y,z,w,d,h,n){
 return slab(x,y+10,z,w,d-10,h,umber,shadow)+
  arcade(x+w,y+10,z+3,d-10,h-8,3,true)+
  repeat(n,i=>{
   const u=x+2+i*(w-10)/(n-1);
   return slab(u-1,y,z,8,7,3)+slab(u,y+1,z+3,6,5,h-6,ivory,'#bf9467')+slab(u-1,y,z+h-3,8,7,3);
  })+slab(x-2,y-1,z+h,w+4,d+2,5)+roof(x-3,y-2,z+h+5,w+6,d+4,14);
}
function standard(x,y,z,h=26){
 const [u,v]=point(x,y,z+h);
 return '<g transform="translate('+u+' '+v+')"><path d="M0 0v'+h+'" stroke="#452517" stroke-width="3"/><path d="M0 0v'+h+'" stroke="#ffce61"/><path d="M0 2l15 3v14l-7-5-8 2Z" fill="#a62318"/><path d="M3 6l9 2" stroke="#ffc553" stroke-width="2"/><circle r="2.3" fill="#ffdc77"/></g>';
}
function tree(x,y,h){
 const [u,v]=point(x,y,3);
 return '<g transform="translate('+u+' '+v+')"><path d="M0 0v-8"/><path d="M0 -4Q-10 -5 0 -'+h+'Q10 -5 0 -4" fill="#304c31"/><path d="M-2 -7l2 -'+(h-10)+'" stroke="#89904a" stroke-width="2"/></g>';
}
const stairs=(w,h=4)=>repeat(h,i=>slab(-w/2,-36+i*3,3+i*2,w,12-i*3,2));
const plaza=slab(-43,-28,-3,86,56,6,'#c09865','#745139','#d8b17d');
const tower=(x,y,h)=>slab(x,y,3,22,21,h)+arcade(x,y,h-13,22,12,2)+
 arcade(x+22,y,h-13,21,12,2,true)+slab(x-2,y-2,h+3,26,25,4)+roof(x-3,y-3,h+7,28,27,8);
const figures={
 curia:hall(-29,-13,3,58,37,39,3)+stairs(32)+portico(-25,-25,11,50,17,17,4)+standard(32,-18,3,42),
 temple:stairs(60)+slab(-36,-24,3,72,48,8)+portico(-34,-23,11,68,46,30,6)+tree(40,-12,28),
 court:hall(-38,-18,3,76,36,22,7)+hall(-34,-8,25,68,22,16,6)+stairs(42,2),
 archive:slab(-35,-20,3,70,43,19)+arcade(-35,-20,4,70,15,6)+arcade(35,-20,4,43,15,4,true)+
  slab(-37,-22,22,74,47,4)+hall(-32,-18,26,64,37,20,5),
 palace:hall(-38,2,3,76,20,27,7)+hall(-16,-5,22,32,25,17,3)+
  hall(-38,-22,3,20,29,24,2)+hall(18,-22,3,20,29,24,2)+stairs(25,2)+tree(10,-16,21),
 museum:hall(-39,-13,3,78,29,21,7)+slab(-20,-15,24,40,32,5)+
  portico(-20,-23,3,40,19,25,4)+tree(34,-21,31)+tree(-33,-22,33),
 library:hall(-38,-20,3,29,39,24,3)+hall(-9,4,3,24,15,18,2)+
  hall(12,-20,3,26,39,24,2)+tree(-3,-9,31)+stairs(20,2),
 intelligence:hall(-33,-16,3,38,35,20,3)+tower(4,-5,43)+standard(12,8,57,13)+tree(34,-11,35),
 camp:slab(-41,21,3,82,4,12,umber)+slab(-41,-24,3,4,46,12,umber)+
  repeat(2,j=>repeat(3,i=>{
   const x=-33+i*23,y=4-j*21;
   return face('#bf925d',[x+19,y,3],[x+9,y,19],[x+9,y+15,19],[x+19,y+15,3])+
    face(ivory,[x,y,3],[x+9,y,19],[x+19,y,3])+face(ink,[x+5,y,3],[x+9,y,15],[x+12,y,3]);
  }))+slab(37,-24,3,4,49,12,umber)+repeat(17,i=>i>=7&&i<=9?'':slab(-42+5*i,-25,3,4,4,14,'#95613d'))+standard(10,-23,3,43),
 arch:slab(-30,-12,3,60,24,45)+arcade(-16,-12,3,32,36,1)+
  repeat(2,i=>slab(-28+i*48,-15,3,8,5,37,ivory))+slab(-33,-15,41,66,30,5)+
  slab(-30,-12,46,60,24,10)+face('#745332',[-17,-12,49],[17,-12,49],[17,-12,53],[-17,-12,53])+
  slab(-33,-15,56,66,30,3)+stairs(29,2),
 harbor:face('#397179',[-48,-34,1],[48,-34,1],[48,33,1],[-48,33,1])+
  slab(-43,-4,1,86,30,5)+hall(-39,0,6,46,21,16,4)+tower(14,1,28)+
  '<path d="M28 66Q62 84 106 83L94 94Q47 93 28 66" fill="#613a23"/><path d="M66 84V25M42 30L88 42" stroke-width="3"/><path d="M43 31L87 42Q79 56 86 70L42 59Q34 48 43 31" fill="#fff1cb"/><path d="M53 34Q45 49 53 62" fill="none" stroke="#a74229" stroke-width="5"/>',
 circus:'<g transform="translate(72 61) rotate(-15) skewX(20)"><rect x="-65" y="-20" width="130" height="53" rx="24" fill="#965036"/><rect x="-65" y="-24" width="130" height="48" rx="24" fill="#f5d99d"/><rect x="-58" y="-18" width="116" height="36" rx="18" fill="#a35237"/><rect x="-52" y="-12" width="104" height="24" rx="12" fill="#e7b86f"/><rect x="-36" y="-2" width="72" height="5" fill="#fff1c0"/>'+
  repeat(10,i=>'<path d="M'+(i*8-36)+' 25v6" stroke-width="4"/>')+'</g>'+standard(-26,-6,13,21)+standard(20,10,19,22)
};
export function cityArchitecture(id){
 if(!Object.hasOwn(figures,id))return '';
 const ground=['harbor','circus'].includes(id)?'':plaza;
 return '<svg class="city-miniature" viewBox="0 0 144 104" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><ellipse cx="75" cy="84" rx="64" ry="13" fill="#1f1d11" opacity=".46"/><g stroke="'+ink+'" stroke-width="1.1" stroke-linejoin="round">'+ground+figures[id]+'</g></svg>';
}

// Open sites show masonry and timber work, distinct from the finished elevation.
export function cityFoundation(id){
 const yard=id==='harbor'||id==='camp';
 const wall=id==='circus'
  ?`<ellipse cx="72" cy="74" rx="62" ry="20" fill="#926945" ${outline}/><ellipse cx="72" cy="70" rx="61" ry="18" fill="#c99557" stroke="#f5d7a1" stroke-width="6"/><path d="M42 70h60" stroke="#673e29" stroke-width="4"/>`
  :`<path d="M9 65 68 48 135 64 76 88Z" fill="#a4774f" ${outline}/>
    <path d="M9 65v12l67 21V86Zm67 21v12l59-22V64Z" fill="#926d4b" ${outline}/>
    <path d="M10 65 68 48 134 64 76 86Z" fill="none" stroke="#f3d4a0" stroke-width="6"/>
    <path d="M26 71v11m17-6v11m17-6v11m32-12v12m16-18v12m14-17v12" stroke="#543f2e" stroke-width="2"/>`;
 const work=yard
  ?'<path d="M21 66 43 28 71 35 90 59 57 72Z" fill="#ecd39d" stroke="#543520" stroke-width="3"/><path d="M43 28 57 72 90 59 71 35Z" fill="#bd854b"/><path d="M32 68 43 40 47 70Z" fill="#512e20"/>'
  :'<path d="M25 66V36m26 28V29m26 33V23M20 46l63-15M24 66l54-35M26 46l50 17" fill="none" stroke="#53321f" stroke-width="6"/><path d="M24 66V36m26 28V29m26 33V23M20 45l63-15M24 65l54-35M26 45l50 17" stroke="#e6b26b" stroke-width="3"/>';
 return `<svg class="city-foundation" viewBox="0 0 144 104" aria-hidden="true" focusable="false">
 <ellipse cx="74" cy="85" rx="64" ry="14" fill="#1e1e14" opacity=".55"/>
 ${wall}${work}
 <path d="M95 69V12m-11 9 42-8m-30 26 21-24" fill="none" stroke="#47311f" stroke-width="7"/>
 <path d="M94 69V12m-11 8 43-8m-30 26 21-24" fill="none" stroke="#edbf80" stroke-width="3"/>
 <path d="M120 15v20l-11 9h20l-9-9" fill="none" stroke="#462f20" stroke-width="2"/>
 <path d="M107 44h24v10h-24Z" fill="#fae4b9" ${outline}/><path d="M107 51h24v3h-24Z" fill="#a57d55"/>
 </svg>`;
}
