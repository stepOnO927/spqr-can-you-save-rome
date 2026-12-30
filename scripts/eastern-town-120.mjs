// Unmodified Eurasia openings. Track actual controllers and dated receipts,
// not host transfers, offered terms, or the same cart on successive reloads.
import assert from 'node:assert/strict';
import {newGame,tick,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {validPlayableCampaign} from '../local-campaign-save.js?v=world-main-merge-1';
import {inspectState} from '../inspector-diagnostics.js';

const openings=[['senate','expert',1],['caesar','hard',48],['han','standard',137]];
const sites=s=>s.regions.flatMap(r=>r.localEntities||[]);
const towns=s=>sites(s).filter(t=>t.type==='provincial_town');
const snapshot=s=>sites(s).filter(t=>t.type==='provincial_town'||t.village)
  .map(t=>[t.id,t.controller,t.legalSovereign,t.controlRevision,t.resistance,t.administrativeStatus,
    t.food,t.treasury,t.grainCart,t.grainCompact,t.lastGrainRequest,t.lastCivilIssue,t.lastGrainPurchase,t.pending,t.siege,t.administrationProject,t.village]);
const date=s=>s.year*12+s.month;
const json=value=>JSON.parse(JSON.stringify(value));

function run([player,mode,seed]){
  let s=configureStartingDifficulty(newGame(player,{eurasia:true,seed}),mode,false,{localSeed:seed});
  const result={player,mode,seed,reloads:0,changes:[],carts:0,grain:0,from:{},shortageMonths:0};
  assert.equal(towns(s).length,6);
  const previous=new Map(towns(s).map(t=>[t.id,t.controller]));
  for(let month=1;month<=120;month++){
    const start=date(s);
    tick(s,{autoplayPlayer:true});
    assert.equal(date(s),start+1);
    assert.equal(towns(s).length,6);
    for(const t of towns(s)){
      assert.ok(t.food>=0&&t.treasury>=0);
      const prior=previous.get(t.id);
      assert.ok(prior);
      if(prior!==t.controller){
        result.changes.push({month,town:t.id,prior,controller:t.controller,reason:t.lastOutcome?.proposal});
        previous.set(t.id,t.controller);
      }
      const c=t.grainCart;
      if(c?.year!==s.year||c.month!==s.month)continue;
      const target=sites(s).find(v=>v.id===c.villageId);
      assert.equal(t.theater,target.theater);
      assert.equal(t.controller,c.actor);
      assert.equal(target.controller,c.actor);
      assert.ok(c.food>0&&c.food<=4&&t.food>=Math.max(4,Math.ceil(t.population/1000)));
      result.carts++;result.grain+=c.food;
      result.from[t.id]=(result.from[t.id]||0)+1;
    }
    for(const r of s.regions){
      if(!r.localEntities?.some(t=>t.type==='provincial_town'))continue;
      for(const v of r.localEntities.filter(t=>t.village)){
        assert.ok(v.village.storedFood>=0);
        if(v.village.localIssue==='shortage')result.shortageMonths++;
      }
    }
    if(month%12===0){
      const before=json(snapshot(s)),saved=json(s);
      assert.ok(validPlayableCampaign(saved),`invalid save ${seed}/${month}`);
      s=upgradeSave(saved);
      assert.deepEqual(json(snapshot(s)),before);
      assert.deepEqual(inspectState(s).filter(d=>['error','fatal'].includes(d.severity)),[]);
      result.reloads++;
    }
  }
  return result;
}
const count=Number(process.argv[2]||1);
assert.ok(Number.isInteger(count)&&count>=1);
const results=[];
for(let i=0;i<count;i++)for(const [player,mode,seed] of openings){
  const row=run([player,mode,seed+i*1000]);
  results.push(row);
  console.log(JSON.stringify(row));
}
console.log(JSON.stringify({campaigns:results.length,months:results.length*120,
  reloads:results.reduce((n,r)=>n+r.reloads,0),changes:results.reduce((n,r)=>n+r.changes.length,0),
  mandates:results.flatMap(r=>r.changes).filter(c=>c.reason==='grain_compact').length,
  returns:results.flatMap(r=>r.changes).filter(c=>c.reason==='grain_return').length,
  changingCampaigns:results.filter(r=>r.changes.length).length,
  carts:results.reduce((n,r)=>n+r.carts,0),grain:results.reduce((n,r)=>n+r.grain,0),
  shortageMonths:results.reduce((n,r)=>n+r.shortageMonths,0),
  suppliedCampaigns:results.filter(r=>r.carts).length}));
