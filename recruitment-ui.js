export function musterForecast(quote,zh){
 if(!quote.training)return '';
 const {base,local,national,civicExercise,galatianMuster}=quote.training;
 const bonuses=[
  [local,zh?'当地训练':'local training'],
  [national,zh?'全国军事政策':'military policy'],
  [civicExercise,zh?'公民体能训练':'civic exercise'],
  [galatianMuster,zh?'加拉太征募':'Galatian muster']
 ].filter(([value])=>value).map(([value,name])=>name+' +'+value);
 const detail=bonuses.length?' ('+[zh?'基础 '+base:'base '+base,...bonuses].join(' · ')+')':'';
 return (zh?'新军初始士气 ':'Starting morale ')+quote.morale+detail+(zh?'。':'.');
}
