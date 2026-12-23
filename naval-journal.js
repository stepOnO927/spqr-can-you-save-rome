// Keep only observations available to the player. The general naval feed
// is short and can roll over many times before a campaign is finalized.
export const NAVAL_ARCHIVE_LIMIT=24;
const amount=value=>Number.isSafeInteger(value)&&value>=0?value:0;
function band(value){
 return Array.isArray(value)&&value.length===2&&value.every(n=>Number.isSafeInteger(n)&&n>=0)&&value[1]>=value[0]?[...value]:null;
}
function append(log,r){
 if(r?.kind!=='battle'||!Array.isArray(r.participants))return;
 const own=[...new Set(r.participants)].filter(id=>r.snapshots?.[id]?.owner===log.owner);
 if(!own.length)return;
 const sum=key=>own.reduce((n,id)=>n+amount(r.losses?.[id]?.[key]),0);
 const disruption=own.map(id=>r.transportDisruptions?.[id]).filter(d=>d?.owner===log.owner);
 const seen=r.observedLosses?.[log.owner];
 const entry={year:r.year,month:r.month,zone:r.zone,won:r.winner===log.owner,
  fleets:own.length,sailors:sum('sailors'),sunk:sum('sunk'),
  troops:disruption.length?disruption.reduce((n,d)=>n+amount(d.casualties),0):null,
  observedShips:band(seen?.ships),observedSailors:band(seen?.sailors)};
 log.total++;if(entry.won)log.wins++;
 log.sailors+=entry.sailors;log.sunk+=entry.sunk;log.troops+=entry.troops??0;
 log.recent.unshift(entry);
 if(log.recent.length>NAVAL_ARCHIVE_LIMIT)log.recent.length=NAVAL_ARCHIVE_LIMIT;
}

export function navalJournal(s){
 const n=s.naval;
 if(!n||!s.player)return null;
 const prior=n.playerJournal;
 if(prior?.owner===s.player&&Array.isArray(prior.recent))return prior;
 const reports=Array.isArray(n.reports)?n.reports:[];
 const log={owner:s.player,total:0,wins:0,sailors:0,sunk:0,troops:0,recent:[],
  partial:reports.length>=80||n.nextReport>reports.length+1};
 for(let i=reports.length-1;i>=0;i--)append(log,reports[i]);
 return log;
}
export function recordNavalEntry(s,r){
 const log=navalJournal(s);
 if(!log)return;
 s.naval.playerJournal=log;
 append(log,r);
}
