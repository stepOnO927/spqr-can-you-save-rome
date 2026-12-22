// The campaign advances directly from 1 BCE to 1 CE; there is no year zero.
export function campaignMonthIndex(year,month){
 const y=Number(year),m=Number(month);
 if(!Number.isInteger(y)||y===0||!Number.isInteger(m)||m<1||m>12)return null;
 return (y<0?y+1:y)*12+m;
}

export function campaignMonthsBetween(fromYear,fromMonth,toYear,toMonth){
 const from=campaignMonthIndex(fromYear,fromMonth),to=campaignMonthIndex(toYear,toMonth);
 return from==null||to==null?null:to-from;
}

export function campaignDate(year,month,zh=false){
 const y=Number(year),m=Number(month);
 if(campaignMonthIndex(y,m)==null)return '—';
 return zh?`${y<0?'公元前':'公元'}${Math.abs(y)}年${m}月`:`${m}/${Math.abs(y)} ${y<0?'BCE':'CE'}`;
}

export function campaignYear(year,zh=false){
 const y=Number(year);
 if(!Number.isInteger(y)||y===0)return '—';
 return zh?`${y<0?'公元前':'公元'}${Math.abs(y)}年`:`${Math.abs(y)} ${y<0?'BCE':'CE'}`;
}

// Reports in early saves only carry a single date. Observation determines
// freshness, while delivery determines when a report can be used.
export function observationIndex(report){
 return campaignMonthIndex(report.observationYear??report.year,report.observationMonth??report.month);
}
export function arrivalIndex(report){
 return campaignMonthIndex(report.arrivalYear??report.year,report.arrivalMonth??report.month);
}
export function intelligenceAge(state,report){
 const now=campaignMonthIndex(state.year,state.month),seen=observationIndex(report),arrived=arrivalIndex(report);
 if(now==null||seen==null||arrived==null||arrived<seen||arrived>now)return null;
 return now-seen;
}
