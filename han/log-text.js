import {FACTIONS, REGIONS} from './data.js?v=world-main-merge-1';

// The shared simulation ledger contains AI events from every court. A player
// chronicle may show only events involving that court, rather than treating
// a hidden foreign event as an automatically delivered news report.
export function visibleHanLog(state,entry,viewer=state.player){
 if(viewer==null)return true;
 if(entry?.parties?.includes(viewer)||entry?.faction===viewer||entry?.faction2===viewer)return true;
 const people=[entry?.who,entry?.who2].filter(Boolean);
 if(people.length&&people.every(id=>state.persons?.[id]?.faction===viewer))return true;
 if(viewer==='han'&&['court','throne','life','disaster'].includes(entry?.kind)&&!entry?.faction&&!entry?.faction2&&people.every(id=>!state.persons?.[id]?.faction||state.persons[id].faction==='han'))return true;
 return ['warning','finale'].includes(entry?.kind)&&(!entry?.faction||entry.faction===viewer);
}

export function formatHanLog(state, entry, lang = 0) {
 const text = entry?.text ?? entry?.message ?? entry;
 const template = Array.isArray(text) ? (text[lang] ?? text[0]) : text;
 const person = id => state.persons?.[id]?.name?.[lang] ?? id ?? '';
 const faction = id => FACTIONS[id]?.name?.[lang] ?? id ?? '';
 const region = id => REGIONS.find(item => item.id === id)?.name?.[lang] ?? id ?? '';
 return String(template ?? '').replace(/%NAME2%|%NAME%|%REGION%|%FACTION2%|%FACTION%/g, token => ({
  '%NAME2%': person(entry?.who2),
  '%NAME%': person(entry?.who),
  '%REGION%': region(entry?.region),
  '%FACTION2%': faction(entry?.faction2),
  '%FACTION%': faction(entry?.faction),
 })[token]);
}
