import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,upgradeSave,aiTurn} from '../engine.js';
function market(month=4,player='parthia'){
 const s=newGrandGame(player);s.month=month;
 s.relations['caesar:mauretania']=45;
 s.factions.caesar.treasury=-10;
 s.factions.caesar.stability=49;
 s.lastWarContribution={caesar:s.year*12+s.month};
 return upgradeSave(JSON.parse(JSON.stringify(s)))
}

test('one funded debt sale per quarter survives reload and leaves knowledge in transit',()=>{
 for(const month of [1,4,7,10]){
  let s=market(month);
  s.factions.mauretania.treasury=500;
  aiTurn(s,'caesar');
  assert.equal(s.factions.caesar.treasury,13);
  s=upgradeSave(JSON.parse(JSON.stringify(s)));
  // Another bill in the same month cannot authorize a second sale.
  s.factions.caesar.treasury=-10;
  aiTurn(s,'caesar');
  const buyer=s.development.mauretania;
  assert.equal(s.factions.mauretania.treasury,477);
  assert.equal(s.factions.caesar.treasury,-10);
  assert.deepEqual(s.factions.caesar.lastDebtSale,{year:s.year,month});
  assert.equal(buyer.knownMaterial.includes('port-facilities'),false);
  assert.deepEqual(buyer.trade,[{seller:'caesar',branch:'material',id:'port-facilities',remaining:2,method:'sale'}]);
 }
});

test('emergency trade respects player consent, normal market dates and buyer reserves',()=>{
 for(const reason of ['player','outside','peace','cash','stable','reserve','war','relations']){
  const s=market(reason==='outside'?3:4,reason==='player'?'mauretania':'parthia');
  const buyer=s.factions.mauretania,seller=s.factions.caesar;
  if(reason==='reserve')buyer.treasury=35;
  if(reason==='peace')s.wars=[];
  if(reason==='cash')seller.treasury=50;
  if(reason==='stable')seller.stability=50;
  if(reason==='war')s.wars.push(['caesar','mauretania']);
  if(reason==='relations')s.relations['caesar:mauretania']=0;
  const cash=buyer.treasury;
  aiTurn(s,'caesar');
  assert.equal(buyer.treasury,cash,reason);
  assert.equal(seller.lastDebtSale,undefined,reason);
  assert.equal(s.development.mauretania.trade.length,0,reason);
 }
 const s=market(9);
 s.factions.caesar.stability=55;
 aiTurn(s,'caesar');
 assert.equal(s.development.mauretania.trade.length,1);
 assert.equal(s.factions.caesar.lastDebtSale,undefined);
});

test('a buyer must cover arrears and the next projected settlement',()=>{
 for(const [balance,item] of [[-13,'port-facilities'],[-14,'shipyard-craft'],[-15,'shipyard-craft'],[-16,undefined]]){
  const s=market();
  s.factions.caesar.treasury=balance;
  aiTurn(s,'caesar');
  assert.equal(s.development.mauretania.trade[0]?.id,item);
  if(!item){
   assert.equal(s.factions.caesar.lastDebtSale,undefined);
   assert.equal(s.factions.mauretania.treasury,60);
   assert.equal(s.factions.caesar.treasury,balance);
  }
 }
});
