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
  return `<g transform="translate(${x-18} ${y+4})">${town(s.player==='han',p&&!p.left,['roma','hanGuanzhong','cisalpine'].includes(r.id))}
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
 return `<g class="lv-life" pointer-events="none">${skies}${towns}${actors}${ships}</g>`;
}
