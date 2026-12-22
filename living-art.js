// A miniature theatre. The replay uses the actual formation, numbers and result.
const many=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
function soldier(x,y,scale,blue=false,han=false){
 const a=blue?'#164050':'#92251f',b=blue?'#66b5b1':'#e4783a';
 return `<g transform="translate(${x} ${y}) scale(${scale})">
 <ellipse rx="13" ry="3.4" fill="#170f10" opacity=".45"/>
 <path d="M-3 -21L-6 0M3 -21L7 -1" fill="none" stroke="#21161b" stroke-width="5"/>
 <path d="M-7 -32L-10 -12H10L5 -32Z" fill="${a}" stroke="#20151a"/>
 <path d="M-6 -30L3 -33 7 -22 -6 -20Z" fill="#a78d67"/>
 <path d="M-6 -36Q-6 -46 2 -44L7 -37V-32H-5Z" fill="#25202a"/>
 <path d="${han?'M-8 -38L0 -46 9 -38Z':'M-8 -35Q-3 -53 8 -37Z'}" fill="#bd8d46"/>
 <path d="M-7 -38L7 -38" stroke="#ffcf79" stroke-width="1.6"/>
 <path d="M11 -4L15 -54" stroke="#352322" stroke-width="2"/>
 <path d="M13 -52L16 -61 17 -51Z" fill="#f5d99e"/>
 <rect x="-4" y="-31" width="16" height="24" rx="${han?2:5}" fill="${a}" stroke="${b}" stroke-width="1.6"/>
 <path d="M4 -27L4 -11M-2 -19H10" stroke="#dfa857" stroke-width="1.6"/><circle cx="4" cy="-19" r="2.8" fill="#f8d387"/></g>`;
}
export function panorama(s,battle=null){
 const han=s.player==='han',id=battle?'fight':'dawn',blue=s.player==='senate';
 const band=(side,n,win)=>`<g transform="${side?'translate(560 0) scale(-1 1)':''}"><g class="lv-charge ${win?'lv-win':'lv-flee'} ${side?'lv-right':''}">
 ${many(n,i=>{
   const ratio=side?battle.lossD/battle.defender.men:battle.lossA/battle.attacker.men;
   const out=i>=n-Math.round(n*ratio),row=Math.floor(i/9);
   const flank=!side&&(battle.flank||battle.tactic==='ride')&&row===0;
   const hold=!side&&battle.tactic==='reserve'&&i<n/3;
   const unit=soldier(25+(i%9)*18+(i%3)*4-(hold?40:0),117+row*21+(i%3)*3-(flank?29:0),.64+row*.13,side,han);
   return '<g class="'+(out?'lv-loss ':'')+(flank?'lv-wing':hold?'lv-hold':'')+'">'+unit+'</g>';
 })}</g></g>`;
 return `<svg viewBox="0 0 560 182" class="lv-art" aria-hidden="true">
 <defs><linearGradient id="${id}sky" x2="0" y2="1"><stop stop-color="#292836"/><stop offset=".49" stop-color="#cf6643"/><stop offset="1" stop-color="#fac678"/></linearGradient><linearGradient id="${id}river" x2=".2" y2="1"><stop stop-color="#f4ac57"/><stop offset="1" stop-color="#4d5156"/></linearGradient></defs>
 <rect width="560" height="182" fill="url(#${id}sky)"/><circle cx="355" cy="67" r="36" fill="#ffdc87"/><circle cx="355" cy="67" r="46" fill="#fff1a8" opacity=".1"/>
 <path fill="#834338" d="M0 38L68 72 125 54 182 78 244 58 314 85 380 73 421 41 450 56 494 27 560 55V140H0Z"/>
 <path fill="#4e3131" d="M0 61L82 81 165 69 294 95 400 80 510 60 560 63V130H0Z"/>
 ${many(24,i=>`<path d="M${365+9*i} 90v-${13+i%4*4}l6 -4 6 4V90Z" fill="#35242a"/>`)}
 <path fill="#31232a" d="M0 65Q150 113 341 92L560 77V182H0Z"/>
 <path fill="url(#${id}river)" d="M345 93Q476 99 339 109T425 132L550 182H145Q130 150 291 131T289 110Q250 101 345 93Z"/>
 ${many(18,i=>`<path class="lv-light" d="M${254+(i*31)%106} ${110+i*4}h${8+i%6*4}" stroke="#ffd480" opacity=".58" style="animation-delay:-${i*.32}s"/>`)}
 <path d="M0 108L253 143 182 182H0ZM560 111L398 132 505 182H560Z" fill="#201b23"/>
 ${battle?band(false,Math.min(27,Math.max(5,Math.ceil(battle.attacker.men/350))),battle.attackerWins)+band(true,Math.min(27,Math.max(5,Math.ceil(battle.defender.men/350))),!battle.attackerWins):
 many(20,i=>soldier(22+i*11,112+(i%4)*5,.62,blue,han))+many(9,i=>soldier(13+i*21,157+(i%3)*9,1.18,blue,han))+soldier(216,171,1.96,blue,han)+
 `<path stroke="#eeb856" stroke-width="4" d="M83 151V16"/><path d="M77 18L83 5 90 18Z" fill="#ffdf83"/><g class="lv-standard"><path fill="${blue?'#274c59':'#88211b'}" d="M85 21Q116 13 146 23T214 17L196 43 214 64Q190 77 156 66T85 70Z" stroke="#f4b755"/><text x="143" y="52" font-size="23" font-family="Georgia, 'SPQR CJK', serif" text-anchor="middle" fill="#ffdb8b">${han?'漢':blue?'SPQR':'XIII'}</text></g>`}
 ${many(14,i=>`<circle class="lv-spark" cx="${i*43}" cy="${160+i%5*4}" r="1.8" fill="#ffc05d" style="animation-delay:-${i*.61}s"/>`)}
 </svg>`;
}
function town(han,large,capital){
 if(capital)return `<g stroke-linejoin="round"><ellipse rx="23" ry="7" opacity=".4"/>
 <path fill="#cca365" stroke="#57341d" d="M-19 1v-14h38V1l-20 4Z"/>
 ${many(5,i=>`<path stroke="#ffde9b" stroke-width="3" d="M${i*7-14} -13v13"/>`)}
 <path fill="#46271e" d="M-4 3v-10q4-7 8 0V3"/>
 ${han?'<path fill="#295151" stroke="#d6a34d" d="M-23-11Q-9-12 0-24Q9-12 23-11ZM-15-20Q-4-23 0-31Q4-23 15-20Z"/>':'<path fill="#973e26" stroke="#ffdb8c" stroke-width="2" d="M-22-13L0-25 22-13Z"/><circle cy="-17" r="3" fill="#ebc458"/>'}</g>`;
 return `<g transform="scale(${large?1.25:.88})"><ellipse rx="17" ry="5" fill="#33281d" opacity=".5"/>
 <path fill="#e1bd80" stroke="#563824" d="M-12 -3V-12H11V-3L0 2Z"/>
 <path fill="#674632" d="M0 2V-9L11 -12V-3Z"/>
 <path fill="${han?'#355047':'#8c3927'}" stroke="#533327" d="M-16 -11L-3 -19 15 -14 0 -7Z"/>
 <path fill="#332522" d="M-8 -2V-7H-5V-1Z"/>
 ${large?'<path stroke="#f5d48b" stroke-width="2" d="M0 -17V-28"/><path fill="#962e1e" d="M0 -27L11 -24 0 -20Z"/>':''}</g>`;
}
export function mapLife(s,point){
 const home=s.regions.filter(r=>r.owner===s.player);
 const towns=home.map(r=>{
  const [x,y]=point(r.id),p=s.living?.works.find(a=>a.id===r.id);
  return `<g transform="translate(${x-18} ${y+4})">${s.player==='han'&&r.id.startsWith('han')?(p&&!p.left?'<path fill="#b7371d" stroke="#ebcb8c" d="M-8 0v-25l14 5-14 5Z"/>':''):town(false,p&&!p.left,['roma','cisalpine'].includes(r.id))}
  ${p?.left?`<path stroke="#513827" stroke-width="2" d="M-10 -5V-27H13M-11 -23L3 -10M11 -5V-26"/><rect x="-11" y="3" width="${23-p.left*3}" height="3" fill="#ffdf80"/>`:''}</g>`;
 }).join('');
 const actors=s.armies.filter(a=>a.owner===s.player&&a.men>0&&(a.move||a.siege)).map(a=>{
  const [x,y]=point(a.region);
  if(a.siege)return `<g transform="translate(${x} ${y})">${many(5,i=>`<path fill="#d0532f" class="lv-fire" style="animation-delay:-${i*.17}s" d="M${i*6-18} 0l3 -14 5 14Z"/>`)}</g>`;
  const [u,v]=point(a.move.to),t=Math.min(1,Math.max(0,a.move.progress||0));
  return `<g transform="translate(${x+(u-x)*t} ${y+(v-y)*t}) scale(${u<x?-.39:.39} .39)"><g class="${a.move.paused||a.move.blocked?'':'lv-file'}">${many(6,i=>soldier(-i*16,(i%2)*9,.89,s.player==='senate',s.player==='han'))}</g></g>`;
 }).join('');
 const ships=(s.markets?.shipments||[]).filter(q=>q.status==='traveling'&&[q.buyer,q.seller].includes(s.player)&&q.route?.legs?.[q.leg||0]?.sea).map(q=>{
  const leg=q.route.legs[q.leg||0];if(!s.regions.some(r=>r.id===leg.from)||!s.regions.some(r=>r.id===leg.to))return '';
  const [x,y]=point(leg.from),[u,v]=point(leg.to);
  return `<g transform="translate(${(x+u)/2} ${(y+v)/2})"><g class="lv-file"><path d="M-11 1H12L6 7H-7Z" fill="#502719"/><path fill="#fff1cb" d="M0 0V-17L10 -2Z"/></g></g>`
 }).join('');
 const winter=[12,1,2].includes(s.month);
 const skies=home.slice(0,8).map(r=>{
  const [x,y]=point(r.id);
  if(y>365||!winter&&s.month%3)return '';
  return `<g transform="translate(${x-58} ${y-72})" opacity=".55"><g class="lv-cloud">
  <path d="M0 1Q-6 -8 9 -10Q16 -26 30 -14Q47 -17 47 -6Q57 -5 54 2Z" fill="#fbf6dd" opacity=".46"/>
  ${many(9,i=>`<path d="M${i*6} 5l${winter?'1 1':'-3 7'}" stroke="#fffee8" stroke-linecap="round" stroke-width="${winter?2.5:1.5}" class="lv-drip" style="animation-delay:-${i*.41}s"/>`)}</g></g>`
 }).join('');
 return `<g class="lv-life" pointer-events="none">${skies}${towns}${actors}${ships}${crossing(s,point)}</g>`;
}

// Original layered scenery for the campaign log and the moving map piece.
function cart(han){
 return `<g stroke="#392825" stroke-linejoin="round">
 <ellipse cx="0" cy="2" rx="45" ry="5" fill="#281917" opacity=".35" stroke="none"/>
 <path d="M-36-10L25-6" stroke-width="3"/>
 <path d="M-36-8V-20Q-22-43-6-20V-8" fill="#f3c994"/>
 <path d="M-30-16Q-27-33-18-28M-19-15Q-19-30-13-26" fill="none" stroke="#a87142" stroke-width="2"/>
 <path d="M-40-17L-36-4H-6L-2-17Z" fill="#a55a2d" stroke-width="2"/>
 <path d="M-35-13H-7M-32-9H-9" stroke="#e4a950"/>
 ${[-31,-11].map(x=>`<g transform="translate(${x} -5)"><circle r="7" stroke-width="3" fill="#c79257"/><path d="M-5 0H5M0-5V5M-4-4L4 4M4-4L-4 4"/></g>`).join('')}
 <path d="M8-8L9-17Q14-22 25-18L31-28L38-27L45-19L42-16L34-19L30-9L37 1H33L24-8L17-7L13 2H9L12-8Z" fill="#743e26"/>
 <path d="M11-16L3-8M8-9L4 0M24-9L21 1M31-27L24-22" fill="none" stroke-width="3"/>
 <path d="M17-18V-42" stroke-width="2"/><path fill="${han?'#157772':'#ae3026'}" d="M17-41L-3-39L4-33L0-29H17Z"/>
 <circle cx="11" cy="-35" r="2.5" stroke="none" fill="#ffe398"/></g>`;
}
export function vista(s,c,id){
 const han=s.player==='han',night=c?.stage===1&&c.event===1,winter=c?.stage===1?c.event===3:[12,1,2].includes(s.month);
 const colors=night?['#101323','#655072','#db7b63']:winter?['#263755','#9aa7bc','#ffe1a3']:['#452a49','#e47745','#ffe289'];
 const event=c?.stage===1?c.event:-1;
 const rear=winter?'#6c798f':'#90505a',mid=winter?'#364659':'#603447';
 const ridge=(x,y,h)=>`<g transform="translate(${x} ${y}) scale(${h})"><path fill="${rear}" d="M-135 0L-36-45L0-90L20-61L35-59L97 0Z"/><path fill="#ffe3ba" opacity=".76" d="M-30-52L0-90L20-61L32-59L14-54L3-71L-10-57L-9-65Z"/><path fill="${mid}" opacity=".56" d="M0-90L20-61L35-59L97 0H-20L9-36L-6-31L4-56Z"/></g>`;
 return `<svg class="trail-art" viewBox="0 0 720 196" aria-hidden="true">
 <defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1">${colors.map((v,i)=>`<stop offset="${i*49}%" stop-color="${v}"/>`).join('')}</linearGradient></defs>
 <rect width="720" height="196" fill="url(#${id})"/>
 <circle cx="445" cy="70" r="60" fill="#fff3b6" opacity=".12"/><circle cx="445" cy="70" r="32" fill="#fff2c5"/>
 <g class="trail-mist">${many(13,i=>`<path d="M${(i*137)%720-45} ${18+i*17%55}q30-5 65 0t75 0" stroke="#ffe9b5" stroke-width="${1+i%3}" opacity=".28" fill="none"/>`)}</g>
 ${ridge(70,124,1.16)}${ridge(257,121,.8)}${ridge(579,120,1.04)}${ridge(700,123,.84)}
 <path fill="${mid}" d="M0 61L70 69L137 104L271 77L335 98L456 109L619 83L720 42V196H0Z"/>
 <path fill="#eab779" d="M190 115H527L392 125L646 140L379 169H56L454 143L339 126Z"/>
 ${many(17,i=>`<path d="M${324+i*61%144} ${116+i*2}h${11+i%6*5}" stroke="#fff7c4" class="lv-light" style="animation-delay:-${i*.3}s"/>`)}
 <g fill="#292233"><path d="M0 70L320 127L0 167ZM720 73L501 117L720 165Z"/>
 ${many(5,i=>`<g transform="translate(${520+43*i} ${99-i*6})"><path d="M-17 1h34v25h-34zM-11-20h22V0h-22z"/>
 ${han?'<path d="M-22-25Q0-16 0-34Q0-16 22-25L13-16H-13ZM-24-8Q0 1 0-16Q0 1 24-8L15 2H-15Z"/>':'<path d="M-15-19v-9h6v4h6v-4h6v4h6v-4h6v9z"/>'}
 <path d="M-6-12v6M3-12v6" stroke="#ffbd64" stroke-width="3"/></g>`)}
 ${many(16,i=>`<path d="M${i*14} ${95+i*2}l12 -${36+i%5*9} 12 ${39+i%5*9}Z"/>`)}</g>
 ${event===0?'<g stroke="#33201b" stroke-width="5" fill="none"><path d="M198 123L328 112L350 131M404 136L426 108H552M296 117v26M451 110v30M316 113v27M523 109v26"/><path d="M347 138l42 7m-7-17l23 10" stroke-width="3"/></g>':''}
 ${event===1?many(8,i=>`<g transform="translate(${32+18*i} ${73+i*4})"><path d="M0 19V-23L18-20L0-12" fill="#d45433" stroke="#180e19" stroke-width="2"/><circle r="5" fill="#1c1522"/><path d="M-8 20L-4 4H4L8 20Z" fill="#1c1522"/></g>`):''}
 ${event===2?many(6,i=>`<g transform="translate(${16+29*i} ${88+i%3*6})"><rect width="30" height="22" fill="#643729"/><path fill="#34212a" d="M-5 1L15-17L35 1Z"/><path d="M9 8v6M20 8v6" stroke="#ffbb70" stroke-width="4"/></g>`):''}
 <path fill="#352534" d="M0 121L170 130Q355 188 720 115V196H0Z"/>
 <path d="M-20 156Q300 191 735 145" stroke="${winter?'#c5c1b9':'#cf925a'}" stroke-width="19" fill="none"/>
 <path d="M0 153Q300 187 730 140" stroke="#ffe1aa" stroke-width="2" fill="none"/>
 ${[0,1,2].map(i=>`<g transform="translate(${[160,340,540][c?.stage||0]-i*92} ${163-i*4}) scale(${1.35-i*.25})"><g class="trail-cart">${cart(han)}</g></g>`).join('')}
 <path d="M0 156L99 183L233 191L451 182L720 160V196H0Z" fill="#181b27"/>
 ${many(winter?70:22,i=>`<circle class="${winter?'lv-drip':'lv-spark'}" cx="${i*89%720}"  cy="${winter?i*73%160:160+i%6*4}" r="1.5" fill="${winter?'#fff':'#ffc768'}" style="animation-delay:-${i*.31}s"/>`)}
 </svg>`;
}
function crossing(s,point){
 const c=s.living?.convoy;
 if(!c)return '';
 const [x,y]=point(c.from),[u,v]=point(c.to),t=[.18,.5,.81][c.stage];
 const high=Math.min(55,Math.hypot(u-x,v-y)*.26);
 const route=`M${x} ${y}Q${(x+u)/2} ${(y+v)/2-high} ${u} ${v}`;
 return `<g fill="none"><path d="${route}" stroke="#2c211f" stroke-width="5"/><path d="${route}" stroke="${c.delay?'#e55b42':'#ffd080'}" stroke-width="3" stroke-dasharray="5 4"/>
 <g transform="translate(${x+(u-x)*t} ${y+(v-y)*t-2*high*t*(1-t)})">
 <circle cy="-7" r="19" fill="#271b1b" stroke="#ffcc72" stroke-width="2"/>
 <g transform="scale(${u<x?-.36:.36} .36)">${cart(s.player==='han')}</g>
 ${c.stage===1||c.delay?'<circle cy="-28" r="8" fill="#a23623" stroke="#ffda7d"/><path d="M0-33v6M0-26v2" stroke="#fff" stroke-width="2"/>':''}</g></g>`;
}
