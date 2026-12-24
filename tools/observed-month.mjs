import {tick} from '../engine.js';
import {campaignMonthIndex} from '../campaign-calendar.js';

// Terminal months count once. Any other failure to advance is a test failure.
export function advanceObservedMonth(state){
 if(state.achievementState?.finalized)return false;
 const before=campaignMonthIndex(state.year,state.month);
 tick(state);
 if(before==null||campaignMonthIndex(state.year,state.month)!==before+1)
  throw Error('Observer calendar failed to advance one month');
 return true;
}

export function observationEnd(state,requestedMonths,actualMonths){
 const terminal=!!state.achievementState?.finalized;
 if(actualMonths>requestedMonths)throw Error('Observer exceeded horizon');
 return {requestedMonths,observedMonths:actualMonths,fullHorizon:actualMonths===requestedMonths,
  lastYear:state.year,lastMonth:state.month,terminal,
  observerResult:terminal?state.achievementState.result:null};
}
