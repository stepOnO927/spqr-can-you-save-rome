import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame} from '../engine.js';
import {CURRENT_CAMPAIGN_KEY,readCurrentCampaign,writeCurrentCampaign} from '../current-campaign.js';

function memoryStorage(){
 const values=new Map();
 return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
}

test('the current campaign survives reload without overwriting a manual slot',()=>{
 const storage=memoryStorage(),senate=newGrandGame('senate');
 storage.setItem('spqr-save-1','older manual save');
 senate.month=8;senate.factions.senate.food=17;
 senate.achievementState.completed={privateMilestone:{year:-49,month:8}};
 assert.equal(writeCurrentCampaign(storage,senate),true);
 const resumed=readCurrentCampaign(storage);
 assert.equal(resumed.player,'senate');
 assert.equal(resumed.month,8);
 assert.equal(resumed.factions.senate.food,17);
 assert.deepEqual(resumed.achievementState.completed.privateMilestone,{year:-49,month:8});
 assert.equal(storage.getItem('spqr-save-1'),'older manual save');
 const egypt=newGrandGame('egypt');
 assert.equal(writeCurrentCampaign(storage,egypt),true);
 assert.equal(readCurrentCampaign(storage).player,'egypt','a deliberate new campaign replaces only the recovery copy');
});

test('an invalid or unavailable recovery copy never blocks startup',()=>{
 const storage=memoryStorage();
 assert.equal(readCurrentCampaign(storage),null);
 storage.setItem(CURRENT_CAMPAIGN_KEY,'{bad json');
 assert.equal(readCurrentCampaign(storage),null);
 storage.setItem(CURRENT_CAMPAIGN_KEY,JSON.stringify({player:'rebels'}));
 assert.equal(readCurrentCampaign(storage),null);
 assert.equal(writeCurrentCampaign({setItem(){throw Error('quota')}},newGrandGame('caesar')),false);
 assert.equal(readCurrentCampaign({getItem(){throw Error('denied')}}),null);
});
