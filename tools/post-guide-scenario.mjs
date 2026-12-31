import {newGame} from '../engine.js?v=world-main-merge-1';
import {configureStartingDifficulty} from '../difficulty.js?v=world-main-merge-1';
import {proposeAgreement} from '../agreements.js?v=world-main-merge-1';
import {observeControl} from '../control-intelligence.js?v=world-main-merge-1';
import {discoverFrontierLocalities} from '../local-discovery.js?v=world-main-merge-1';
// Alternate history: Caesar holds Sicily and has leased a supplied African post.
// The neighboring community is generated normally and remains unknown to him.
export function postGuideScenario(player='caesar',seed=19){
 const state=configureStartingDifficulty(newGame(player),'expert',false,{localSeed:seed});
 state.wars=[];
 const host=state.regions.find(r=>r.id==='africa'),target=state.regions.find(r=>r.id==='numidia');
 const site=host.localEntities.find(e=>e.id==='generated:africa');
 if(!site||!target.localEntities?.length)throw Error('Missing African frontier');
 Object.assign(state.regions.find(r=>r.id==='sicilia'),{owner:'caesar',legalSovereign:'caesar',administrativeStatus:'integrated'});
 const army=state.armies.find(a=>a.id==='xiii');
 Object.assign(army,{region:'africa',move:null,morale:95});
 state.factions.caesar.treasury=200;
 state.relations['caesar:senate']=70;
 const access=proposeAgreement(state,'caesar','senate','military_access',{access:{permittedParty:'caesar',permittedTerritories:['africa']}});
 site.access.caesar=state.year*12+state.month+20;
 site.foothold={owner:'caesar',level:1,stockFood:10,project:null};
 observeControl(state);discoverFrontierLocalities(state,'caesar');
 if(!access.ok)throw Error('Missing African passage');
 return state;
}
