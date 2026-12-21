import {FACTIONS} from '../data.js?v=20261213';
import {campaignDate} from '../campaign-calendar.js';
import {achievementDefinition} from '../achievement-system.js?v=20261215a';

// Only a finalized Legacy record can supply an accession. Never inspect an active save.
export function artifactProvenance(profile,id,lang){
 if(!profile.collectibles.includes(id))return [];
 const zh=lang==='zh',rows=[],seen=new Set();
 for(const entry of profile.achievements){
  if(!entry?.runId||seen.has(entry.runId))continue;
  const portrait=id==='caesar-bust'?'caesar':id==='pompey-coin'?'senate':null;
  if(portrait?entry.id!=='victory':achievementDefinition(entry.id)?.collectible!==id)continue;
  const run=profile.archive.find(r=>r?.id===entry.runId);
  const triumph=profile.triumphs?.find(r=>r?.id===entry.runId);
  const faction=run?.faction??triumph?.faction;
  if(portrait&&(faction!==portrait||(run?run.result!=='victory':!triumph)))continue;
  const date=campaignDate(entry.year,entry.month,zh);
  if(date==='—')continue;
  const parts=[FACTIONS[faction]?.short?.[zh?1:0],date];
  const {territories,months}=entry.evidence||{};
  if(Number.isSafeInteger(territories)&&territories>=0)parts.push(zh?territories+' 处领土':territories+' territories');
  if(Number.isSafeInteger(months)&&months>=0)parts.push(zh?months+' 个月':months+' months');
  rows.push(parts.filter(Boolean).join(' · '));
  seen.add(entry.runId);
 }
 return rows;
}
