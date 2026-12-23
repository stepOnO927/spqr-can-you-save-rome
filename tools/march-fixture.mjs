// Hold the opposing formation in place so that the four-month march
// consistently reaches combat. All movement and combat use the real engine.
export function marchFixture(s){
 s.armies=s.armies.filter(a=>['italy','xiii'].includes(a.id));
 s.armies.find(a=>a.id==='italy').region='roma';
 s.armies.find(a=>a.id==='xiii').trainingRemaining=10;
 s.factions.caesar.manpower=0;
 const report={owner:'senate',regionId:'cisalpine',year:s.year,month:s.month,source:'scouts',min:4000,max:6000};
 s.militaryRecon=[
  {...report,arrivalMonth:7,arrivalYear:s.year,min:21000,max:24000},
  {...report,arrivalMonth:3,arrivalYear:s.year}
 ];
 return s;
}
