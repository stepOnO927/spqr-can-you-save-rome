// Display chronology never changes operational territory IDs or saved names.
// The Lugdunum colony was founded in 43 BCE; the 49 BCE map marks its later site.
export const LUGDUNUM_SOURCE='https://lugdunum.grandlyon.com/en/a-museum-of-sites/lyon-s-origins';
export function historicalSiteName(id,year,language,names){
 if(id==='t032'&&year< -43)return language==='zh'?'后来的卢格杜努姆所在地':'Later Lugdunum site';
 return Array.isArray(names)?names[language==='zh'?1:0]:names;
}

export function historicalSiteNote(id,year,language){
 if(id!=='t032')return '';
 if(year< -43)return language==='zh'
  ?'罗马殖民城卢格杜努姆直到前43年才建立。此标记指后来的城市所在地；附近沃兹一带此前已有聚落和贸易。游戏领土的人口与控制范围代表较广的战区，并非前49年的殖民城。'
  :'The Roman colony of Lugdunum was founded in 43 BCE. This marker identifies its later site; settlement and trade already existed nearby in Vaise. The game territory’s population and control describe a wider theater, not a colony already present in 49 BCE.';
 return language==='zh'
  ?'卢格杜努姆罗马殖民城建立于前43年。地图轮廓是游戏战区划分，不代表已测定的古代市界。'
  :'The Roman colony of Lugdunum was founded in 43 BCE. This map outline is a gameplay theater, not a surveyed ancient city boundary.';
}

export const MUNDA_SOURCE='https://tesauros.cultura.gob.es/tesauros/tesauros/alfabetico/m?termino=https%3A%2F%2Ftesauros.cultura.gob.es%2Ftesauros%2Ftoponimiahistorica%2F1212762&tesauro=https%3A%2F%2Ftesauros.cultura.gob.es%2Ftesauros%2Ftoponimiahistorica';
export function mundaNote(language){
 const zh=language==='zh';
 const description=zh?'蒙达的确切位置仍有争议。候选地点包括蒙蒂利亚，以及埃斯特帕、奥苏纳和埃西哈附近。此标记仅代表战区。':'The site of Munda is disputed. Proposed locations include Montilla and areas near Estepa, Osuna and Écija. This marker represents the wider theater.';
 return `${description} <a href="${MUNDA_SOURCE}" target="_blank" rel="noopener noreferrer">${zh?'西班牙文化部地名录':'Spanish Ministry of Culture gazetteer'} ↗</a>`;
}
