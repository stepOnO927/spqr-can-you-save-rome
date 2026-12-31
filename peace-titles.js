import {reportedControl} from './control-intelligence.js?v=world-main-merge-1';
import {localEntity} from './local-polities.js';

const core=id=>({caesar:'cisalpine',senate:'roma',egypt_claimant:'egypt',parthia_claimant:'parthia'}[id]||id);
export const protectedRegion=(owner,id)=>id==='roma'||id===core(owner);

const atWar = (state, actor, target) => state.wars.some(pair => pair.includes(actor) && pair.includes(target));

const territoryFor=(s,asset)=>asset.kind==='theater'?s.regions.find(r=>r.id===asset.id):localEntity(s,asset.id);

// A town and its host province have independent histories. Record only the
// control revision of the asset named by the letter.
export function titleBasis(s,actor,target,asset){
 const place=territoryFor(s,asset);
 return {kind:asset.kind,id:asset.id,controlRevision:place.controlRevision??0,
  fromGeneration:s.world.dynasticGenerations?.[actor]??0,toGeneration:s.world.dynasticGenerations?.[target]??0};
}

export function titleBasisIsCurrent(s,letter){
 const {actor,target,titleAsset:asset,titleBasis:sent}=letter;
 if(!titleAssetQuote(s,actor,target,asset).ok)return false;
 if(sent===undefined)return true; // legacy letter
 const current=titleBasis(s,actor,target,asset);
 return Number.isSafeInteger(sent?.controlRevision)&&sent.controlRevision>=0&&
  Object.keys(current).every(key=>sent[key]===current[key]);
}

// A peace offer may request recognition for one already-controlled place. It
// cannot use a treaty letter to take a place that the sender has not secured.
export function titleAssetQuote(state, actor, target, asset) {
  if (!asset || !['theater', 'local'].includes(asset.kind) || typeof asset.id !== 'string' || !state.factions[actor] || !state.factions[target] || !atWar(state, actor, target)) return {ok: false, reason: 'invalid'};
  const place = asset.kind === 'theater' ? state.regions.find(region => region.id === asset.id) : localEntity(state, asset.id);
  const controller = asset.kind === 'theater' ? place?.owner : place?.controller;
  if (!place || controller !== actor || place.legalSovereign !== target) return {ok: false, reason: 'title_or_control'};
  return {ok: true, asset: {kind: asset.kind, id: asset.id}, name: place.name};
}

export function eligibleTitleAssets(state, actor, target) {
  const choices = [];
  for (const region of state.regions) {
    if (region.owner === actor && region.legalSovereign === target && titleAssetQuote(state, actor, target, {kind: 'theater', id: region.id}).ok) choices.push({kind: 'theater', id: region.id, name: region.name});
    for (const entity of region.localEntities || []) if (entity.controller === actor && entity.legalSovereign === target && titleAssetQuote(state, actor, target, {kind: 'local', id: entity.id}).ok) choices.push({kind: 'local', id: entity.id, name: entity.name});
  }
  return choices;
}

// At the annual review seek recognition of one established occupation.
// This is a demand for title, never an offer to hand away the garrison.
export function recognitionDemand(s,actor,target){
 const month=s.year*12+s.month;
 if(!['hard','expert'].includes(s.difficulty)||!atWar(s,actor,target))return null;
 // A lost capital can remain on the war list. Require a reported seat,
 // without looking at the other court's current private holdings.
 if(!s.regions.some(r=>reportedControl(s,actor,r.id)?.owner===target))return null;
 // A refusal or unanswered demand leaves room for an ordinary truce.
 if((s.inquiries||[]).some(l=>l.subject==='peace'&&l.actor===actor&&l.target===target&&l.titleAsset&&
    month-l.sentYear*12-l.sentMonth<24))return null;
 const candidates=[];
 for(const r of s.regions){
  if(r.owner!==actor||r.legalSovereign!==target||r.militaryOccupier!==actor||
    protectedRegion(target,r.id)||r.administrativeStatus!=='administered'||r.loyalty<40||
    !Number.isInteger(r.controlSince?.year)||!Number.isInteger(r.controlSince.month)||
    month-(r.controlSince.year*12+r.controlSince.month)<6)continue;
  const guard=s.armies.filter(a=>a.owner===actor&&a.region===r.id&&!a.move&&!a.siege)
   .reduce((total,a)=>total+a.men,0);
  if(guard>=1000)candidates.push(r);
 }
 const best=candidates.sort((a,b)=>b.tax+b.food-a.tax-a.food||b.loyalty-a.loyalty||a.id.localeCompare(b.id))[0];
 return best?{kind:'theater',id:best.id}:null;
}

export function settleTitleByTreaty(state, actor, target, asset) {
  const quote = titleAssetQuote(state, actor, target, asset);
  if (!quote.ok) return quote;
  const place = asset.kind === 'theater' ? state.regions.find(region => region.id === asset.id) : localEntity(state, asset.id);
  place.legalSovereign = actor;
  place.militaryOccupier = null;
  place.administrativeStatus = 'integrated';
  place.titleTreaty = {from: target, to: actor, year: state.year, month: state.month};
  (state.world.territorialSettlements ||= []).push({asset: {...quote.asset}, from: target, to: actor, year: state.year, month: state.month});
  return {ok: true, asset: quote.asset};
}
