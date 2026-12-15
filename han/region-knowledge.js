// An army sighting identifies control and forces, not a foreign treasury,
// census, depot capacity, tax roll or the state of a distant siege.
import {REGIONS} from './data.js';
import {monthIndex} from './util.js';

// The Han court knew these distant powers by report; this says nothing about
// their internal districts or later territorial changes. Hanshu 96A/B names
// Wusun, Kangju, Dayuan, Yuezhi and Anxi (Parthia).
// https://ctext.org/han-shu/xi-yu-zhuan-shang/ens
// https://ctext.org/wiki.pl?chapter=325663&if=en
const HAN_OPENING_CENTERS=new Set(['monan','mobei','wusun','wusun_lesser','kangju','dayuan','yuezhi','parthia','mediterranean_gate']);
const UNKNOWN_NAME=['Unsurveyed area','未调查地区'];
const GEOGRAPHIC_NAME=['Geographic area','已知地理区域'];
const CONTACTED_NAME=['Contacted community','已接触社群'];
const openingRegion=id=>REGIONS.find(region=>region.id===id);

export function regionPoliticalKnowledge(s,region,viewer=s.player){
 if(viewer==null)return {known:true,owner:region.owner,name:region.name,source:'unrestricted',age:0,leader:null};
 if(region.owner===viewer)return {known:true,owner:viewer,name:region.name,source:'own',age:0,leader:null};
 const now=monthIndex(s),report=s.intel?.[viewer]?.[region.id];
 const sighting=report&&Number.isInteger(report.month)&&report.month<=now&&(report.owner==null||s.factions?.[report.owner])?report:null;
 const envoy=s.discovery?.political?.[viewer]?.[region.id];
 const datedEnvoy=envoy&&Number.isInteger(envoy.month)&&envoy.month<=now&&Number.isInteger(envoy.level)&&envoy.level>=1&&envoy.level<=3&&(envoy.level===1?envoy.owner==null:!!s.factions?.[envoy.owner])?envoy:null;
 const market=(s.tradeMarkets?.shipments||[]).filter(shipment=>shipment.buyer===viewer&&shipment.seller!==viewer&&shipment.origin===region.id&&shipment.marketObservation&&s.factions?.[shipment.seller])
  .map(shipment=>({owner:shipment.seller,month:shipment.marketObservation.year*12+shipment.marketObservation.month}))
  .filter(entry=>Number.isInteger(entry.month)&&entry.month<=now).sort((a,b)=>b.month-a.month)[0];
 if(sighting&&(!market||sighting.month>=market.month)&&(!datedEnvoy||sighting.month>=datedEnvoy.month||datedEnvoy.level<2)){
  const leader=sighting.leader?.personId&&Array.isArray(sighting.leader.name)&&Array.isArray(sighting.leader.title)?sighting.leader:null;
  return {known:true,owner:sighting.owner??null,name:region.name,source:'sighting',age:now-sighting.month,observedAt:sighting.month,leader};
 }
 if(market&&(!datedEnvoy||market.month>=datedEnvoy.month||datedEnvoy.level<2))return {known:true,owner:market.owner,name:region.name,source:'merchant',age:now-market.month,observedAt:market.month,leader:null};
 if(datedEnvoy?.level>=2){const leader=datedEnvoy.leader?.personId&&s.persons?.[datedEnvoy.leader.personId]&&Array.isArray(datedEnvoy.leader.name)&&Array.isArray(datedEnvoy.leader.title)?datedEnvoy.leader:null;
  return {known:true,owner:datedEnvoy.owner,name:region.name,source:'envoy',age:now-datedEnvoy.month,observedAt:datedEnvoy.month,leader,level:datedEnvoy.level,
   kind:datedEnvoy.kind,terrain:datedEnvoy.terrain,populationBand:['small','medium','large'].includes(datedEnvoy.populationBand)?datedEnvoy.populationBand:null,defenseBand:['light','moderate','strong'].includes(datedEnvoy.defenseBand)?datedEnvoy.defenseBand:null};}
 const opening=openingRegion(region.id),center=opening?.id===opening?.owner;
 const signed=s.treaties?.some(treaty=>treaty.parties?.includes(viewer)&&treaty.parties.includes(opening?.owner));
 const subject=s.dependencies?.some(dependency=>dependency.active&&(dependency.overlord===viewer&&dependency.subject===opening?.owner||dependency.subject===viewer&&dependency.overlord===opening?.owner));
 if(opening&&(viewer==='han'&&HAN_OPENING_CENTERS.has(region.id)||center&&(signed||subject)))return {known:true,owner:opening.owner,name:opening.name,source:'opening',age:s.stats?.startMonth==null?null:now-s.stats.startMonth,observedAt:s.stats?.startMonth??null,leader:null};
 if(datedEnvoy)return {known:false,owner:null,name:CONTACTED_NAME,source:'envoy',age:now-datedEnvoy.month,observedAt:datedEnvoy.month,leader:null,contacted:true};
 const geography=s.discovery?.geography?.[viewer]?.[region.id];
 if(geography&&Number.isInteger(geography.month)&&geography.month<=now&&[1,2].includes(geography.level))return {known:false,owner:null,name:GEOGRAPHIC_NAME,source:'envoy',age:now-geography.month,observedAt:geography.month,leader:null};
 return {known:false,owner:null,name:UNKNOWN_NAME,source:'unknown',age:null,leader:null};
}

export function regionExplorationKnowledge(s,region,viewer=s.player){
 if(viewer==null||region.owner===viewer)return {level:'well_documented',geography:2,political:3};
 const political=regionPoliticalKnowledge(s,region,viewer),now=monthIndex(s);
 const geo=s.discovery?.geography?.[viewer]?.[region.id];
 const geography=geo&&Number.isInteger(geo.month)&&geo.month<=now&&[1,2].includes(geo.level)?geo.level:political.known?1:0;
 if(political.known){
  const level=political.level>=3?'well_documented':geography>=2?'surveyed':'identified';
  return {level,geography,political:political.level||2,report:political};
 }
 if(political.contacted)return {level:'contacted',geography:Math.max(1,geography),political:1,report:political};
 return {level:geography?'geographic':'unknown',geography,political:0,report:political};
}

export function regionFactsForViewer(s,region){
 const own=s.player===undefined||region.owner===s.player;
 return {
  own,
  population:own?region.pop:null,
  supply:own?region.supply:null,
  tax:own?region.tax:null,
  fort:own?region.fort:null,
  siege:own?!!region.siege:false,
  disaster:own?!!region.disaster:false
 };
}
