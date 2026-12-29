// Alternate history with a Roman base, favorable relations and a known
// frontier. No outpost, lease, permit or advance is supplied by the fixture.
import {newGame} from '../engine.js?v=world-main-merge-1';
import {generateOpeningLocalPolities} from '../local-polities.js';
import {observeControl} from '../control-intelligence.js?v=world-main-merge-1';
import {discoverFrontierLocalities} from '../local-discovery.js?v=world-main-merge-1';

export function forwardPostScenario(){
 const state=newGame('senate');
 state.wars=[['caesar','parthia']];state.difficulty='expert';
 generateOpeningLocalPolities(state,'expert',8);
 for(const [id,owner] of [['anatolia','caesar'],['syria','senate']]){
  Object.assign(state.regions.find(r=>r.id===id),{owner,legalSovereign:owner,administrativeStatus:'integrated'});
 }
 Object.assign(state.armies.find(a=>a.id==='xiii'),{region:'anatolia',move:null,provisions:14,morale:85});
 for(const id of ['senate','armenia','parthia','galatia'])state.relations[[id,'caesar'].sort().join(':')]=70;
 state.factions.caesar.treasury=550;
 observeControl(state);
 discoverFrontierLocalities(state,'caesar');
 return state;
}
