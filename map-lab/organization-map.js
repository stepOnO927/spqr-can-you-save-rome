import {reportedDiplomacy} from '../diplomatic-knowledge.js?v=world-main-merge-1';
import {isDeliveredReport} from '../person-knowledge.js?v=world-main-merge-1';
import {REGIONS} from '../data.js?v=world-main-merge-1';
import {reportedControl} from '../control-intelligence.js?v=world-main-merge-1';
import {openingCourtSeat} from '../paths.js';
import {knownLocalLeagues} from '../local-leagues.js';

// A nonmember sees only a dated diplomatic report. A member may inspect its
// own current charter even before the monthly report cycle runs.
export function knownOrganizations(state,viewer){
 const records=new Map(reportedDiplomacy(state,viewer).filter(x=>x.kind==='coalition'||x.kind==='organization').map(x=>[x.id,{...x,own:x.parties.includes(viewer)}]));
 for(const record of records.values())if(record.own&&![...(state.coalitions||[]),...(state.world?.commercialLeagues||[]),...(state.world?.culturalLeagues||[])].some(c=>c.id===record.id&&c.status==='active'&&c.parties.includes(viewer)))record.status='ended';
 for(const c of state.coalitions||[])if(c.status==='active'&&c.parties.includes(viewer))records.set(c.id,{id:c.id,kind:'coalition',type:c.kind||'defensive',name:c.name||`${c.kind==='federal'?'Federation':c.kind==='confederal'?'Confederation':c.kind==='political'?'Political League':c.kind==='offensive'?'Offensive Coalition':'Defensive Coalition'} ${c.id.split(':').pop()}`,parties:[...c.parties],leader:c.leader,target:c.target,status:'active',year:state.year,month:state.month,source:'participant',own:true,cohesion:c.cohesion,start:c.start,charter:c.charter,reserve:c.kind==='confederal'?c.reserve:undefined,resolutions:['political','confederal','federal'].includes(c.kind)&&Array.isArray(c.resolutions)?c.resolutions:[]});
 for(const c of state.world?.commercialLeagues||[])if(c.status==='active'&&c.parties.includes(viewer))records.set(c.id,{id:c.id,kind:'organization',type:'commercial',name:c.name,parties:[...c.parties],leader:c.leader,status:'active',year:state.year,month:state.month,source:'participant',own:true,cohesion:c.cohesion,reserve:c.reserve,start:c.start,charter:c.charter});
 for(const c of state.world?.culturalLeagues||[])if(c.status==='active'&&c.parties.includes(viewer))records.set(c.id,{id:c.id,kind:'organization',type:'cultural',name:c.name,parties:[...c.parties],leader:c.leader,tradition:c.tradition,status:'active',year:state.year,month:state.month,source:'participant',own:true,cohesion:c.cohesion,reserve:c.reserve,start:c.start,charter:c.charter});
 for(const c of knownLocalLeagues(state,viewer))records.set(c.id,c);
 return [...records.values()].filter(record=>isDeliveredReport(state,record)).sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true}));
}


// These labels are derived from the same signed or dated record as the panel.
// Do not read foreign charters, army positions or live city ownership here.
export function organizationName(record,language){
 const raw=record?.name;
 return (Array.isArray(raw)?raw[language==='zh'?1:0]:raw)||record?.id||'';
}

export function organizationFootprint(state,viewer,record){
 const sites=new Map(),local=record?.type==='local_defensive';
 if(record?.status!=='active')return [];
 const active=new Set(state.regions.map(r=>r.id));
 function add(theater,party,seat,report){
  if(!active.has(theater))return;
  if(!sites.has(theater))sites.set(theater,{theater,parties:[],local,coordinator:false,year:report.year,month:report.month});
  const site=sites.get(theater);
  if(!site.parties.includes(party))site.parties.push(party);
  if(party===record.leader&&seat===theater)site.coordinator=true;
 }
 if(local){
  // A local treaty identifies the host theater, not the whole province or
  // the exact position of a court. Several members can share one theater.
  for(const id of record.parties){
   const theater=record.memberTheaters?.[id];
   add(theater,id,theater,record);
  }
 }else{
  const core=REGIONS.filter(r=>r.owner===record.leader&&active.has(r.id)).map(r=>r.id);
  const seat=openingCourtSeat(record.leader,core);
  for(const id of active){
   const report=reportedControl(state,viewer,id);
   if(report?.owner&&record.parties.includes(report.owner))add(id,report.owner,seat,report);
  }
 }
 return [...sites.values()];
}

export function organizationMapColor(owners,organization){
 if(organization?.type==='local_defensive')return '#65756d';
 if(owners.length!==1)return '#b39757';
 const owner=owners[0];
 if(!owner||owner==='shared')return '#777b76';
 if(!organization)return '#65756d';
 return organization.parties.includes(owner)?'#9673b6':'#65756d';
}

export function organizationsForOwner(organizations,owner){
 return owner&&owner!=='shared'?organizations.filter(x=>x.parties.includes(owner)):[];
}
