// Measure how far schematic catchments extend beyond the map's modern coast.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import polygonClipping from 'polygon-clipping';
import modernLand from '../mediterranean-land.js';

const root=resolve(import.meta.dirname,'..');
const polygons=(await import(pathToFileURL(resolve(root,process.env.SPQR_GRAND_POLYGON_AUDIT_INPUT||'grand-territory-polygons.js')))).default;
const parts=geometry=>geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates;
const box=geometry=>{let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const polygon of geometry)for(const ring of polygon)for(const [x,y] of ring){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)}return [minX,minY,maxX,maxY]};
const touches=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
const area=geometry=>geometry.reduce((total,polygon)=>total+polygon.reduce((sum,ring,index)=>{
 let twice=0;for(let i=0;i<ring.length-1;i++)twice+=ring[i][0]*ring[i+1][1]-ring[i+1][0]*ring[i][1];
 const meanLat=ring.reduce((value,p)=>value+p[1],0)/ring.length,km2=Math.abs(twice)*.5*111.2*111.2*Math.cos(meanLat*Math.PI/180);
 return sum+(index?-km2:km2);
},0),0);
const land=modernLand.features.map(feature=>({shape:parts(feature.geometry),bbox:box(parts(feature.geometry))}));
const report=[];
const allCells=process.env.SPQR_AUDIT_ALL_CELLS==='1';
const eastEdge=Math.max(...land.map(item=>item.bbox[2]));
const outsideCoverage=allCells?polygons.features.filter(feature=>box(parts(feature.geometry))[2]>eastEdge).map(feature=>feature.properties.id):[];
// Audit only the mapped footprint if an outline extends beyond source coverage.
const coverage=[[[[-20,18],[eastEdge,18],[eastEdge,58],[-20,58],[-20,18]]]];
const selected=polygons.features.filter(feature=>allCells||feature.properties.source?.includes('settlement catchment'));
for(const feature of selected){
 const shape=allCells?polygonClipping.intersection(parts(feature.geometry),coverage):parts(feature.geometry),bbox=box(shape),near=land.filter(item=>touches(item.bbox,bbox));
 const offshore=polygonClipping.difference(shape,...near.map(item=>item.shape));
 report.push({id:feature.properties.id,site:feature.properties.site,areaKm2:Math.round(area(shape)),offshoreKm2:Math.round(area(offshore)),offshorePercent:Math.round(area(offshore)/area(shape)*1000)/10});
}
const offshoreKm2=report.reduce((sum,item)=>sum+item.offshoreKm2,0);
console.log(JSON.stringify({catchments:report.length,offshoreKm2,outsideCoverage,report:allCells?report.filter(item=>item.offshoreKm2>0):report},null,2));
if(allCells)assert.deepEqual(outsideCoverage,[],'all grand-campaign cells must lie inside the bundled land source');
for(const id of ['t003','italiaN','t013','italiaS','t016','t019','t022','t024','t028','sicilia','epirus','t044','t049','hispaniaN','t055','t056','t060','t063','t066','t069','t091','t092','t102','t103','t114','t116'])assert.ok(report.some(item=>item.id===id),`documented catchment ${id} must be audited`);
assert.equal(offshoreKm2,0,'schematic catchments must follow the displayed modern coastline');
