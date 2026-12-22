import {enemyBattleLossEstimate} from './battle-estimate.js';

// Only field observations are public. The timeline illustrates the report,
// never reruns combat or discloses opposing troop counts.
export function replay(host,b,player,zh){
 const T=(en,cn)=>zh?cn:en,attack=b.attacker.owner===player,won=b.attackerWins===attack;
 const own=attack?b.attacker:b.defender,loss=attack?b.lossA:b.lossD;
 const estimate=enemyBattleLossEstimate(b,player);
 const wrap=document.createElement('div');
 wrap.className='field-film';
 wrap.innerHTML=`<canvas width="960" height="300" aria-hidden="true"></canvas>
 <div class="film-tally"><b>${T('Our losses','我军伤亡')} −${loss}</b><span>${T('Enemy estimate','敌损估计')} ${estimate?estimate.low+'–'+estimate.high:'?'}</span></div>
 <div><button type="button" data-play></button><input type="range" min="0" max="1000" value="0" aria-label="${T('Replay position','回放进度')}"><button type="button" data-speed>1×</button></div>
 <output></output>`;
 host.prepend(wrap);
 const canvas=wrap.querySelector('canvas'),ctx=canvas.getContext('2d');
 const slider=wrap.querySelector('input'),play=wrap.querySelector('[data-play]'),speed=wrap.querySelector('[data-speed]'),caption=wrap.querySelector('output');
 const clamp=n=>Math.min(1,Math.max(0,n)),wave=Math.sin;
 function oval(c,x,y,w,h){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,7);ctx.fill()}
 function rect(c,x,y,w,h){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
 function poly(c,...pts){ctx.beginPath();for(let i=0;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);ctx.fillStyle=c;ctx.fill()}
 const back=document.createElement('canvas');back.width=960;back.height=300;
 const sky=ctx.createLinearGradient(0,0,0,300);
 ['#423345','#d3794b','#ffcb77','#947747','#49392e'].forEach((c,i)=>sky.addColorStop([0,.16,.29,.35,1][i],c));
 rect(sky,0,0,960,300);oval('#fff5be',365,54,32,32);
 for(let layer=0;layer<3;layer++){
  for(let i=-1;i<24;i++){
   const x=i*47,y=48+layer*18+wave(i*2+layer*7)*(b.terrain==='plain'?8:26);
   poly(['#985453','#663f40','#413433'][layer],x-95,106,x,y,x+96,106);
  }
 }
 for(let i=0;i<100;i++){
  const x=(i*127)%960,y=97+i%17,h=6+i%16;
  poly('#34332a',x-6,y,x,y-h,x+5,y);
 }
 if(b.fort||b.siegeMonths){
  rect('#805849',695,75,265,36);
  for(let x=700;x<960;x+=16)rect('#62433a',x,70,9,12);
  for(let x=710;x<960;x+=88){
   rect('#62433a',x,50,32,61);rect('#b88254',x,50,9,61);
   rect('#342a22',x+16,62,4,13);poly('#412a28',x-6,50,x+14,32,x+37,50);
  }
 }
 poly('#e7ab6138',380,108,490,108,710,300,268,300);
 for(let i=0;i<700;i++)rect(i%2?'#1d160f35':'#ffdd9926',i*321%961,117+i*73%183,i%13+2,2);
 back.getContext('2d').drawImage(canvas,0,0);
 const phases=[T('Deployment','列阵'),b.flank?T('Envelopment','两翼包抄'):T('Advance','接敌'),b.countered?T('Formation read','阵型被识破'):T('Clash','短兵相接'),b.siegeMonths?T('Siege','转入围城'):b.reservesHeld?T('Reserves hold','预备队守住阵地'):won?T('Victory','我军获胜'):T('Defeat','我军失利')];
 const tactic=({ride:T('Mounted raid','骑兵突袭'),cover:T('Shields','盾阵'),charge:T('Charge','强攻'),reserve:T('Reserves','预备队'),line:T('Line','列阵推进')})[b.tactic]||'';
 function frame(t){
  ctx.drawImage(back,0,0);
  const clash=clamp((t-.44)*10)*clamp((.8-t)*10),fall=clamp((t-.74)*4);
  for(let i=0;i<34;i++)oval('#ffc48520',470+wave(i*13+t*4)*135,155+i%9*13-32*t,18+i%27,5+i%13);
  for(let row=0;row<7;row++)for(const d of [1,-1])for(let k=5;k>=0;k--){
   const front=d===1,mine=front===attack,defeated=front!==b.attackerWins;
   const horse=front&&b.tactic==='ride'&&k<2,wall=front&&b.tactic==='cover';
   const wing=front&&b.flank&&(row===0||row===6);
   const delay=front&&b.tactic==='reserve'&&k>=4?.2:0;
   const u=clamp((t-.09-delay)/(front&&b.tactic==='charge'?.24:.38));
   const idx=row*6+k,bob=wave(t*80+idx*3),scale=.64+row*.079;
   if(mine&&((idx*17)%42+.5)/42<loss/Math.max(1,own.men)*clamp((t-.46)*3.5))continue;
   const x=480+d*(-19-(1-u)*(front?244:165)-k*(wall?22:34)+clash*bob*7+(wing?98*u:0)+(defeated?-fall*(208+idx%7*19):fall*52));
   const y=145+row*23+3*bob+(k%2)*5;
   ctx.save();ctx.translate(x,y);ctx.scale(d*(defeated&&fall>.1?-1:1)*scale,scale);
   const dye=mine?'#a82d20':'#234e61',rim=mine?'#ffcc67':'#a4d7d3';
   oval('#25171377',-2,1,17,4);
   for(const j of [-1,1])rect('#281f24',j*(5+bob*3),-15,5,16);
   if(horse){oval('#492925',0,-15,24,10);poly('#492925',9,-14,16,-38,30,-28,22,-24,18,-9);ctx.translate(0,-12)}
   poly(dye,-7,-32,-18,-6,6,-10,5,-30);
   oval('#402621',0,-32,8,9);oval('#d3a458',0,-36,9,6);rect('#ffdb85',-10,-35,21,2);
   if(k===3&&row===3){
    rect('#d9b575',-7,-94,3,87);rect(rim,-26,-93,43,3);
    poly(dye,-23,-90,12,-90,11+bob*3,-54,-22+bob*3,-58);rect(rim,-8,-84,4,18);rect(rim,-14,-79,16,4);
   }else{
    ctx.save();ctx.translate(3,-23);ctx.rotate(-1.15+u*.93+clash*bob*.18);
    rect('#492a20',-17,-1,58,3);poly('#ffe3af',41,-4,55,0,41,4);ctx.restore();
   }
   rect(rim,0,-29,wall?22:17,25);rect(dye,2,-27,wall?18:13,21);oval(rim,9,-17,3,4);
   ctx.restore();
  }
  for(let i=0;i<46&&clash>0;i++){
   const a=(t*8+i*.173)%1;
   rect('#ffdf8c',475+wave(i*31)*a*68,150+i%7*20-a*56,3,6*clash);
  }
  const phase=phases[t<.1?0:t<.45?1:t<.76?2:3];
  caption.textContent=T('Illustration · red = us','示意 · 红方为我军')+'　'+tactic+' › '+phase;
  slider.value=Math.round(t*1000);
  play.textContent=running?T('Pause','暂停'):t>=1?T('Replay','重播'):T('Play','播放');
 }
 let running=!matchMedia('(prefers-reduced-motion: reduce)').matches,t=running?0:1,rate=1,last=0,id;
 function loop(now){
  if(!canvas.isConnected||!running)return;
  if(last)t=Math.min(1,t+(now-last)*rate/8000);
  last=now;if(t>=1)running=false;
  frame(t);if(running)id=requestAnimationFrame(loop);
 }
 function set(on){
  cancelAnimationFrame(id);running=on;last=0;frame(t);
  if(on)id=requestAnimationFrame(loop);
 }
 play.onclick=()=>{if(t===1)t=0;set(!running)};
 slider.oninput=()=>{t=Number(slider.value)/1000;set(false)};
 speed.onclick=()=>{rate=rate===1?2:1;speed.textContent=rate+'×'};
 set(running);
 return ()=>{t=1;set(false)};
}
