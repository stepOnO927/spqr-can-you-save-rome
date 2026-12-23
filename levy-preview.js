import {nationalBudget} from './national-budget.js?v=20261224i';

export function levyPreview(state,id,quote,zh){
 const before=nationalBudget(state,state.player);
 const armies=state.armies.map(a=>a.id===id?{...a,men:quote.remaining}:a);
 const after=nationalBudget({...state,armies},state.player);
 const n=value=>value.toLocaleString('en-US');
 const change=key=>n(before[key])+' → '+n(after[key]);
 return zh?'退役 '+n(quote.released)+' 人，部队剩余 '+n(quote.remaining)+' 人，征兵人力增加 '+n(quote.returned)+'。预计每月国库净收支 '+change('projectedNet')+'，粮食净收支 '+change('foodNet')+'。重新征召仍需时间、粮食和资金。'
  :'Retire '+n(quote.released)+' men. '+n(quote.remaining)+' remain in the field and '+n(quote.returned)+' return to manpower. Projected monthly balances — treasury '+change('projectedNet')+', food '+change('foodNet')+'. Future remobilization costs time, food and treasury.';
}
