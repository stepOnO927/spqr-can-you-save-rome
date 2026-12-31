// These are fictional characters, not reconstructions of historical people.
// Match all fields against the active save: generated IDs can be reused in old saves.
const OPENING_PORTRAITS={
 'fictional:1':['Publius Varenus',-77,'fictional-varenus','普布利乌斯·瓦雷努斯','male','caesar'],
 'fictional:2':['Livia Marcia',-74,'fictional-livia','莉维娅·玛尔基娅','female','caesar'],
 'fictional:3':['Aulus Cassianus',-79,'fictional-cassianus','奥卢斯·卡西亚努斯','male','senate'],
 'fictional:4':['Marcia Valeria',-76,'fictional-valeria','玛尔基娅·瓦莱里娅','female','senate']
};
// Scenario IDs vary between saves. The scenario role, saved name and birth
// year must all match before an individual portrait can be assigned.
const SCENARIO_PORTRAITS={
 parent:['Nikon of Alexandria',-90,'fictional-nikon'],
 adopted:['Demetrios of Alexandria',-68,'fictional-demetrios'],
 son:['Leontios of Alexandria',-70,'fictional-leontios'],
 general:['Straton of Thebes',-78,'fictional-straton']
};
// Fixed opening institution members can receive different numeric IDs in old
// saves. Require the saved institution seat, name and opening birth year, not
// the reusable number alone. Later-seeded people remain silhouettes.
const INSTITUTION_PORTRAITS=[
 ['roman_college',0,'Aulus Fabius',-97,'fictional-fabius'],
 ['roman_college',1,'Claudia Flavia',-83,'fictional-flavia'],
 ['theban_temples',0,'Psenamun',-97,'fictional-psenamun'],
 ['theban_temples',1,'Taimhotep',-83,'fictional-taimhotep'],
 ['syrian_association',0,'Maron',-97,'fictional-maron'],
 ['syrian_association',1,'Helena of Antioch',-83,'fictional-helena'],
 ['scenario_civic',0,'Gaius Sennius',-85,'fictional-sennius'],
 ['scenario_civic',1,'Mara',-85,'fictional-mara']
];
// Each pair is one fictional person at two life stages. Claims belong to a
// save, are never recycled after death, and do not consume simulation RNG.
const BORN_PORTRAITS={male:['born-m1','born-m2','born-m3','born-m4','born-m5','born-m6','born-m7','born-m8','born-m9','born-m10','born-m11','born-m12','born-m13','born-m14'],female:['born-f1','born-f2','born-f3','born-f4','born-f5','born-f6','born-f7','born-f8','born-f9','born-f10','born-f11','born-f12','born-f13','born-f14']};
// Each portrait is reserved permanently for the first documented fictional
// nominee of that court in a save; names alone never establish identity.
const COURT_PORTRAITS={
 armenia:{names:[['Fictional Armenian court nominee 1','虚构亚美尼亚宫廷人选1'],['Artanes of Artaxata','阿尔塔克萨塔的阿尔塔涅斯'],['Aram of Artaxata','阿尔塔克萨塔的阿拉姆']],key:'fictional-court-armenia'},
 numidia:{names:[['Fictional Numidian court nominee 1','虚构努米底亚宫廷人选1'],['Iftas of Cirta','瑟尔塔的伊夫塔斯'],['Iarbas of Cirta','奇尔塔的伊阿尔巴斯']],key:'fictional-court-numidia'},
 galatia:{names:[['Fictional Galatian court nominee 1','虚构加拉太宫廷人选1'],['Brogilos of Galatia','加拉太的布罗吉洛斯'],['Brennos of Ancyra','安基拉的布伦诺斯']],key:'fictional-court-galatia'},
 bosporus:{names:[['Fictional Bosporan court nominee 1','虚构博斯普鲁斯宫廷人选1'],['Hekataios of Panticapaeum','潘提卡派翁的赫卡泰奥斯'],['Dynamis of Pantikapaion','潘提卡帕伊翁的狄娜米斯']],key:'fictional-court-bosporus'}
};
const courtNameMatches=(entry,name)=>entry?.names.some(pair=>pair[0]===name?.[0]&&pair[1]===name?.[1]);
// These paintings belong to the original fictional consular applicants,
// not to every later person who happens to receive the same generated name.
const CURSUS_PORTRAITS=[
 {faction:'senate',name:['Lucius Varro','卢基乌斯·瓦罗'],age:45,key:'fictional-cursus-lucius-varro',anchor:true},
 {faction:'senate',name:['Publius Varro','普布利乌斯·瓦罗'],age:46,key:'fictional-cursus-publius-varro'},
 {faction:'senate',name:['Aulus Varro','奥卢斯·瓦罗'],age:47,key:'fictional-cursus-aulus-varro'},
 {faction:'senate',name:['Gaius Varro','盖乌斯·瓦罗'],age:48,key:'fictional-cursus-gaius-varro'},
 {faction:'caesar',name:['Lucius Varenus','卢基乌斯·瓦雷努斯'],age:45,key:'fictional-cursus-lucius-varenus'},
 {faction:'caesar',name:['Publius Varenus','普布利乌斯·瓦雷努斯'],age:46,key:'fictional-cursus-publius-varenus'},
 {faction:'caesar',name:['Aulus Varenus','奥卢斯·瓦雷努斯'],age:47,key:'fictional-cursus-aulus-varenus'},
 {faction:'caesar',name:['Gaius Varenus','盖乌斯·瓦雷努斯'],age:48,key:'fictional-cursus-gaius-varenus'}
];
// Original fictional senators only. Generated numeric IDs are not identities.
const SENATOR_PORTRAITS=[
 ['senate','Publius Lentulus','普布利乌斯·伦图卢斯','aristocratic','finance',49,'publius-lentulus'],
 ['senate','Aulus Domitius','奥卢斯·多米提乌斯','military','war',50,'aulus-domitius'],
 ['senate','Gaius Calpurnius','盖乌斯·卡尔普尔尼乌斯','provincial','administration',51,'gaius-calpurnius'],
 ['senate','Marcus Aemilius','马尔库斯·埃米利乌斯','reform','reform',52,'marcus-aemilius'],
 ['senate','Titus Licinius','提图斯·李锡尼乌斯','aristocratic','law',53,'titus-licinius'],
 ['senate','Quintus Sulpicius','昆图斯·苏尔皮基乌斯','military','war',54,'quintus-sulpicius'],
 ['caesar','Lucius Cassius','卢基乌斯·卡西乌斯','reform','reform',55,'lucius-cassius'],
 ['caesar','Gnaeus Valerius','格奈乌斯·瓦莱里乌斯','provincial','administration',56,'gnaeus-valerius'],
 ['caesar','Sextus Fabius','塞克斯图斯·法比乌斯','aristocratic','finance',57,'sextus-fabius'],
 ['caesar','Decimus Junius','德基穆斯·尤尼乌斯','military','war',49,'decimus-junius'],
 ['caesar','Servius Claudius','塞尔维乌斯·克劳狄乌斯','reform','law',50,'servius-claudius'],
 ['caesar','Appius Cornelius','阿庇乌斯·科尔内利乌斯','provincial','administration',51,'appius-cornelius']
];
export function assignSenatorPortraits(state){
 const d=state.world?.dynasties,c=state.world?.cursus;if(!d||!c?.seeded||!c.varroId)return;
 if(SENATOR_PORTRAITS.every(entry=>Object.values(d.senatorPortraitClaims||{}).some(claim=>claim?.key==='fictional-senator-'+entry[6])))return;
 const anchor=[...(c.applicants||[]),...(c.applicationHistory||[])].filter(r=>r.id===c.varroId&&r.faction==='senate'&&r.office==='consul'&&r.statement==='simulated'&&Number.isInteger(r.year)).sort((a,b)=>a.year-b.year)[0];
 if(!anchor)return;d.senatorPortraitClaims||={};
 for(const [faction,en,zh,network,interest,age,slug] of SENATOR_PORTRAITS){
  const key='fictional-senator-'+slug;if(Object.values(d.senatorPortraitClaims).some(claim=>claim?.key===key))continue;
  const ids=[...new Set((c.senators||[]).filter(r=>r.faction===faction&&r.network===network&&r.interest===interest&&r.joined?.year===anchor.year).map(r=>r.id))].filter(id=>{
   const saved=d.catalog?.[id],p=state.world.characters?.[id];return saved?.fictional&&saved.faction===faction&&saved.role?.[0]==='Simulated senator'&&JSON.stringify(saved.name)===JSON.stringify([en,zh])&&p?.birthYear===anchor.year-age;
  });
  if(ids.length!==1||d.senatorPortraitClaims[ids[0]])continue;
  d.senatorPortraitClaims[ids[0]]={key,name:[en,zh],faction,birthYear:anchor.year-age,year:anchor.year};
 }
}
function senatorPortraitKey(state,id){
 const d=state.world?.dynasties,claim=d?.senatorPortraitClaims?.[id],saved=d?.catalog?.[id],p=state.world?.characters?.[id],entry=SENATOR_PORTRAITS.find(x=>'fictional-senator-'+x[6]===claim?.key);
 if(!entry||!saved?.fictional||saved.role?.[0]!=='Simulated senator'||saved.faction!==entry[0]||claim.faction!==entry[0]||JSON.stringify(saved.name)!==JSON.stringify([entry[1],entry[2]])||JSON.stringify(claim.name)!==JSON.stringify([entry[1],entry[2]])||p?.birthYear!==claim.birthYear||claim.birthYear!==claim.year-entry[5])return null;
 return claim.key;
}
export function assignCursusPortraits(state){
 const d=state.world?.dynasties,c=state.world?.cursus;if(!d||!c?.seeded||!c.varroId)return;
 if(CURSUS_PORTRAITS.every(entry=>Object.values(d.cursusPortraitClaims||{}).some(claim=>claim?.key===entry.key)))return;
 const records=[...(c.applicants||[]),...(c.applicationHistory||[])],anchor=records.filter(r=>r.id===c.varroId&&r.faction==='senate'&&r.office==='consul'&&r.statement==='simulated'&&Number.isInteger(r.year)).sort((a,b)=>a.year-b.year)[0];
 if(!anchor)return;d.cursusPortraitClaims||={};
 for(const entry of CURSUS_PORTRAITS){
  if(Object.values(d.cursusPortraitClaims).some(claim=>claim?.key===entry.key))continue;
  const ids=[...new Set(records.filter(r=>r.year===anchor.year&&r.faction===entry.faction&&r.office==='consul'&&r.statement==='simulated').map(r=>r.id))].filter(id=>{
   const saved=d.catalog?.[id],person=state.world.characters?.[id];
   return saved?.fictional&&saved.faction===entry.faction&&JSON.stringify(saved.name)===JSON.stringify(entry.name)&&saved.role?.[0]==='Simulated political candidate'&&person?.birthYear===anchor.year-entry.age&&(!entry.anchor||id===c.varroId);
  });
  if(ids.length!==1||d.cursusPortraitClaims[ids[0]])continue;
  d.cursusPortraitClaims[ids[0]]={key:entry.key,name:[...entry.name],faction:entry.faction,birthYear:anchor.year-entry.age,year:anchor.year};
 }
}
function cursusPortraitKey(state,id){
 const d=state.world?.dynasties,claim=d?.cursusPortraitClaims?.[id],saved=d?.catalog?.[id],person=state.world?.characters?.[id],entry=CURSUS_PORTRAITS.find(x=>x.key===claim?.key);
 if(!entry||!saved?.fictional||saved.faction!==claim.faction||claim.faction!==entry.faction||saved.role?.[0]!=='Simulated political candidate'||JSON.stringify(saved.name)!==JSON.stringify(claim.name)||JSON.stringify(claim.name)!==JSON.stringify(entry.name)||person?.birthYear!==claim.birthYear||claim.birthYear!==claim.year-entry.age)return null;
 return claim.key;
}
export function assignCourtPortrait(state,id){
 const d=state.world?.dynasties,c=state.world?.characters?.[id],saved=d?.catalog?.[id],entry=COURT_PORTRAITS[saved?.faction];
 if(!entry||!c||!saved?.fictional||!courtNameMatches(entry,saved.name)||!Number.isInteger(c.birthYear)||!(d.lives?.[id]||[]).some(e=>e.simulated&&e.en?.startsWith('Entered this campaign as a fictional court nominee;')))return null;
 d.courtPortraitClaims||={};if(d.courtPortraitClaims[id]||Object.values(d.courtPortraitClaims).some(x=>x?.key===entry.key))return null;
 d.courtPortraitClaims[id]={key:entry.key,name:[...saved.name],faction:saved.faction,birthYear:c.birthYear};return entry.key;
}
function courtPortraitKey(state,id){
 const d=state.world?.dynasties,claim=d?.courtPortraitClaims?.[id],c=state.world?.characters?.[id],saved=d?.catalog?.[id],entry=COURT_PORTRAITS[claim?.faction];
 if(!entry||!c||!saved?.fictional||saved.faction!==claim.faction||claim.key!==entry.key||c.birthYear!==claim.birthYear||JSON.stringify(saved.name)!==JSON.stringify(claim.name)||!courtNameMatches(entry,claim.name))return null;
 return claim.key;
}
export function assignLegendPortrait(state,id){
 const d=state.world?.dynasties,c=state.world?.characters?.[id],saved=d?.catalog?.[id],key='fictional-legend-redbeard';
 if(!d||!c||!saved?.fictional||saved.role?.[0]!=='Fictional court nominee in this campaign'||saved.appearance?.verifiedPortrait!==key||saved.appearance?.redBeard!==true||c.sex!=='male'||!Number.isInteger(c.birthYear)||!(d.lives?.[id]||[]).some(e=>e.simulated&&e.en?.startsWith('Entered this campaign as a fictional court nominee;')))return null;
 d.legendPortraitClaims||={};if(d.legendPortraitClaims[id]||Object.values(d.legendPortraitClaims).some(x=>x?.key===key))return null;
 d.legendPortraitClaims[id]={key,name:[...saved.name],faction:saved.faction,birthYear:c.birthYear,sex:c.sex};return key;
}
function legendPortraitKey(state,id){
 const claim=state.world?.dynasties?.legendPortraitClaims?.[id],c=state.world?.characters?.[id],saved=state.world?.dynasties?.catalog?.[id];
 if(!claim||claim.key!=='fictional-legend-redbeard'||!c||!saved?.fictional||saved.appearance?.verifiedPortrait!==claim.key||saved.appearance?.redBeard!==true||c.sex!=='male'||claim.sex!=='male'||saved.faction!==claim.faction||c.birthYear!==claim.birthYear||JSON.stringify(saved.name)!==JSON.stringify(claim.name))return null;
 return claim.key;
}
export function assignBornPortrait(state,id){
 const d=state.world?.dynasties,c=state.world?.characters?.[id],saved=d?.catalog?.[id];
 if(!d||!c||!saved?.fictional||!Array.isArray(saved.name)||!saved.name[0]||!['caesar','senate'].includes(state.player)||c.faction!==state.player||c.institutionalOnly||!BORN_PORTRAITS[c.sex]||!Number.isInteger(c.birthYear)||c.birthYear< -49||c.birthYear>state.year||!Array.isArray(c.parents)||!c.parents.length||!c.parents.every(parent=>state.world.characters[parent]))return null;
 d.bornPortraitClaims||={};if(d.bornPortraitClaims[id])return null;
 const used=new Set(Object.values(d.bornPortraitClaims).map(claim=>claim?.key));
 const key=BORN_PORTRAITS[c.sex].find(candidate=>!used.has(candidate));if(!key)return null;
 d.bornPortraitClaims[id]={key,name:[...saved.name],birthYear:c.birthYear,sex:c.sex,parents:[...c.parents]};return key;
}
function bornPortraitKey(state,id){
 const claim=state.world?.dynasties?.bornPortraitClaims?.[id],c=state.world?.characters?.[id],saved=state.world?.dynasties?.catalog?.[id];
 if(!claim||!c||!saved?.fictional||!BORN_PORTRAITS[claim.sex]?.includes(claim.key)||c.sex!==claim.sex||c.birthYear!==claim.birthYear||!Array.isArray(claim.name)||claim.name[0]!==saved.name?.[0]||claim.name[1]!==saved.name?.[1]||!Array.isArray(claim.parents)||!Array.isArray(c.parents)||JSON.stringify(claim.parents)!==JSON.stringify(c.parents))return null;
 const age=(c.missing||c.alive?state.year:c.deathYear)-c.birthYear;if(!Number.isFinite(age)||age<0)return null;
 return claim.key+(age<5?'-infant':age<18?'-child':'-adult');
}
export function portraitSeedFor(id,person,entry){
 const source=`${id}|${entry?.name?.[0]||''}|${entry?.birth?.[0]??person?.birthYear??''}|${person?.faction||''}|${person?.personalitySeed??''}`;
 let seed=2166136261;for(const character of source){seed^=character.codePointAt(0);seed=Math.imul(seed,16777619)}
 return seed>>>0;
}

const generatedPortraits=new Map();
export function portraitStation(state,id,person,snapshot=null){
 if(snapshot)return ['ruler','commander','official'].includes(snapshot.portraitStation)?snapshot.portraitStation:'civilian';
 if((state.world.leadership?.[person.faction]||[]).includes(id))return 'ruler';
 if((state.armies||[]).some(army=>army.characterId===id&&army.owner===person.faction))return 'commander';
 if(Object.values(state.world.offices?.[person.faction]||{}).includes(id)
  ||Object.values(state.world.localGovernors||{}).some(post=>post?.faction===person.faction&&post.person===id)
  ||Object.values(state.world.cursus?.magistrates||{}).some(holders=>Array.isArray(holders)&&holders.some(term=>term.id===id&&term.faction===person.faction)))return 'official';
 return 'civilian';
}
export function proceduralPortraitSvg(state,id,snapshot=null){
 const person=state.world?.characters?.[id],saved=state.world?.dynasties?.catalog?.[id];
 if(!person||!saved?.fictional||!Array.isArray(saved.name)||!saved.name[0]||!saved.name[1])return null;
 const seed=Number.isInteger(snapshot?.portraitSeed)?snapshot.portraitSeed:Number.isInteger(person.portraitSeed)?person.portraitSeed:portraitSeedFor(id,person,saved),faction=snapshot?.portraitFaction||person.faction;
 // A foreign portrait is the dated appearance actually observed at a meeting.
 // Do not change it using a later hidden death or unobserved appointment.
 const visibleYear=snapshot?(snapshot.resolvedYear??snapshot.year??state.year):person.deathYear??state.year;
 const age=Math.max(0,visibleYear-(person.birthYear??visibleYear)),ageBand=age>=65?3:age>=50?2:age>=35?1:0;
 const station=portraitStation(state,id,person,snapshot);
 const cacheKey=`${id}|${saved.name[0]}|${person.birthYear}|${faction}|${seed}|${ageBand}|${station}`;
 if(generatedPortraits.has(cacheKey))return generatedPortraits.get(cacheKey);
 const skin=['#bd9270','#a87958','#d0a77f','#976b51','#c59c76'][seed%5];
 const hair=ageBand>=3?'#938979':ageBand>=2&&((seed>>>3)&1)?'#80776b':['#241e1b','#473225','#5c4936','#302d2a','#6b5239'][(seed>>>3)%5];
 const robe={caesar:'#823d36',senate:'#664a49',egypt:'#41646b',parthia:'#66523f',armenia:'#4e634a',han:'#355e56',shanshan:'#806d4a',numidia:'#7b6345',mauretania:'#6b5845',galatia:'#5f6243',bosporus:'#4c6072'}[faction]||'#596054';
 const faceWidth=15+(seed>>>18)%5,faceHeight=20+(seed>>>21)%4;
 const eyeY=37+(seed>>>24)%3,leftEye=40-Math.round(faceWidth*.58),rightEye=40+Math.round(faceWidth*.58);
 const hairline=(seed>>>7)%3===0?'M24 31 Q27 13 40 14 Q55 12 57 31 L53 25 Q40 21 27 28 Z':(seed>>>7)%3===1?'M23 31 Q24 12 42 15 Q56 15 57 31 L51 23 Q39 19 29 27 Z':'M24 30 Q25 17 40 16 Q54 16 56 30 L50 25 Q40 18 30 25 Z';
 const beard=person.sex==='male'&&(seed>>>11)%3===0?`<path d="M29 47 Q31 63 40 65 Q50 62 51 47 Q46 56 40 57 Q34 55 29 47" fill="${hair}"/>`:'';
 const headwear=faction==='han'?`<path d="M26 22 L28 14 H52 L54 22 Q40 17 26 22" fill="${hair}" stroke="#a39370" stroke-width="1"/>`:(seed>>>15)%4===0?`<path d="M25 24 Q40 17 55 24" fill="none" stroke="#ad9569" stroke-width="2"/>`:'';
 const cheek=ageBand>=2?`<path d="M${leftEye-4} 45 q4 2 7 0 M${rightEye-3} 45 q4 2 7 0" fill="none" stroke="#765844" stroke-width=".7" opacity=".6"/>`:'';
 const eyebrows=(seed>>>26)%3===0?`<path d="M${leftEye-4} ${eyeY-4} q5 -2 9 0 M${rightEye-4} ${eyeY-4} q5 -2 9 0" fill="none" stroke="${hair}" stroke-width="1"/>`:'';
 const collar=(seed>>>28)%3===0?`<path d="M28 58 L40 66 L52 58" fill="none" stroke="#d4c4a0" stroke-width="3"/>`:`<path d="M28 57 L40 69 L52 57" fill="none" stroke="#b8a179" stroke-width="2"/>`;
 const stationDetail=station==='ruler'?'<path d="M24 60 L40 74 L56 60" fill="none" stroke="#c5a96b" stroke-width="3"/><path d="M21 65 L13 72 M59 65 L67 72" fill="none" stroke="#c5a96b" stroke-width="2"/>':station==='commander'?'<path d="M10 78 Q14 61 29 57 L39 68" fill="none" stroke="#b9a17b" stroke-width="4"/><circle cx="26" cy="59" r="3" fill="#c7ab70"/>':station==='official'?'<path d="M30 61 L40 72 L50 61" fill="none" stroke="#b9a984" stroke-width="2"/><path d="M35 62 L40 68 L45 62" fill="none" stroke="#8f7959" stroke-width="1"/>':'';
 const svg=`<svg class="portrait-procedural" data-station="${station}" viewBox="0 0 80 80" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><rect width="80" height="80" fill="#253631"/><path d="M6 80 Q9 57 28 57 L52 57 Q71 57 74 80" fill="${robe}"/><path d="M32 53 L33 63 Q40 69 47 63 L48 53" fill="${skin}"/><ellipse cx="40" cy="37" rx="${faceWidth}" ry="${faceHeight}" fill="${skin}"/><path d="${hairline}" fill="${hair}"/>${headwear}${eyebrows}<path d="M${leftEye-3} ${eyeY} h6 M${rightEye-3} ${eyeY} h6" stroke="${hair}" stroke-width="1.5" stroke-linecap="round"/><path d="M40 ${eyeY+2} l-2 9 h4" fill="none" stroke="#6f4e3b" stroke-width="1"/><path d="M35 54 Q40 56 45 54" fill="none" stroke="#754e42" stroke-width="1"/>${cheek}${beard}${collar}${stationDetail}<path d="M6 79 H74" stroke="#9f8962" stroke-width="2"/></svg>`;
 if(generatedPortraits.size>=512)generatedPortraits.delete(generatedPortraits.keys().next().value);
 generatedPortraits.set(cacheKey,svg);return svg;
}
export function observedProceduralPortrait(state,id){
 const now=state.year*12+state.month;
 return (state.meetings||[]).map(m=>{
  if(m.actor===state.player&&m.target===id)return m;
  if(!m.privateAsylum&&m.targetFaction===state.player&&m.person===id)return {...m,portraitSeed:m.personPortraitSeed,portraitFaction:m.personPortraitFaction,portraitStation:m.personPortraitStation};
  return null;
 }).filter(m=>m?.status==='met'&&Number.isInteger(m.portraitSeed)&&typeof m.portraitFaction==='string'&&Number.isFinite(m.resolvedYear??m.year)&&Number.isInteger(m.resolvedMonth??m.month)&&(m.resolvedMonth??m.month)>=1&&(m.resolvedMonth??m.month)<=12&&(m.resolvedYear??m.year)*12+(m.resolvedMonth??m.month)<=now).sort((a,b)=>((b.resolvedYear??b.year)*12+(b.resolvedMonth??b.month))-((a.resolvedYear??a.year)*12+(a.resolvedMonth??a.month)))[0]||null;
}
export function fictionalPortraitKey(state,id){
 const entry=OPENING_PORTRAITS[id],person=state.world?.characters?.[id],saved=state.world?.dynasties?.catalog?.[id];
 const senator=senatorPortraitKey(state,id);if(senator)return senator;
 const cursus=cursusPortraitKey(state,id);if(cursus)return cursus;
 const legend=legendPortraitKey(state,id);if(legend)return legend;
 const court=courtPortraitKey(state,id);if(court)return court;
 const born=bornPortraitKey(state,id);if(born)return born;
 if(entry&&saved?.fictional&&saved.name?.[0]===entry[0]&&saved.name?.[1]===entry[3]&&person?.birthYear===entry[1]&&(saved.faction==null||saved.faction===entry[5])&&(person.sex==null||person.sex==='unknown'||person.sex===entry[4]))return entry[2];
 if(state.scenario==='ambitious_general'&&state.scenarioGeneral===id&&saved?.fictional&&saved.name?.[0]==='Lucius Valerius Varus'&&person?.birthYear===-86)return 'fictional-varus';
 if(saved?.fictional&&person?.institutionalOnly){for(const [institution,seat,name,birth,key] of INSTITUTION_PORTRAITS){const office=state.world?.religiousInstitutions?.find(o=>o.id===institution);if(office?.council?.[seat]===id&&saved.name?.[0]===name&&person.birthYear===birth)return key}}
 const scenario=state.world?.dynasties?.scenario;if(!scenario||!saved?.fictional)return null;
 for(const [role,portrait] of Object.entries(SCENARIO_PORTRAITS))if(scenario[role]===id&&saved.name?.[0]===portrait[0]&&person?.birthYear===portrait[1])return portrait[2];
 return null;
}
// Foreign artwork becomes available only from this viewer's completed meeting
// snapshot. It must not be recomputed from the person's current hidden state.
export function observedFictionalPortrait(state,id){
 const allowed=new Set([...Object.values(OPENING_PORTRAITS).map(x=>x[2]),...Object.values(SCENARIO_PORTRAITS).map(x=>x[2]),...INSTITUTION_PORTRAITS.map(x=>x[4]),...Object.values(COURT_PORTRAITS).map(x=>x.key),'fictional-legend-redbeard',...CURSUS_PORTRAITS.map(x=>x.key),...SENATOR_PORTRAITS.map(x=>'fictional-senator-'+x[6]),...Object.values(BORN_PORTRAITS).flatMap(keys=>keys.flatMap(key=>[key+'-infant',key+'-child',key+'-adult'])),'fictional-varus']),now=state.year*12+state.month;
 return (state.meetings||[]).map(m=>({m,key:m.actor===state.player&&m.target===id?m.portraitKey:!m.privateAsylum&&m.targetFaction===state.player&&m.person===id?m.personPortraitKey:null})).filter(({m,key})=>m.status==='met'&&allowed.has(key)&&Number.isFinite(m.resolvedYear??m.year)&&Number.isInteger(m.resolvedMonth??m.month)&&(m.resolvedMonth??m.month)>=1&&(m.resolvedMonth??m.month)<=12&&(m.resolvedYear??m.year)*12+(m.resolvedMonth??m.month)<=now).sort((a,b)=>((b.m.resolvedYear??b.m.year)*12+(b.m.resolvedMonth??b.m.month))-((a.m.resolvedYear??a.m.year)*12+(a.m.resolvedMonth??a.m.month)))[0]?.key||null;
}
