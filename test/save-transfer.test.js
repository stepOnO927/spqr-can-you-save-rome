import test from 'node:test';
import assert from 'node:assert/strict';
import {exportSaves,importSaves} from '../save-transfer.js';
import {newHanGame,loadHanSave} from '../han/engine.js';

const storage=(initial={})=>{
  const data=new Map(Object.entries(initial));
  return {getItem:key=>data.has(key)?data.get(key):null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key),entries:()=>Object.fromEntries(data)};
};
const roman=JSON.stringify({player:'caesar',regions:[{id:'italy'}],armies:[],factions:{caesar:{}}});
const han=JSON.stringify({dlc:'mandate-of-heaven',regions:[],armies:[],factions:{},persons:{},genealogy:{},throne:{},court:{}});

test('transfers main-campaign saves for Han and regional factions without rewriting their identity',()=>{
  const eastern=JSON.stringify({player:'han',regions:[{id:'roma'}],armies:[],factions:{han:{treasury:47}}});
  const egyptian=JSON.stringify({player:'egypt',regions:[{id:'egypt'}],armies:[],factions:{egypt:{treasury:31}}});
  const destination=storage();
  const result=importSaves(exportSaves(storage({'spqr-save-1':eastern,'spqr-save-2':egyptian})),destination);
  assert.deepEqual(result.imported,['spqr-save-1','spqr-save-2']);
  assert.equal(destination.getItem('spqr-save-1'),eastern);
  assert.equal(destination.getItem('spqr-save-2'),egyptian);
});

test('exports only known SPQR saves without changing storage',()=>{
  const source=storage({'spqr-save-1':roman,'spqr-han-save-browser':han,'unrelated-secret':'keep'});
  const bundle=exportSaves(source);
  assert.deepEqual(bundle.saves,{'spqr-save-1':roman,'spqr-han-save-browser':han});
  assert.equal(source.getItem('unrelated-secret'),'keep');
});

test('a Han save with named village elders transfers intact between browser origins',()=>{
  const campaign=newHanGame('han',{seed:500}),village=campaign.princelyKingdoms.chu.dependentSatellites[0];
  village.irrigation=true;village.poorHarvestMonths=0;
  const source=storage({'spqr-han-save-browser':JSON.stringify(campaign)}),target=storage();
  const bundle=exportSaves(source);
  assert.deepEqual(importSaves(bundle,target).imported,['spqr-han-save-browser']);
  const restored=loadHanSave(target.getItem('spqr-han-save-browser'));
  assert.equal(restored.princelyKingdoms.chu.dependentSatellites[0].elderId,village.elderId);
  assert.equal(restored.princelyKingdoms.chu.dependentSatellites[0].irrigation,true);
  assert.deepEqual(restored.persons[village.elderId].name,campaign.persons[village.elderId].name);
  assert.deepEqual(importSaves(bundle,target).unchanged,['spqr-han-save-browser']);
});

test('imports Roman saves into empty slots and preserves occupied slots',()=>{
  const destination=storage({'spqr-save-1':'existing','spqr-legacy-archive':'[{"id":"old"}]'});
  const bundle={format:'spqr-save-transfer',version:1,saves:{'spqr-save-1':roman,'spqr-han-save-browser':han,'spqr-legacy-archive':'[{"id":"old"},{"id":"new"}]'}};
  const result=importSaves(bundle,destination);
  assert.equal(destination.getItem('spqr-save-1'),'existing');
  assert.equal(destination.getItem('spqr-save-2'),roman);
  assert.equal(destination.getItem('spqr-han-save-browser'),han);
  assert.deepEqual(JSON.parse(destination.getItem('spqr-legacy-archive')).map(x=>x.id),['old','new']);
  assert.equal(result.skipped.length,0);
});

test('rejects invalid files and never overwrites full slots',()=>{
  const destination=storage({'spqr-save-1':'one','spqr-save-2':'two','spqr-save-3':'three'});
  assert.throws(()=>importSaves({format:'other',version:1,saves:{}},destination));
  const result=importSaves({format:'spqr-save-transfer',version:1,saves:{'spqr-save-1':roman,'spqr-han-save-browser':'{}'}},destination);
  assert.equal(result.skipped.length,2);
  assert.deepEqual(destination.entries(),{'spqr-save-1':'one','spqr-save-2':'two','spqr-save-3':'three'});
});

test('ordinary Roman saves validate a travelling nonplayer city defense envoy',()=>{
  const state={player:'caesar',year:-49,month:4,regions:[{id:'narbo',localEntities:[{id:'city-a',type:'city_state',npcPeerDefenseOffer:{host:'city-b',remaining:2,lastAdvancedAt:-584}},{id:'city-b',type:'city_state'}]}],armies:[],factions:{caesar:{}}};
  const destination=storage();
  const bundle={format:'spqr-save-transfer',version:1,saves:{'spqr-save-1':JSON.stringify(state)}};
  assert.deepEqual(importSaves(bundle,destination).imported,['spqr-save-1']);
  const hostile=structuredClone(state);hostile.regions[0].localEntities[0].npcPeerDefenseOffer.host='__proto__';
  const rejected=importSaves({format:'spqr-save-transfer',version:1,saves:{'spqr-save-2':JSON.stringify(hostile)}},destination);
  assert.deepEqual(rejected.skipped,['spqr-save-2: invalid save']);
  assert.equal(destination.getItem('spqr-save-2'),null);
  const trading=structuredClone(state);delete trading.regions[0].localEntities[0].npcPeerDefenseOffer;
  trading.regions[0].localEntities[0].npcPeerTradeOffer={host:'city-b',remaining:2,lastAdvancedAt:-584};
  assert.deepEqual(importSaves({format:'spqr-save-transfer',version:1,saves:{'spqr-save-2':JSON.stringify(trading)}},destination).imported,['spqr-save-2']);
  trading.regions[0].localEntities[0].npcPeerTradeOffer.host='__proto__';
  assert.deepEqual(importSaves({format:'spqr-save-transfer',version:1,saves:{'spqr-save-3':JSON.stringify(trading)}},destination).skipped,['spqr-save-3: invalid save']);
});

test('import skips malformed league cargo and malformed nested Roman saves without writing a slot',()=>{
  const destination=storage(),state={player:'caesar',year:-49,month:4,regions:[{id:'gaul'},{id:'narbo'}],armies:[],factions:{caesar:{},egypt:{}},world:{commercialLeagues:[{transfers:[{year:-49,month:4,from:'caesar',to:'egypt',food:3,price:2,transport:1,status:'transit',route:['gaul','missing'],remaining:2,blockedMonths:0,lastAdvancedAt:-584}]}]}};
  const malformed={...state,scenario:'local_city',regions:[null],world:{commercialLeagues:[]},localCampaign:{id:'caesar'}};
  const bundle={format:'spqr-save-transfer',version:1,saves:{'spqr-save-1':JSON.stringify(state),'spqr-save-2':JSON.stringify(malformed)}};
  assert.deepEqual(importSaves(bundle,destination).skipped,['spqr-save-1: invalid save','spqr-save-2: invalid save']);
  assert.equal(destination.getItem('spqr-save-1'),null);
  assert.equal(destination.getItem('spqr-save-2'),null);
});
