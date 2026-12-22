// The current campaign is a browser-local recovery copy. Manual save slots
// remain independent and are never changed by this module.
import {importCampaign} from './save-files.js?v=20261224p';

export const CURRENT_CAMPAIGN_KEY='spqr-current-campaign-v1';

export function readCurrentCampaign(storage){
 try{
  const raw=storage.getItem(CURRENT_CAMPAIGN_KEY);
  return raw?importCampaign(raw):null;
 }catch{return null}
}

export function writeCurrentCampaign(storage,state){
 try{storage.setItem(CURRENT_CAMPAIGN_KEY,JSON.stringify(state));return true}
 catch{return false}
}
