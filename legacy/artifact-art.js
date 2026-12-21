// Original illustrations for the Legacy collection. All coordinates use a 180 × 150 case.
const repeat=(count,draw)=>Array.from({length:count},(_,i)=>draw(i)).join('');
const group=(transform,body)=>'<g transform="'+transform+'">'+body+'</g>';
const place=(x,y,scale,body)=>group('translate('+x+' '+y+') scale('+scale+')',body);
const path=(d,fill='none',stroke='#492d1f',width=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
const circle=(x,y,r,fill,stroke='#533421',w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
const rect=(x,y,w,h,fill,r=0,stroke='#543420')=>'<rect x="'+x+'" y="'+y+'" rx="'+r+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'"/>';
const gold='url(#gold)',stone='url(#stone)',paper='url(#paper)',red='url(#red)',wood='url(#wood)',ink='#67442d',cream='#ffecac',green='#326053';
const gradient=(id,colors)=>'<linearGradient id="'+id+'" x2="1" y2=".24">'+colors.split(' ').map((c,i,list)=>'<stop offset="'+i/(list.length-1)+'" stop-color="#'+c+'"/>').join('')+'</linearGradient>';
const materials=gradient('gold','86501f d59638 ffe38a b57526 f9d083 875321')+
 gradient('stone','69665b aea791 f4edd8 c9c2ac 827b69')+gradient('wood','542c1a c18246 743518 a35b29 54311b')+
 gradient('paper','b98047 e4bd7b f8dfaa e5c68a c99455')+gradient('red','611722 a43629 d65535 922119 5a1820');
const twig=path('M0 0Q-29-15-17-42','none',ink,2)+repeat(6,i=>group('rotate('+(-47+i*15)+' 9 -25)',path('M-19-24Q-30-26-29-36Q-20-34-19-24M-19-24Q-19-34-11-36Q-10-28-19-24',gold,ink,.7)));
const wreath=twig+group('scale(-1 1)',twig);
const grain=path('M0 22V-25M-6 10L-12-23M6 10L12-23','none',ink,1.2)+repeat(5,i=>place(0,12-i*7,1,path('M0 1Q-11-2-9-9Q-2-8 0 1Q11-2 9-9Q2-8 0 1',gold,ink,.8)))+path('M0-18Q-6-24 0-33Q6-24 0-18',gold);
const wheel=circle(0,0,19,'none',ink,5)+circle(0,0,19,'none',cream,2)+repeat(6,i=>group('rotate('+i*60+')',path('M0 0V-18','none',cream,2)))+circle(0,0,5,gold);
const temple=path('M-25 19H25V23H-25ZM-22-8H22V-4H-22ZM-26-9L0-23L26-9Z',gold)+repeat(4,i=>rect(i*12-20,-4,5,23,stone))+circle(0,-14,2,ink);
const ship=path('M-27 6Q-11 10 19 5L27-3Q25 11 15 15H-13Z',wood)+path('M0 6V-24M-18-19H17','none',ink,2)+path('M-17-18H16Q10-9 15 0Q0-3-19 1Q-13-8-17-18',stone)+path('M-25 20Q-21 17-15 20T-3 20T9 20T21 20','none',green,2);
const scales=path('M0-23V20M-19-12H19M-12 21H12','none',ink,3)+[-17,17].map(x=>place(x,0,1,path('M-9 5L0-12L9 5Z')+path('M-10 5H10Q0 22-10 5',gold))).join('')+circle(0,-14,4,gold);
const seal=(x,y,size,emblem)=>place(x,y,size,path('M-15-6Q-15-18-4-15Q5-20 15-9L17 4Q12 18-2 16Q-20 15-15-6',red)+circle(0,0,12,'#902822','#e68555',1.5)+place(0,0,.36,emblem));
const lines=(w,count,color=ink)=>repeat(count,i=>path('M0 '+i*5+'h'+(w-(i*13)%14),'none',color,1.4));
const roll=(mark,tilt)=>group('rotate('+tilt+' 90 75)',path('M43 31H135V119H43Z',paper)+
 [30,118].map(y=>rect(33,y-3,114,7,wood,3)+rect(39,y-6,100,12,paper,5)+path('M44 '+(y-3)+'h88','none',cream)).join('')+
 place(54,46,.95,lines(70,4))+place(54,75,.9,lines(48,7))+path('M109 110L98 135L110 130L114 139L125 107',red)+seal(116,98,1.25,mark));
const tablet=(mark,angle,tint)=>group('rotate('+angle+' 90 75)',rect(27,34,126,88,wood,5)+rect(30,30,120,86,wood,4)+
 [37,96].map(x=>rect(x,37,47,71,tint,2)+rect(x+2,39,43,67,'none',1,'#c29253')).join('')+
 place(60,70,.76,mark)+place(101,45,.95,lines(38,12,'#dfb978'))+
 [47,96].map(y=>rect(81,y,18,5,gold,2)).join('')+path('M115 126L156 49L161 51L119 127L113 133Z',gold));
const dossier=(symbol,tint,angle)=>group('rotate('+angle+' 90 75)',rect(37,27,112,100,wood,3)+group('rotate(-8 85 74)',rect(34,29,107,90,paper))+rect(41,22,102,94,paper)+
 rect(49,31,86,3,tint)+place(56,44,1,lines(75,3))+place(84,83,.93,symbol)+path('M43 107H144M124 23V118','none',tint,3)+seal(123,105,.85,grain));
const arch=path('M-30 18V-17H30V18H24V2A10 10 0 0 0 4 2V18H-4V2A10 10 0 0 0-24 2V18Z',stone)+path('M-32-12H32M-32-17H32M0-10V16','none',ink,2);
const tabletMap=path('M-22-24H14L24-4L18 24H-25ZM-15 24L-5-24M-21-9L21 5M-12 8L17 12','none',cream,1.5)+circle(-9,-5,3,red);
const tower=rect(-16,-19,32,40,'#b3603b')+repeat(5,i=>path('M-16 '+(i*7-12)+'h32m-16 0v-7','none',cream))+path('M-21-19L0-29L21-19ZM-23 22H23',wood);
const cup=(metal,high)=>path('M61 44Q23 29 41 60Q49 73 69 74M119 44Q157 29 139 60Q131 73 111 74','none','#dda546',6)+
 path(high?'M57 35H123Q123 81 96 88V110L117 119H63L84 110V88Q57 81 57 35':'M46 44H134Q122 80 96 82V103L119 115H61L84 103V82Q58 80 46 44',metal)+
 rect(high?53:43,high?31:40,high?74:94,7,metal,3)+rect(63,high?119:115,54,5,metal,2)+place(90,60,.77,high?wheel:place(0,19,.87,wreath));
const art={
 'captured-standard':rect(86,21,8,114,wood,2)+path('M90 9L99 25L90 32L81 25Z',gold)+rect(40,31,100,5,gold,2)+
 path('M51 36H129V101L90 115L51 101Z',red)+path('M55 36V98L90 110L125 98V36','none',cream,2)+place(90,95,1,wreath)+place(90,71,.57,grain),
 'massilia-source-dossier':dossier(tower,'#77402d',-6),
 'festival-mask':path('M47 53Q37 85 57 90M133 53Q143 85 123 90','none',gold,8)+path('M48 47Q90 10 132 47L126 89Q90 165 54 89Z',paper)+
 repeat(11,i=>group('rotate('+(i-5)*11+' 90 78)',circle(90,25,8,wood)+circle(90,25,4,gold)))+
 path('M57 55Q70 46 84 60M96 60Q110 46 123 55','none',ink,4)+path('M59 64Q69 56 82 65Q70 77 59 64M98 65Q111 56 121 64Q110 77 98 65M68 89Q90 102 112 89Q90 133 68 89','#281e1b',ink,3)+path('M90 60L83 84L98 83',gold),
 'festival-programme':tablet(wheel,-8,'#703b30'),
 'catinius-scroll':roll(grain,12),
 'catinius-appeal-tablet':tablet(scales,6,'#432c27'),
 'catinius-court-record':dossier(scales,'#92341f',5),
 'boundary-ruling-tablet':tablet(tabletMap,-4,'#394c44'),
 'harbor-seal-dossier':dossier(ship,green,-9),
 'succession-charter':roll(temple,-7)+place(65,96,.52,wreath),
 'villa-seal':path('M57 90L44 136L67 127L73 139L90 90L108 138L116 124L134 133L123 76',red)+seal(90,64,2.95,temple),
 'villa-reprisal-letter':group('rotate(9 90 75)',rect(29,37,122,79,paper,3)+path('M30 115L90 65L150 115',paper)+path('M29 37L90 87L151 37Z',paper)+path('M90 37V116','none','#832323',4)+seal(90,81,1.2,scales)),
 'villa-relief-ledger':tablet(grain,11,'#544029'),
 'victory-map':group('rotate(-6 90 75)',path('M21 34L70 24L107 36L156 26V112L107 124L70 112L21 123Z',paper)+path('M22 83L44 73L63 82L73 94L96 91L116 74L134 72L139 57L155 49V111L107 123L70 110L22 122Z','#648587')+path('M70 24V111M107 36V123','none','#957350')+path('M38 64L57 48L81 68L106 53L132 47','none','#952b20',3)+[ [38,64],[57,48],[81,68],[106,53],[132,47]].map(([x,y])=>circle(x,y,3,gold)).join('')+place(118,97,.69,ship)),
 'race-cup':cup(gold,false),
 'tight-cup':cup(stone,true),
 'laurel-coin':circle(90,77,54,'#915927')+circle(90,73,53,gold)+circle(90,73,48,'none',cream,2)+repeat(40,i=>group('rotate('+i*9+' 90 73)',circle(90,29,1.6,ink,'none')))+place(90,104,1.3,wreath)+place(90,75,.77,grain),
 'grain-tablet':tablet(grain,-8,'#793930')+place(139,103,1.05,grain),
 'grain-contract-review':dossier(grain,'#765423',8),
 'will-wax':group('rotate(-14 90 75)',rect(44,21,92,106,wood,4)+rect(50,27,80,94,'#522f2c',2)+place(58,38,1,lines(62,9,'#ceab6f'))+path('M43 97H136M92 21V127','none','#dba754',3)+seal(92,97,1.38,wheel)),
 'bridge-plan':group('rotate(-8 90 75)',rect(20,31,140,88,paper)+place(90,75,1.85,arch)+path('M28 40H151M28 114H151M35 109Q45 102 55 109T75 109T95 109T115 109T135 109','none',green,2)),
 'allotment':path('M58 117L61 38L75 23L110 20L125 32L124 116L111 127Z',stone)+path('M111 127V41L125 32V116Z','#847963')+path('M61 38L111 41M73 90H100M74 98H94M80 79V51M68 65H95','none','#75644a',2)+path('M32 125L59 112L80 118L124 114L147 127Z',wood),
 'aqueduct-plan':dossier(arch,green,7),
 'peacock-feather':group('rotate(29 90 75)',path('M90 120Q17 8 91 12Q155 18 90 120',green)+repeat(15,i=>path('M90 '+(116-i*4)+'q-24-20 -30-39M90 '+(116-i*4)+'q24-20 30-39','none',i%2?'#b1a154':'#52968a',1.3))+path('M90 147V44','none','#e6bc71',2)+circle(90,45,22,gold)+circle(90,48,17,'#258884')+circle(90,50,12,'#163658')+circle(90,53,7,'#191d2a')),
 'purple-cloth':group('rotate(-8 90 75)',repeat(25,i=>path('M'+(41+i*4)+' 104v20','none','#cb9a61',2))+path('M37 30Q91 14 143 35V110Q91 91 37 116Z','url(#purple)')+repeat(17,i=>path('M37 '+(33+4*i)+'q52-16 106 4','none','#ffffff',.22))+path('M37 40Q91 23 143 44M37 105Q91 83 143 100','none','#c6934f',4)+repeat(11,i=>place(42+i*9,96-7*Math.sin(i*.31),.7,path('M0 0L5-6L10 0L5 6Z',gold)))),
 'merchant-ledger':tablet(ship,4,'#2c4849'),
};
export function artifactArt(id){
 if(!Object.hasOwn(art,id))throw new Error('Missing museum illustration: '+id);
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 150"><defs>'+materials+gradient('purple','401635 863769 5b214d 9c4771 642152 380d35')+
 '<radialGradient id="case"><stop stop-color="#39534b"/><stop offset="1" stop-color="#11231f"/></radialGradient><filter id="shadow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="1" dy="4" stdDeviation="3" flood-opacity=".55"/></filter></defs>'+
 rect(0,0,180,150,'url(#case)',0,'none')+rect(5,5,170,140,'none',1,'#796648')+
 '<g stroke-linejoin="round" stroke-linecap="round" filter="url(#shadow)">'+art[id]+'</g></svg>';
 return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);
}
