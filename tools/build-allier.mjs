// IGN BD TOPO®, Licence Ouverte 2.0. See docs/gaul-crossings.md.
// Rebuild from IGN's WFS or supply a previously downloaded feature collection.
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const code='04C0000002000820586',url=new URL('https://data.geopf.fr/wfs/ows');
url.search=new URLSearchParams({service:'WFS',version:'2.0.0',request:'GetFeature',typeNames:'BDTOPO_V3:cours_d_eau',outputFormat:'application/json',srsName:'CRS:84',CQL_FILTER:"code_hydrographique='"+code+"'"});
const data=process.argv[2]?JSON.parse(await readFile(process.argv[2],'utf8')):await (await fetch(url)).json();
const feature=data.features.find(f=>f.properties.code_hydrographique===code);
assert.equal(feature?.properties.toponyme,"l'Allier");
const segments=feature.geometry.coordinates;
const head=p=>p[0],tail=p=>p.at(-1);
const main=segments.reduce((a,b)=>head(a)[1]<head(b)[1]?a:b).slice();
// Follow one connected trunk, selecting the longer reach at a split.
while(true){
 const next=segments.filter(line=>head(line).every((n,i)=>tail(main)[i]===n)).sort((a,b)=>b.length-a.length)[0];
 if(!next)break;
 main.push(...next.slice(1));
 assert.ok(main.length<=segments.flat().length);
}
assert.ok(main.length>13000&&Math.abs(tail(main)[1]-46.96)<.002);
// Join the schematic Natural Earth Loire rather than ending short of it.
main.push([3.08416,46.97281]);
function simplify(a,b,out){
 const [x,y]=main[a],dx=(main[b][0]-x)*.7,dy=main[b][1]-y;
 let best=.00065**2,split=-1;
 for(let i=a+1;i<b;i++){
  const u=(main[i][0]-x)*.7,v=main[i][1]-y;
  const t=Math.max(0,Math.min(1,(u*dx+v*dy)/(dx*dx+dy*dy||1)));
  const error=(u-t*dx)**2+(v-t*dy)**2;
  if(error>best){best=error;split=i}
 }
 if(split!==-1){simplify(a,split,out);simplify(split,b,out)}
 else out.push(main[b]);
}
const points=[main[0]];
simplify(0,main.length-1,points);
const river={type:'Feature',properties:{name:'Allier',rank:5,source:'IGN BD TOPO®',updated:feature.properties.date_modification.slice(0,10)},geometry:{type:'LineString',coordinates:points.map(p=>p.map(n=>+n.toFixed(5)))}};
await writeFile(new URL('../allier-river.js',import.meta.url),'// IGN BD TOPO® '+river.properties.updated+', Licence Ouverte 2.0. Simplified modern reference with schematic Loire join.\nexport default '+JSON.stringify(river)+';\n');
console.log(main.length,points.length);
