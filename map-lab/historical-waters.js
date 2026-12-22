// Terrain keys must also work while MapLibre is still loading a source.
// Clip the bundled shapes to the view without depending on rendered tiles.
function crosses(line,[w,s,e,n]){
 for(let i=1;i<line.length;i++){
  const [x,y]=line[i-1],[u,v]=line[i];
  if(Math.max(x,u)<w||Math.min(x,u)>e||Math.max(y,v)<s||Math.min(y,v)>n)continue;
  if(x===u||y===v)return true;
  const a=(w-x)/(u-x),b=(e-x)/(u-x),c=(s-y)/(v-y),d=(n-y)/(v-y);
  if(Math.max(0,Math.min(a,b),Math.min(c,d))<=Math.min(1,Math.max(a,b),Math.max(c,d)))return true;
 }
 return false;
}
function contains(ring,[x,y]){
 let inside=false;
 for(let i=1;i<ring.length;i++){
  const [a,b]=ring[i-1],[c,d]=ring[i];
  if((b>y)!==(d>y)&&x<a+(y-b)*(c-a)/(d-b))inside=!inside;
 }
 return inside;
}
function polygonInView(rings,box){
 return rings.some(r=>crosses(r,box))||
  contains(rings[0],box)&&!rings.slice(1).some(r=>contains(r,box));
}
export function inAtlasView(source,box,kind){
 return source.data.features.some(({geometry,properties})=>{
  if(kind&&properties.kind!==kind)return false;
  const {coordinates:c,type}=geometry;
  if(type==='LineString')return crosses(c,box);
  if(type==='Polygon')return polygonInView(c,box);
  return type==='MultiPolygon'&&c.some(p=>polygonInView(p,box));
 });
}

const ports={
 cisalpine:['5.1.7','Ravenna and the tidal marshes','拉文纳与潮汐湿地',
  'Strabo describes bridges and ferries crossing the canals of Ravenna. River water and the Adriatic tide flowed through the town. The terrain map shows later beach and river ridges reconstructed for about 100 CE.',
  '斯特拉博记载，拉文纳城内运河纵横，人们靠桥梁和渡船往来，河水与亚得里亚海潮水流经城中。地形图上的古海滩脊和河岸脊依据约公元100年的地貌复原。'],
 t003:['5.1.8','The river port of Aquileia','阿奎莱亚的河港',
  'Strabo describes cargo vessels sailing more than sixty stadia upriver to Aquileia on the Natisone. The city marker represents the inland port. The route to the Adriatic is schematic.',
  '斯特拉博记载，货船沿纳蒂索内河逆流航行六十多斯塔狄亚，抵达阿奎莱亚。城标位于内陆河港，通往亚得里亚海的航路仅为示意。']
};
export function adriaticNote(id,lang){
 if(!Object.hasOwn(ports,id))return '';
 const [section,en,zh,body,translation]=ports[id],cn=lang==='zh';
 const link='https://beta.perseus.tufts.edu/urn%3Acts%3AgreekLit%3Atlg0099.tlg001.perseus-eng4/section%3A'+section+'/';
 return `<details class="battle-note" data-adriatic-port="${id}"><summary>${cn?zh:en}</summary><p>${cn?translation:body}</p><p>${cn?'这段后世记述无法确定公元前49年的精确海岸线。':'This later account cannot locate the exact shoreline in 49 BCE.'} <a href="${link}" target="_blank" rel="noopener noreferrer">${cn?'斯特拉博《地理志》':'Strabo, Geography'} ${section} ↗</a></p></details>`;
}
