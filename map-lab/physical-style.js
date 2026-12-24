import {regionalElevationPalette,elevationSwatch} from './relief-key.js';
import {omitCanalBanks} from './isthmus.js';
import isthmusCuts from './isthmus-cuts.js';
import land from '../mediterranean-land.js?v=20261215a';
import ocean from '../mediterranean-ocean.js?v=20261215a';
import seaGraticule from '../sea-graticule.js?v=20261213';
import seaGraticuleFine from '../sea-graticule-fine.js?v=20261213';
import caspianGrid from '../caspian-graticule.js';
import caspian from '../caspian-sea.js?v=20261213';
import {realCoastline} from '../coastline.js?v=20261213';
import rivers from '../mediterranean-rivers.js';
import {campaignWaterways} from '../historical-hydrography.js';
import poRiverDetail from '../po-river-detail.js';
import centralItalyRivers from '../central-italy-rivers.js?v=20261213';
import ariminumRivers from '../ariminum-rivers.js?v=20261213';
import lakes from '../mediterranean-lakes.js';
import lazioLakes from './lazio-lakes.js?v=20261213';
import fucinoLake from './fucino-lake.js?v=20261213';
import gardaLakeDetail from '../garda-lake-detail.js';
import poHistoricCoast from '../po-historic-coast.js';
import ravennaLandforms from './ravenna-paleolandforms.js?v=20261213';
import poRomanDrainage from './po-plain-roman.js?v=20261213';
import historical from '../historical-territories.js';
import egyptContours from './egypt-contours.js?v=20261213';
import italyContours from './italy-contours.js?v=20261213';

// Natural Earth's seven-vertex, unnamed western delta line reads as a
// surveyed straight canal at local scale. The separately named Rosetta and
// Damietta branches remain; no ancient channel course is asserted here.
const coarseWesternDeltaLine=feature=>feature.properties.name===null&&feature.properties.rank===7&&feature.geometry.type==='LineString'&&feature.geometry.coordinates.length===7&&feature.geometry.coordinates[0][0]===30.75488&&feature.geometry.coordinates.at(-1)[0]===29.95825;
const displayedRivers=campaignWaterways({...rivers,features:rivers.features.filter(feature=>!coarseWesternDeltaLine(feature))});
const coastline=omitCanalBanks(realCoastline(land));
// Width of a closed island at MapLibre zoom zero, in projected pixels.
// A clipped stretch of mainland has no independent island silhouette.
function shoreSpan(points){
 const first=points[0],last=points.at(-1);
 if(first[0]!==last[0]||first[1]!==last[1])return 512;
 let west=Infinity,east=-Infinity,south=Infinity,north=-Infinity;
 for(const [lon,lat] of points){
  west=Math.min(west,lon);east=Math.max(east,lon);
  south=Math.min(south,lat);north=Math.max(north,lat);
 }
 const y=lat=>Math.asinh(Math.tan(lat*Math.PI/180))*512/(2*Math.PI);
 return Math.max((east-west)*512/360,y(north)-y(south));
}
for(const feature of coastline.features){
 feature.properties={...feature.properties,shoreSpan:shoreSpan(feature.geometry.coordinates)};
}
// Keep every land and water polygon. Fade the decorative lines before
// a subpixel islet turns into a bright dot larger than the island itself.
function shoreOpacity(stops,start,end){
 return ['interpolate',['linear'],['zoom'],...stops.flatMap(([zoom,opacity])=>[
  zoom,['interpolate',['linear'],['get','shoreSpan'],start/2**zoom,0,end/2**zoom,opacity]
 ])];
}


// An approximate alluvial plain between the two mapped Nile branches. The
// matched sea mask clips its northern edge to the GSHHG shoreline.
const rosetta=rivers.features.find(feature=>feature.properties.name==='Rosetta Branch').geometry.coordinates;
const damietta=rivers.features.find(feature=>feature.properties.name==='Damietta Branch').geometry.coordinates;
const nileDelta={type:'Feature',properties:{name:'Nile Delta (approximate)'},geometry:{type:'Polygon',coordinates:[[...rosetta,...damietta.slice().reverse(),rosetta[0]]]}};

// At close range a continuous ochre elevation key keeps ridges legible
// without the artificial bands that appeared in the old stepped palette.
// The regional key remains distinct: its stronger high-altitude contrast
// reads better at the lower-resolution Alpine overview camera.
const closeElevationPalette=['interpolate',['linear'],['elevation'],-100,'#efe1c4',0,'#efe1c4',200,'#e8d9b8',500,'#c2bd91',900,'#a3a478',1400,'#968260',2000,'#8e7057',2500,'#ac947b',3000,'#d3c3a7',3500,'#f8f2de'];
const localElevationPalette=closeElevationPalette;
// Around the Nile Delta the local DEM changes mostly within 0–50 m. Use
// narrower earth-tone intervals there so real low relief remains legible.
const egyptElevationPalette=['interpolate',['linear'],['elevation'],-100,'#e8ddb9',0,'#e3d9b6',10,'#dfd0aa',25,'#d7c399',50,'#cbb288',100,'#bea178',300,'#aa8d6c',700,'#887866',1200,'#69796f',1800,'#8b9384',2600,'#b9b8a5',3500,'#e4dfcc'];
export const terrainSwatches={regional:elevationSwatch(regionalElevationPalette),local:elevationSwatch(closeElevationPalette),egypt:elevationSwatch(egyptElevationPalette)};
const terrainAttribution='Elevation: Mapzen Terrain Tiles; EU-funded Copernicus EU-DEM; NOAA NCEI ETOPO1; USGS SRTM and GMTED2010';
const euHydroAttribution="Modern Po, Tiber, Arno and Garda: European Union's Copernicus Land Monitoring Service information, EU-Hydro v1.3, DOI 10.2909/393359a7-7ebd-4a52-80ac-1a18d5f3db9c; adapted crops";

// Each regional camera must be wholly inside the bundled native zoom-8 DEM.
// Partial coverage would draw a straight, misleading source boundary.
export const earlyTerrainRegions=[
 {id:'italy',bounds:[5,35,22,48],strength:.65,palette:closeElevationPalette},
 {id:'iberia',bounds:[-11,35,5,45],strength:.7,palette:localElevationPalette},
 {id:'aegean',bounds:[21.9,34,31,43],strength:.7,palette:localElevationPalette},
 {id:'gaul',bounds:[-1,45,6,51],strength:.7,palette:localElevationPalette},
 {id:'egypt',bounds:[24,28,36,34],strength:.7,palette:egyptElevationPalette},
 // The existing zoom-8 terrain includes this contiguous eastern rectangle.
 // Require the whole camera inside it to avoid a rectangular source edge.
 {id:'east-central',bounds:[33.75,31.952162,45,42.032974],strength:.7,palette:regionalElevationPalette}
];

// GSHHG land and ocean derive from the same L1 shoreline. The ocean mask is deliberately
// above the elevation layer so relief never turns the sea into apparent land.
export const physicalStyle={
 version:8,
 sources:{
  land:{type:'geojson',data:land,attribution:'Shorelines: GSHHG 2.3.7, Wessel and Smith, LGPL'},
  ocean:{type:'geojson',data:ocean},
  'sea-graticule':{type:'geojson',data:seaGraticule,attribution:'Modern five-degree coordinate grid clipped to the GSHHG 2.3.7 sea mask'},
  'sea-graticule-fine':{type:'geojson',data:seaGraticuleFine,attribution:'Modern one-degree coordinate grid clipped to the GSHHG 2.3.7 sea mask'},
  'sea-depth-close':{type:'raster',tiles:['./sea-depth/{z}/{x}/{y}.webp'],tileSize:256,minzoom:7,maxzoom:7,bounds:[-20,18,70,58],attribution:'Modern seabed reference: Mapzen Terrain Tiles / NOAA ETOPO1; GSHHG 2.3.7 sea mask'},
  'caspian-wash':{type:'image',url:'./caspian-wash.webp',coordinates:[[46,48],[55,48],[55,36],[46,36]]},
  'caspian-grid':{type:'geojson',data:caspianGrid},
  caspian:{type:'geojson',data:caspian,attribution:'Caspian Sea: Natural Earth 1:10m marine geography polygons v5.1.2, public domain'},
  'isthmus-cuts':{type:'geojson',data:isthmusCuts,tolerance:0,maxzoom:12},
  coastline:{type:'geojson',data:coastline},
  elevation:{type:'raster-dem',tiles:['./terrain/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,minzoom:4,maxzoom:5,bounds:[-20,18,70,58],attribution:terrainAttribution},
  'elevation-detail':{type:'raster-dem',tiles:['./terrain/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,minzoom:6,maxzoom:6,bounds:[-20,18,70,58],attribution:terrainAttribution},
  'elevation-fine':{type:'raster-dem',tiles:['./terrain/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,minzoom:7,maxzoom:7,bounds:[-20,18,70,58],attribution:terrainAttribution},
  'elevation-aegean-ultra':{type:'raster-dem',tiles:['./terrain/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,minzoom:8,maxzoom:8,bounds:[21.9,34,31,43],attribution:terrainAttribution},
  'elevation-aegean-higher':{type:'raster-dem',tiles:['./terrain/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,minzoom:9,maxzoom:9,bounds:[21.9,34,31,43],attribution:terrainAttribution},
  'elevation-iberia-ultra':{type:'raster-dem',tiles:['./terrain/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,minzoom:8,maxzoom:8,bounds:[-11,35,5,45],attribution:terrainAttribution},
  'elevation-iberia-higher':{type:'raster-dem',tiles:['./terrain/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,minzoom:9,maxzoom:9,bounds:[-11,35,5,45],attribution:terrainAttribution},
  'elevation-gaul-ultra':{type:'raster-dem',tiles:['./terrain/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,minzoom:8,maxzoom:8,bounds:[-1,45,6,51],attribution:terrainAttribution},
  'elevation-gaul-higher':{type:'raster-dem',tiles:['./terrain/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,minzoom:9,maxzoom:9,bounds:[-1,45,6,51],attribution:terrainAttribution},
  'elevation-ultra':{type:'raster-dem',tiles:['./terrain/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,minzoom:8,maxzoom:8,bounds:[5,35,22,48],attribution:terrainAttribution},
  'elevation-higher':{type:'raster-dem',tiles:['./terrain/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,minzoom:9,maxzoom:9,bounds:[5,35,22,48],attribution:terrainAttribution},
  'elevation-egypt-ultra':{type:'raster-dem',tiles:['./terrain/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,minzoom:8,maxzoom:8,bounds:[24,28,36,34],attribution:terrainAttribution},
  'elevation-egypt-higher':{type:'raster-dem',tiles:['./terrain/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,minzoom:9,maxzoom:9,bounds:[24,28,36,34],attribution:terrainAttribution},
  ...Object.fromEntries(earlyTerrainRegions.map(({id,bounds})=>[`elevation-${id}-early`,{type:'raster-dem',tiles:['./terrain/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,minzoom:8,maxzoom:8,bounds,attribution:terrainAttribution}])),
  historical:{type:'geojson',data:historical},
  rivers:{type:'geojson',data:displayedRivers,attribution:'Hydrography: Natural Earth 1:10m, public domain · Allier: IGN BD TOPO® 2026-09-11, Licence Ouverte 2.0'},
  'po-river-detail':{type:'geojson',data:poRiverDetail,attribution:euHydroAttribution},
  'central-italy-rivers':{type:'geojson',data:centralItalyRivers,attribution:euHydroAttribution},
  'ariminum-rivers':{type:'geojson',data:ariminumRivers,attribution:'Modern Marecchia and Savio: OpenStreetMap contributors, ODbL 1.0; adapted river centerlines'},
  'po-historic-coast':{type:'geojson',data:poHistoricCoast,attribution:'Approximate undated historical shoreline: Ancient World Mapping Center and OpenStreetMap contributors, ODbL 1.0; adapted Po crop'},
  'ravenna-paleolandforms':{type:'geojson',data:ravennaLandforms,attribution:'Michele Abballe, PalaeoDEMs of the hinterland of Ravenna, Roman-period (~100 CE) palaeoLandforms; CC0, DOI 10.5281/zenodo.14534157'},
  'po-roman-drainage':{type:'geojson',data:poRomanDrainage,attribution:'Filippo Brandolini, Central Po Plain Roman-period drainage traces, 2nd c. BCE–5th c. CE; CC0, DOI 10.7910/DVN/JSYZ3H'},
  'nile-delta':{type:'geojson',data:nileDelta,attribution:'Approximate Nile Delta between Natural Earth river branches'},
  'nile-delta-wash':{type:'image',url:'./nile-delta-wash.webp?v=1',coordinates:[[29.8,31.7],[32,31.7],[32,30],[29.8,30]]},
  lakes:{type:'geojson',data:{type:'FeatureCollection',features:[...lakes.features,...lazioLakes.features]},attribution:'Natural Earth 1:10m lakes, public domain; Lazio lake shorelines: OpenStreetMap contributors, ODbL 1.0'},
  'fucino-lake':{type:'geojson',data:fucinoLake,attribution:'Approximate ancient Fucino: modern Mapzen elevation and published lake-level estimate; see SOURCES.md'},
  'garda-lake-detail':{type:'geojson',data:gardaLakeDetail,attribution:euHydroAttribution},
  'egypt-contours':{type:'geojson',data:egyptContours,attribution:terrainAttribution},
  'italy-contours':{type:'geojson',data:italyContours,attribution:terrainAttribution},
  'aegean-contours':{type:'geojson',data:{type:'FeatureCollection',features:[]},attribution:terrainAttribution},
  landcover:{type:'raster',tiles:['./landcover/{z}/{x}/{y}.png'],tileSize:256,minzoom:4,maxzoom:6,bounds:[-30,10,70,65],attribution:'Natural Earth II idealized land cover, public domain'}
 },
 layers:[
  {id:'sea',type:'background',paint:{'background-color':'#2b626d'}},
  {id:'land-base',type:'fill',source:'land',paint:{'fill-color':'#efe1c4','fill-opacity':1}},
  // The basin mosaic already conveys relief at campaign scale.
  // A second low-resolution DEM color wash made the land look wrinkled and blurred.
  {id:'land-elevation',type:'color-relief',source:'elevation',maxzoom:6.5,paint:{'color-relief-opacity':0,'color-relief-color':regionalElevationPalette}},
  {id:'relief',type:'hillshade',source:'elevation',paint:{'hillshade-exaggeration':.07,'hillshade-shadow-color':'#a39e86','hillshade-highlight-color':'#f2eddc','hillshade-accent-color':'#c4baa0'}},
  // The zoom-6 DEM still supplies intermediate hillshade. Its coarse color
  // wash obscured ridges at regional scale, so color comes from zoom 7 below.
  {id:'land-elevation-detail',type:'color-relief',source:'elevation-detail',minzoom:5.3,maxzoom:7.5,paint:{'color-relief-opacity':0,'color-relief-color':regionalElevationPalette}},
  {id:'relief-detail',type:'hillshade',source:'elevation-detail',minzoom:6,paint:{'hillshade-exaggeration':.09,'hillshade-shadow-color':'#a39e86','hillshade-highlight-color':'#f2eddc','hillshade-accent-color':'#c4baa0'}},
  // Existing native zoom-7 tiles resolve regional mountains and coast-side
  // slopes earlier, without inventing details or changing the sea mask.
  {id:'land-elevation-fine',type:'color-relief',source:'elevation-fine',minzoom:6.2,paint:{'color-relief-opacity':['interpolate',['linear'],['zoom'],6.2,0,6.5,.45,7,.55,7.3,.72,7.5,.82],'color-relief-color':regionalElevationPalette}},
  {id:'relief-fine',type:'hillshade',source:'elevation-fine',minzoom:7,paint:{'hillshade-exaggeration':.1,'hillshade-shadow-color':'#a39e86','hillshade-highlight-color':'#f2eddc','hillshade-accent-color':'#c4baa0'}},
  ...earlyTerrainRegions.map(({id,strength,palette})=>({id:`land-elevation-${id}-early`,type:'color-relief',source:`elevation-${id}-early`,minzoom:6.7,maxzoom:8.6,layout:{visibility:'none'},paint:{'color-relief-opacity':['interpolate',['linear'],['zoom'],6.7,0,7.1,strength,8,strength,8.6,0],'color-relief-color':palette}})),
  {id:'land-elevation-aegean-ultra',type:'color-relief',source:'elevation-aegean-ultra',minzoom:8,paint:{'color-relief-opacity':1,'color-relief-color':localElevationPalette}},
  {id:'relief-aegean-ultra',type:'hillshade',source:'elevation-aegean-ultra',minzoom:8,paint:{'hillshade-exaggeration':.08,'hillshade-shadow-color':'#a39e86','hillshade-highlight-color':'#f2eddc','hillshade-accent-color':'#c4baa0'}},
  {id:'land-elevation-aegean-higher',type:'color-relief',source:'elevation-aegean-higher',minzoom:9,paint:{'color-relief-opacity':1,'color-relief-color':localElevationPalette}},
  {id:'relief-aegean-higher',type:'hillshade',source:'elevation-aegean-higher',minzoom:9,paint:{'hillshade-exaggeration':.08,'hillshade-shadow-color':'#a39e86','hillshade-highlight-color':'#f2eddc','hillshade-accent-color':'#c4baa0'}},
  {id:'land-elevation-iberia-ultra',type:'color-relief',source:'elevation-iberia-ultra',minzoom:8,paint:{'color-relief-opacity':1,'color-relief-color':localElevationPalette}},
  {id:'relief-iberia-ultra',type:'hillshade',source:'elevation-iberia-ultra',minzoom:8,paint:{'hillshade-exaggeration':.08,'hillshade-shadow-color':'#a39e86','hillshade-highlight-color':'#f2eddc','hillshade-accent-color':'#c4baa0'}},
  {id:'land-elevation-iberia-higher',type:'color-relief',source:'elevation-iberia-higher',minzoom:9,paint:{'color-relief-opacity':1,'color-relief-color':localElevationPalette}},
  {id:'relief-iberia-higher',type:'hillshade',source:'elevation-iberia-higher',minzoom:9,paint:{'hillshade-exaggeration':.08,'hillshade-shadow-color':'#a39e86','hillshade-highlight-color':'#f2eddc','hillshade-accent-color':'#c4baa0'}},
  {id:'land-elevation-gaul-ultra',type:'color-relief',source:'elevation-gaul-ultra',minzoom:8,paint:{'color-relief-opacity':1,'color-relief-color':localElevationPalette}},
  {id:'relief-gaul-ultra',type:'hillshade',source:'elevation-gaul-ultra',minzoom:8,paint:{'hillshade-exaggeration':.08,'hillshade-shadow-color':'#a39e86','hillshade-highlight-color':'#f2eddc','hillshade-accent-color':'#c4baa0'}},
  {id:'land-elevation-gaul-higher',type:'color-relief',source:'elevation-gaul-higher',minzoom:9,paint:{'color-relief-opacity':1,'color-relief-color':localElevationPalette}},
  {id:'relief-gaul-higher',type:'hillshade',source:'elevation-gaul-higher',minzoom:9,paint:{'hillshade-exaggeration':.08,'hillshade-shadow-color':'#a39e86','hillshade-highlight-color':'#f2eddc','hillshade-accent-color':'#c4baa0'}},
  // Make the mountains legible at native local resolution without drawing
  // the angular, low-density contour polygons as prominent outlines.
  {id:'land-elevation-ultra',type:'color-relief',source:'elevation-ultra',minzoom:8,paint:{'color-relief-opacity':['interpolate',['linear'],['zoom'],8,.65,9,1],'color-relief-color':closeElevationPalette}},
  {id:'relief-ultra',type:'hillshade',source:'elevation-ultra',minzoom:8,paint:{'hillshade-exaggeration':.08,'hillshade-shadow-color':'#a39e86','hillshade-highlight-color':'#f2eddc','hillshade-accent-color':'#c4baa0'}},
  {id:'land-elevation-higher',type:'color-relief',source:'elevation-higher',minzoom:8,paint:{'color-relief-opacity':['interpolate',['linear'],['zoom'],8,.55,9,1],'color-relief-color':closeElevationPalette}},
  {id:'relief-higher',type:'hillshade',source:'elevation-higher',minzoom:9,paint:{'hillshade-exaggeration':.08,'hillshade-shadow-color':'#a39e86','hillshade-highlight-color':'#f2eddc','hillshade-accent-color':'#c4baa0'}},
  {id:'land-elevation-egypt-ultra',type:'color-relief',source:'elevation-egypt-ultra',minzoom:8,paint:{'color-relief-opacity':.94,'color-relief-color':egyptElevationPalette}},
  {id:'relief-egypt-ultra',type:'hillshade',source:'elevation-egypt-ultra',minzoom:8,paint:{'hillshade-exaggeration':.08,'hillshade-shadow-color':'#a39e86','hillshade-highlight-color':'#f2eddc','hillshade-accent-color':'#c4baa0'}},
  {id:'land-elevation-egypt-higher',type:'color-relief',source:'elevation-egypt-higher',minzoom:9,paint:{'color-relief-opacity':.94,'color-relief-color':egyptElevationPalette}},
  {id:'relief-egypt-higher',type:'hillshade',source:'elevation-egypt-higher',minzoom:9,paint:{'hillshade-exaggeration':.08,'hillshade-shadow-color':'#a39e86','hillshade-highlight-color':'#f2eddc','hillshade-accent-color':'#c4baa0'}},
  {id:'idealized-landcover',type:'raster',source:'landcover',paint:{'raster-opacity':['interpolate',['linear'],['zoom'],4,.32,5.4,.16,6.1,0],'raster-fade-duration':0}},
  {id:'nile-delta-alluvium',type:'fill',source:'nile-delta',paint:{'fill-color':'#829a72','fill-opacity':['interpolate',['linear'],['zoom'],4,.16,6,.2,7,.07,7.5,0]}},
  // At regional scale the DEM-masked wash replaces the angular branch polygon.
  // Its soft edge reads as low terrain, not a surveyed ancient cultivation line.
  {id:'nile-delta-close-wash',type:'raster',source:'nile-delta-wash',minzoom:7,paint:{'raster-opacity':['interpolate',['linear'],['zoom'],7,.22,7.5,.58,8.7,.44,9,.38],'raster-fade-duration':0}},
  {id:'egypt-contours-minor',type:'line',source:'egypt-contours',minzoom:8.25,filter:['<',['get','height'],50],paint:{'line-color':'#8a7255','line-width':['interpolate',['linear'],['zoom'],8.25,.5,9.2,.8],'line-opacity':.16}},
  {id:'egypt-contours-major',type:'line',source:'egypt-contours',minzoom:8.25,filter:['>=',['get','height'],50],paint:{'line-color':'#785f49','line-width':['interpolate',['linear'],['zoom'],8.25,.7,9.2,1.05],'line-opacity':.2}},
  // Modern DEM elevation creates the contour shapes; the sparse source
  // polygons can look angular at this scale, so keep their lines secondary.
  {id:'italy-contours-minor',type:'line',source:'italy-contours',minzoom:7,filter:['<',['get','height'],1000],paint:{'line-color':'#6d694c','line-width':['interpolate',['linear'],['zoom'],7,.35,9.2,.6],'line-opacity':['interpolate',['linear'],['zoom'],7,.25,9.2,.35]}},
  {id:'italy-contours-major',type:'line',source:'italy-contours',minzoom:7,filter:['>=',['get','height'],1000],paint:{'line-color':'#565e4a','line-width':['interpolate',['linear'],['zoom'],7,.45,9.2,.85],'line-opacity':['interpolate',['linear'],['zoom'],7,.3,9.2,.45]}},
  {id:'aegean-contours-minor',type:'line',source:'aegean-contours',minzoom:8.3,filter:['<',['get','height'],1000],paint:{'line-color':'#6d694c','line-width':['interpolate',['linear'],['zoom'],8.3,.35,9.2,.6],'line-opacity':['interpolate',['linear'],['zoom'],8.3,0,9.2,.26]}},
  {id:'aegean-contours-major',type:'line',source:'aegean-contours',minzoom:8.3,filter:['>=',['get','height'],1000],paint:{'line-color':'#565e4a','line-width':['interpolate',['linear'],['zoom'],8.3,.45,9.2,.85],'line-opacity':['interpolate',['linear'],['zoom'],8.3,0,9.2,.34]}},
  {id:'land-wash',type:'fill',source:'land',paint:{'fill-color':'#d6d2b2','fill-opacity':.08}},
  // Archaeological traces of Roman land division and drainage in one study
  // area. The broad dating does not prove any given line existed in 49 BCE.
  {id:'po-roman-drainage-line',type:'line',source:'po-roman-drainage',minzoom:8.2,layout:{visibility:'none','line-cap':'round'},paint:{'line-color':'#587d78','line-opacity':['interpolate',['linear'],['zoom'],8.2,.25,9,.72],'line-width':['interpolate',['linear'],['zoom'],8.2,.8,9,1.5],'line-dasharray':[2,2]}},
  // A local archaeological reconstruction of ridges, not a shore mask.
  {id:'ravenna-ridge-fill',type:'fill',source:'ravenna-paleolandforms',minzoom:8.2,layout:{visibility:'none'},paint:{'fill-color':['match',['get','kind'],'beach-ridge','#b38d65','#758975'],'fill-opacity':['interpolate',['linear'],['zoom'],8.2,.08,9,.23]}},
  {id:'ravenna-ridge-edge',type:'line',source:'ravenna-paleolandforms',minzoom:8.2,layout:{visibility:'none','line-join':'round','line-cap':'round'},paint:{'line-color':['match',['get','kind'],'beach-ridge','#8c6d4c','#60775e'],'line-width':['interpolate',['linear'],['zoom'],8.2,.45,9,.9],'line-opacity':['interpolate',['linear'],['zoom'],8.2,.13,9,.35]}},
  // These broad historical polygons orient the overview, but their straight
  // source edges should not masquerade as surveyed provincial borders locally.
  {id:'control',type:'fill',source:'historical',filter:['!=',['get','id'],'roman-extent'],paint:{'fill-color':['match',['get','id'],'gaul','#ad4d3d','narbo','#ad4d3d','italy','#b0a480','greece','#778994','sicilia','#778994','hispania','#778994','asia','#778994','syria','#778994','africa','#778994','#aa9c75'],'fill-opacity':['interpolate',['linear'],['zoom'],6,.30,7,.18,8.5,0]}},
  {id:'province-outline',type:'line',source:'historical',filter:['!=',['get','id'],'roman-extent'],paint:{'line-color':'#f1deb0','line-opacity':['interpolate',['linear'],['zoom'],6,.72,7,.4,8.5,0],'line-width':1.25}},
  // Keep inland water above the live campaign tints inserted before control.
  {id:'natural-lakes',type:'fill',source:'lakes',filter:['!=',['get','name'],'Lago di Garda'],paint:{'fill-color':'#5b9093','fill-opacity':.88}},
  {id:'fucino-historical-fill',type:'fill',source:'fucino-lake',paint:{'fill-color':'#5b9093','fill-opacity':.8}},
  {id:'fucino-historical-shore',type:'line',source:'fucino-lake',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#e3e2c8','line-opacity':.9,'line-width':['interpolate',['linear'],['zoom'],6,.7,9.2,1.7],'line-dasharray':[3,2]}},
  {id:'garda-overview',type:'fill',source:'lakes',maxzoom:8,filter:['==',['get','name'],'Lago di Garda'],paint:{'fill-color':'#5b9093','fill-opacity':.88}},
  {id:'garda-close',type:'fill',source:'garda-lake-detail',minzoom:8,paint:{'fill-color':'#5b9093','fill-opacity':.88}},
  {id:'lake-shores',type:'line',source:'lakes',filter:['!=',['get','name'],'Lago di Garda'],paint:{'line-color':'#c6d2ba','line-opacity':.65,'line-width':.65}},
  {id:'garda-overview-shore',type:'line',source:'lakes',maxzoom:8,filter:['==',['get','name'],'Lago di Garda'],paint:{'line-color':'#c6d2ba','line-opacity':.65,'line-width':.65}},
  {id:'garda-close-shore',type:'line',source:'garda-lake-detail',minzoom:8,paint:{'line-color':'#c6d2ba','line-opacity':.65,'line-width':.65}},
  {id:'waterways-major',type:'line',source:'rivers',filter:['all',['<=',['get','rank'],6],['!=',['get','name'],'Po']],paint:{'line-color':'#5c9293','line-opacity':.88,'line-width':['interpolate',['linear'],['zoom'],4,.65,7,1.15,9,2]}},
  {id:'waterways-po-overview',type:'line',source:'rivers',maxzoom:8.1,filter:['==',['get','name'],'Po'],paint:{'line-color':'#5c9293','line-opacity':.88,'line-width':['interpolate',['linear'],['zoom'],4,.65,7,1.15,8.1,1.4]}},
  {id:'waterways-po-close',type:'line',source:'po-river-detail',minzoom:8.1,paint:{'line-color':'#5c9293','line-opacity':.78,'line-width':['interpolate',['linear'],['zoom'],8.1,1,8.6,1.2,9.2,1.55]}},
  {id:'waterways-minor',type:'line',source:'rivers',minzoom:7,filter:['all',['>',['get','rank'],6],['!=',['get','name'],'Tevere']],paint:{'line-color':'#67999a','line-opacity':.72,'line-width':['interpolate',['linear'],['zoom'],7,.55,9,1.05]}},
  {id:'waterways-tiber-overview',type:'line',source:'rivers',minzoom:5.1,maxzoom:8.1,filter:['==',['get','name'],'Tevere'],paint:{'line-color':'#377780','line-opacity':.72,'line-width':['interpolate',['linear'],['zoom'],5.1,.7,7,1.1,8.1,1.25]}},
  {id:'waterways-central-italy',type:'line',source:'central-italy-rivers',minzoom:8.1,layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#5c9293','line-opacity':.78,'line-width':['interpolate',['linear'],['zoom'],8.1,.85,9.2,1.45]}},
  {id:'waterways-ariminum',type:'line',source:'ariminum-rivers',minzoom:7.35,layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#367a83','line-opacity':['interpolate',['linear'],['zoom'],7.35,0,7.65,.75,8.5,.86],'line-width':['interpolate',['linear'],['zoom'],7.35,.7,7.8,1.15,9.2,1.55]}},
  // The ocean geometry includes seams between source polygons. MapLibre's
  // default fill antialiasing outlines those seams as false diagonal lines
  // over open water; the separate coastline layer supplies the real shore.
  {id:'sea-final',type:'fill',source:'ocean',paint:{'fill-color':'#2b626d','fill-opacity':['interpolate',['linear'],['zoom'],5.85,0,6.5,.1,7.5,1],'fill-antialias':false}},
  // Raster depths are clipped to the exact modern land mask during the offline
  // build. The color is a geographic aid, not an ancient sounding chart.
  {id:'sea-depth-close',type:'raster',source:'sea-depth-close',minzoom:7.5,paint:{'raster-opacity':['interpolate',['linear'],['zoom'],7.5,0,8,.72],'raster-fade-duration':0}},
  // Sparse and fine coordinate grids orient the basin at their respective
  // scales; both end at the same modern sea mask.
  {id:'sea-graticule-minor',type:'line',source:'sea-graticule',maxzoom:6,filter:['==',['get','major'],false],paint:{'line-color':'#c8ddd1','line-width':.65,'line-opacity':['interpolate',['linear'],['zoom'],4,.25,5.5,.12,6,0],'line-dasharray':[2,5]}},
  {id:'sea-graticule-major',type:'line',source:'sea-graticule',maxzoom:6,filter:['==',['get','major'],true],paint:{'line-color':'#c8ddd1','line-width':.75,'line-opacity':['interpolate',['linear'],['zoom'],4,.27,5.5,.13,6,0],'line-dasharray':[3,4]}},
  {id:'sea-graticule-fine',type:'line',source:'sea-graticule-fine',minzoom:6,paint:{'line-color':'#d5e0cf','line-width':['interpolate',['linear'],['zoom'],6,.45,8,.65,9,.8],'line-opacity':['interpolate',['linear'],['zoom'],6,0,7,.1,8,.12,9,.15],'line-dasharray':[2,6]}},
  // The Caspian is inland water and absent from the Mediterranean L1 ocean
  // mask. Draw its sourced shore separately so it cannot read as grey land.
  {id:'caspian-water',type:'fill',source:'caspian',paint:{'fill-color':'#2b626d','fill-opacity':1}},
  // Decorative inland wash follows the shore. No depth data is inferred.
  {id:'caspian-wash',type:'raster',source:'caspian-wash',paint:{'raster-opacity':['interpolate',['linear'],['zoom'],4,.92,7,.8,9,.45,10,0],'raster-fade-duration':0}},
  {id:'caspian-grid-overview',type:'line',source:'caspian-grid',maxzoom:6,filter:['==',['%',['get','value'],5],0],paint:{
   'line-color':'#c8ddd1','line-width':.75,'line-opacity':['interpolate',['linear'],['zoom'],4,.27,5.5,.13,6,0],'line-dasharray':[3,4]}},
  {id:'caspian-grid-detail',type:'line',source:'caspian-grid',minzoom:6,paint:{
   'line-color':'#d5e0cf','line-width':.7,'line-opacity':['interpolate',['linear'],['zoom'],6,0,7,.1,9,.15],'line-dasharray':[2,6]}},
  {id:'caspian-shore',type:'line',source:'caspian',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#f0e4c4','line-width':['interpolate',['linear'],['zoom'],4,.8,8,1.6,9,1.2],'line-opacity':.82}},
  // Draw the coastal glow above the final ocean fill; otherwise the sea mask
  // erases its seaward half. It follows shoreline geometry, not a depth claim.
  // Feather over the antialiasing and seabed pixels extending beyond the
  // modern canal banks. The water mask and the basins elsewhere stay intact.
  {id:'isthmus-edge',type:'line',source:'isthmus-cuts',layout:{'line-join':'round'},paint:{'line-color':'#e7d8b7','line-width':['interpolate',['linear'],['zoom'],4,1,6,3,8,8,10,17],'line-blur':['interpolate',['linear'],['zoom'],4,.6,6,1.4,8,3,10,6]}},
  {id:'isthmus-land',type:'fill',source:'isthmus-cuts',paint:{'fill-color':'#e7d8b7','fill-antialias':false}},
  // Keep narrow channels open at regional scale. A dark hairline carries
  // the silhouette. The warm inner stroke resolves only as the coast grows.
  {id:'coastal-halo',type:'line',source:'coastline',layout:{'line-join':'round','line-cap':'round'},paint:{
   'line-color':'#98d7ca','line-width':['interpolate',['linear'],['zoom'],4,2,5.5,4,7,7,9,12],
   'line-blur':['interpolate',['linear'],['zoom'],4,1,7,3,9,5],
   'line-opacity':shoreOpacity([[4,.06],[5.5,.1],[7,.15],[9,.22],[11,.24]],4,14)}},
  {id:'shore-ink',type:'line',source:'coastline',layout:{'line-join':'round','line-cap':'round'},paint:{
   'line-color':'#294745','line-width':['interpolate',['linear'],['zoom'],4,.95,5.5,1.2,7,1.55,9,2.7],
   'line-opacity':shoreOpacity([[4,.56],[5.5,.64],[7,.69],[9,.63],[11,.6]],.55,3)}},
  {id:'coastline-finish',type:'line',source:'coastline',layout:{'line-join':'round','line-cap':'round'},paint:{
   'line-color':'#f4e4bb','line-width':['interpolate',['linear'],['zoom'],4,.35,5.5,.5,7,.7,9,1.35],
   'line-opacity':shoreOpacity([[4,.15],[5.5,.22],[7,.4],[9,.8],[11,.87]],2,8)}},
  // This visual band follows an undated reference line, not an ancient land mask.
  {id:'po-historic-band',type:'line',source:'po-historic-coast',filter:['==',['get','kind'],'historical-shore'],minzoom:8.2,layout:{visibility:'none','line-join':'round','line-cap':'round'},paint:{'line-color':'#a5b599','line-width':['interpolate',['linear'],['zoom'],8.2,9,9,22],'line-blur':['interpolate',['linear'],['zoom'],8.2,3,9,6],'line-opacity':.26}},
  {id:'po-historic-shore',type:'line',source:'po-historic-coast',filter:['==',['get','kind'],'historical-shore'],minzoom:8.2,layout:{visibility:'none'},paint:{'line-color':'#84694d','line-width':['interpolate',['linear'],['zoom'],8.2,1,9,1.6],'line-opacity':.78,'line-dasharray':[3,2]}}
 ]
};

// A small coast image is cheaper to draw at campaign scale; the exact GSHHG
// polygons return before local inspection. Tiles stay at 2048 px per side so
// the overview does not depend on one unusually large browser texture.
const overviewCutoff=5.85;
const coastMerc=lat=>Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));
const coastLat=value=>(2*Math.atan(Math.exp(value))-Math.PI/2)*180/Math.PI;
const coastTop=coastMerc(58),coastBottom=coastMerc(18);
for(const layer of physicalStyle.layers){
 if(layer.source==='land'||layer.source==='ocean')layer.minzoom=Math.max(layer.minzoom||0,overviewCutoff);
}
function insertOverviewLayer(before,id,source){
 const index=physicalStyle.layers.findIndex(layer=>layer.id===before);
 // Retain the image beneath incoming vectors for a short overlap; otherwise
 // a fast zoom can expose an empty land/ocean tile while GeoJSON prepares.
 physicalStyle.layers.splice(index,0,{id,type:'raster',source,maxzoom:id.startsWith('overview-sea')?7.5:6.5,paint:{'raster-opacity':1,'raster-fade-duration':0,...(id.startsWith('overview-sea')?{'raster-saturation':.13,'raster-brightness-max':.93}:{})}});
}
for(let row=0;row<2;row++)for(let col=0;col<5;col++){
 const west=-20+col*20,east=Math.min(70,west+20),north=coastLat(coastTop+(coastBottom-coastTop)*row/2),south=coastLat(coastTop+(coastBottom-coastTop)*(row+1)/2);
 const coordinates=[[west,north],[east,north],[east,south],[west,south]];
 // The Mapzen elevation mosaic is shaded on a continuous Mercator grid.
 // The independent sea and lake layers above it define water.
 const shadeId=`overview-shade-${row}-${col}`;
 physicalStyle.sources[shadeId]={type:'image',url:`./basin-relief/basin-${row}-${col}.webp?v=1`,coordinates};
 physicalStyle.layers.splice(physicalStyle.layers.findIndex(layer=>layer.id==='nile-delta-alluvium'),0,{id:shadeId,type:'raster',source:shadeId,paint:{'raster-opacity':['interpolate',['linear'],['zoom'],4,.64,5.45,.67,6.5,.73,7,.52,7.9,0],'raster-fade-duration':0}});
 for(const kind of ['land','sea'])physicalStyle.sources[`overview-${kind}-${row}-${col}`]={type:'image',url:`./overview-coast/${kind}-${row}-${col}.webp?v=9`,coordinates};
 insertOverviewLayer('land-base',`overview-land-raster-${row}-${col}`,`overview-land-${row}-${col}`);
 insertOverviewLayer('sea-final',`overview-sea-final-${row}-${col}`,`overview-sea-${row}-${col}`);
}

// These separate source bounds avoid requesting empty sea or land tiles across
// the large gaps between the remaining eastern and North African theaters.
const regionalDetail=[
 ['pontic',[30,38,38,47]],
 ['armenia',[39,36,46,42]],
 ['syria',[34,32,40,38]],
 ['parthia',[42,30,51,38]],
 ['leptis',[12,31,16,34]],
 ['cyrene',[20,31.5,23.5,34.2]]
];
const localLayers=[];
for(const [region,bounds] of regionalDetail)for(const [level,zoom] of [['ultra',8],['higher',9]]){
 const source=`elevation-${region}-${level}`;
 physicalStyle.sources[source]={type:'raster-dem',tiles:['./terrain/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,minzoom:zoom,maxzoom:zoom,bounds,attribution:terrainAttribution};
 localLayers.push(
  {id:`land-${source}`,type:'color-relief',source,minzoom:zoom,paint:{'color-relief-opacity':1,'color-relief-color':localElevationPalette}},
  {id:`relief-${region}-${level}`,type:'hillshade',source,minzoom:zoom,paint:{'hillshade-exaggeration':.08,'hillshade-shadow-color':'#a39e86','hillshade-highlight-color':'#f2eddc','hillshade-accent-color':'#c4baa0'}}
 );
}
physicalStyle.layers.splice(physicalStyle.layers.findIndex(layer=>layer.id==='land-elevation-ultra'),0,...localLayers);
// At zoom 9 the native higher-detail DEM completely replaces zoom-8 relief.
// Keeping both active makes MapLibre fetch and shade redundant tiles during a jump.
for(const layer of physicalStyle.layers){
 if(!(layer.id.startsWith('land-elevation-')||layer.id.startsWith('relief-'))||!layer.id.endsWith('-ultra'))continue;
 layer.maxzoom=9;
 if(layer.type==='color-relief')layer.paint['color-relief-opacity']=['interpolate',['linear'],['zoom'],8,0,8.6,layer.source==='elevation-egypt-ultra'?.94:1];
}
