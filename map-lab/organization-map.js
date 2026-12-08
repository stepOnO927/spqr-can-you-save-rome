import {reportedDiplomacy} from '../diplomatic-knowledge.js?v=world-main-merge-1';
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
 return [...records.values()].sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true}));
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
