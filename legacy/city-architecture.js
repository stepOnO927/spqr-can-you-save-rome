// Small interpretive elevations for the permanent city. They appear only
// after a site is purchased; no silhouette claims to reconstruct 49 BCE Rome.
const stone='#dcc59a',light='#f2deb4',shade='#a88761',dark='#493c34',roof='#914d36',roofLight='#b56b49',water='#4f8280';
const outline=`stroke="${dark}" stroke-width="2" stroke-linejoin="round"`;
const plinth=`<path d="M12 84 72 67 133 84 74 99Z" fill="${shade}" ${outline}/><path d="M12 84v7l62 12v-4Zm62 15v4l59-12v-7Z" fill="${dark}" opacity=".65"/>`;
const column=x=>`<path d="M${x} 51h8l-1 28h-6Z" fill="${light}" ${outline}/><path d="M${x-2} 49h12v4h-12Zm0 29h12v4h-12Z" fill="${stone}" ${outline}/>`;
const columns=(xs)=>xs.map(column).join('');
const portico=(count=5)=>{const xs=count===5?[32,50,68,86,104]:[38,60,82,104];return `<path d="M23 46h98v34H23Z" fill="${shade}" ${outline}/><path d="M20 46 72 18l52 28Z" fill="${roofLight}" ${outline}/><path d="M23 45h98v7H23Z" fill="${stone}" ${outline}/>${columns(xs)}<path d="M20 82h104v5H20Z" fill="${stone}" ${outline}/>`};
const hall=(door=true)=>`<path d="M23 43 72 28l49 15v37L72 93 23 80Z" fill="${stone}" ${outline}/><path d="M23 43 72 17l49 26-49-15Z" fill="${roof}" ${outline}/><path d="M72 28v65" fill="none" ${outline}/>${door?`<path d="M84 61a11 11 0 0 1 22 0v24l-22 5Z" fill="${dark}" stroke="${light}" stroke-width="2"/>`:''}`;
const figures={
 curia:`${hall()}<path d="M30 54h25v6H30Zm0 12h25v6H30Z" fill="${light}" ${outline}/><path d="M83 37h27v7H83Z" fill="${roofLight}" ${outline}/><path d="M95 55v-8m-7 8h14" stroke="${dark}" stroke-width="3"/>`,
 archive:`${hall()}<path d="M27 52h36v23H27Z" fill="${shade}" ${outline}/><path d="M32 57h7v13h-7Zm10 0h7v13h-7Zm10 0h7v13h-7Z" fill="${dark}"/><path d="M83 49h29v5H83Zm0 9h29v5H83Z" fill="${light}" ${outline}/><path d="M84 70q10-6 18 0" fill="none" stroke="${roof}" stroke-width="3"/>`,
 arch:`<path d="M20 39h104v47H20Z" fill="${stone}" ${outline}/><path d="M17 30h110v11H17Z" fill="${light}" ${outline}/><path d="M21 19h102v11H21Z" fill="${shade}" ${outline}/><path d="M48 85V66a24 24 0 0 1 48 0v19Z" fill="${dark}" stroke="${dark}" stroke-width="3"/><path d="M51 82V66a21 21 0 0 1 42 0v16Z" fill="#677469"/><path d="M27 45h16v38H27Zm74 0h16v38h-16Z" fill="${light}" ${outline}/><path d="M48 26h48" stroke="${roof}" stroke-width="3"/>`,
 camp:`<path d="M18 48 73 34l54 14v34L73 97 18 82Z" fill="#ab8c60" ${outline}/><path d="M20 53 73 39l51 14" fill="none" stroke="${light}" stroke-width="4"/>${[28,45,61,79,97,115].map(x=>`<path d="M${x} 47v36" stroke="${dark}" stroke-width="3"/>`).join('')}<path d="M34 69 53 43l19 26Z" fill="${roof}" ${outline}/><path d="M72 70 91 45l21 25Z" fill="${roofLight}" ${outline}/><path d="M47 69h12v13H47Zm40 1h12v13H87Z" fill="${dark}"/>`,
 museum:`<path d="M16 55 73 40l54 15v29L73 99 16 84Z" fill="${stone}" ${outline}/><path d="M16 55 73 24l54 31-54-15Z" fill="${roof}" ${outline}/><path d="M29 64h85v21H29Z" fill="${shade}" ${outline}/>${columns([35,52,69,86,103])}<path d="M27 61h91v5H27Z" fill="${light}" ${outline}/><path d="M72 35a10 10 0 0 1 20 0" fill="none" stroke="${light}" stroke-width="3"/>`,
 temple:`${portico()}<path d="M61 38h22" stroke="${light}" stroke-width="3"/><circle cx="72" cy="36" r="3" fill="${light}"/><path d="M26 87h95" stroke="${roof}" stroke-width="3"/>`,
 circus:`<ellipse cx="72" cy="68" rx="61" ry="28" fill="${stone}" ${outline}/><ellipse cx="72" cy="68" rx="49" ry="20" fill="${roof}" ${outline}/><ellipse cx="72" cy="68" rx="38" ry="13" fill="#c69f71" ${outline}/><path d="M42 68h60" stroke="${light}" stroke-width="5"/><path d="M62 62v12m21-12v12" stroke="${dark}" stroke-width="2"/><path d="M19 49q53-37 106 0" fill="none" stroke="${shade}" stroke-width="7"/>`,
 library:`${portico(4)}<path d="M52 40q20-20 40 0" fill="none" stroke="${light}" stroke-width="3"/><path d="M59 62h25v12H59Z" fill="${dark}"/><path d="M64 63q5-5 9 0 5-5 9 0v9q-5-4-9 0-4-4-9 0Z" fill="${light}"/>`,
 harbor:`<path d="M12 86q33-10 62-2t58-3v18H12Z" fill="${water}"/><path d="M17 63 73 47l50 16v24L73 100 17 86Z" fill="${stone}" ${outline}/><path d="M17 63 73 37l50 26-50-16Z" fill="${roof}" ${outline}/><path d="M83 65h28v22l-28 7Z" fill="${shade}" ${outline}/><path d="M30 71v17m14-21v23m14-26v28" stroke="${dark}" stroke-width="3"/><path d="M118 48v34m-11-26h20" stroke="${dark}" stroke-width="3"/><path d="M118 48l-12 8 12 8Z" fill="${light}"/>`,
 court:`${portico()}<path d="M54 66h35v14H54Z" fill="${shade}" ${outline}/><path d="M72 45v20m-16-12h32m-30 0-7 12h14Zm28 0-7 12h14Z" fill="none" stroke="${dark}" stroke-width="2"/>`,
 intelligence:`<path d="M44 35h55v49L72 96 44 84Z" fill="${stone}" ${outline}/><path d="M41 35 72 16l30 19-30-10Z" fill="${roof}" ${outline}/><path d="M57 44h29v9H57Zm2 20h25v9H59Z" fill="${dark}" stroke="${light}" stroke-width="2"/><path d="M72 16V5m0 0 11 5-11 5" stroke="${dark}" stroke-width="2" fill="${roofLight}"/><path d="M47 84V35m50 49V35" stroke="${shade}" stroke-width="3"/>`,
 palace:`<path d="M13 55 40 42l29 13v32L40 98 13 86Z" fill="${stone}" ${outline}/><path d="M75 55 104 42l27 13v31l-27 12-29-11Z" fill="${stone}" ${outline}/><path d="M13 55 40 31l29 24-29-13Zm62 0 29-24 27 24-27-13Z" fill="${roof}" ${outline}/><path d="M48 43 72 28l24 15v41L72 96 48 84Z" fill="${light}" ${outline}/><path d="M48 43 72 18l24 25-24-15Z" fill="${roofLight}" ${outline}/><path d="M64 63h16v28H64Z" fill="${dark}"/><path d="M24 64h14v9H24Zm82 0h14v9h-14Z" fill="${dark}"/>`
};
export function cityArchitecture(id){
 const figure=figures[id];
 if(!figure)return '';
 return `<svg class="city-miniature" viewBox="0 0 144 104" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><ellipse cx="73" cy="91" rx="62" ry="10" fill="#16241d" opacity=".45"/>${id==='circus'?figure:plinth+figure}</svg>`;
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
