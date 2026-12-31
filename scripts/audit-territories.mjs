import {referencesFor,referenceChoices} from '../eastern-atlas.js';
import {contextAreas,contextById} from '../context-areas.js';
import {militaryNetwork,validTheaterLabel} from '../territory-integrity.js';
import land from '../land.js?v=world-main-merge-1';
import {windows} from '../map-lab/geographic-scope.js';
import {measureCoverage,auditLandWindows} from './territory-coverage.mjs';
import {MARCH_POINTS} from '../march-geography.js';
import {newGame} from '../engine.js?v=world-main-merge-1';
import {REGIONS, ROUTES} from '../data.js?v=world-main-merge-1';
import historical from '../historical-territories.js?v=world-main-merge-1';
import {REGIONS as HAN_REGIONS, ROUTES as HAN_ROUTES} from '../han/data.js?v=world-main-merge-1';
import {REGION_GEO} from '../han/geography.js?v=world-main-merge-1';
import {LOCAL_ENTITY_TEMPLATES} from '../local-polities.js';
import {LOCAL_GENERATION_SITES,INDEPENDENT_VILLAGE_SITES,NOMADIC_RANGES,WILDERNESS_SITES} from '../local-generation.js?v=world-main-merge-1';

const mainIds = new Set(REGIONS.map(region => region.id));
const mapped = new Set(historical.features.flatMap(feature => feature.properties.regions || []));
const hanIds = new Set(HAN_REGIONS.map(region => region.id));
const neighbors = new Map(REGIONS.map(region => [region.id, new Set()]));
for (const [a, b] of ROUTES) {
  neighbors.get(a)?.add(b);
  neighbors.get(b)?.add(a);
}

const geometry=measureCoverage(REGIONS,historical,contextAreas);
const network=militaryNetwork(REGIONS,ROUTES);
const opening=newGame('caesar');
const neutralCourts=opening.regions.flatMap(r=>r.localEntities||[]).filter(e=>e.controller===e.id);
const scenarios={western:opening.regions,eurasia:newGame('caesar',{eurasia:true,seed:13}).regions,han:newGame('han').regions};
const byScenario=fn=>Object.fromEntries(Object.entries(scenarios).map(([key,regions])=>[key,fn(regions)]));
const audit = {
  main: {
    geometry,network,
    physicalLand:{
      scope:'Natural Earth 1:110m land within inspection windows. Excludes water, partitions overlapping outlines once. These are diagnostic windows, not an intended playable frontier.',
      easternReferences:byScenario(regions=>referencesFor(regions).features.map(({properties:p})=>({
        ...p,seats:referenceChoices(p.id,regions).map(r=>r.id)
      }))),
      referenceScope:'Eastern context is a subset of reference land after playable outlines, guides and inactive locations have priority. It does not count as playable territory.',
      ...byScenario(regions=>auditLandWindows(regions,historical,contextAreas,land,windows,.02,referencesFor(regions)))
    },
    networkScope:'Eurasia connects both networks through the Southern Route. Classic scenarios exclude the connecting courts. Access and winter closures are evaluated during play.',
    neutralCourtsBeforeRandomGeneration:neutralCourts.map(e=>e.id),
    neutralCourtCount:neutralCourts.length,
    frontierZoneCandidates:WILDERNESS_SITES.length,
    missingLabels:REGIONS.filter(r=>!validTheaterLabel(r)||!MARCH_POINTS[r.id]?.every(Number.isFinite)).map(r=>r.id),
    duplicateTerritories:REGIONS.filter((r,i)=>REGIONS.findIndex(x=>x.id===r.id)!==i).map(r=>r.id),
    playableTerritories: REGIONS.length,
    routes: ROUTES.length,
    operationalDistricts: [...contextById.keys()],
    operationalComponents: contextAreas.features.reduce((n,f)=>n+f.geometry.coordinates.length,0),
    playableWithoutEither: REGIONS.filter(r=>!mapped.has(r.id)&&!contextById.has(r.id)).map(r=>r.id),
    historicalPolygons: historical.features.length,
    unassociatedHistoricalPolygons: historical.features.filter(feature => !(feature.properties.regions || []).length).map(feature => feature.properties.id),
    playableWithoutHistoricalPolygon: REGIONS.filter(region => !mapped.has(region.id)).map(region => region.id),
    invalidPolygonReferences: [...mapped].filter(id => !mainIds.has(id)),
    invalidRoutes: ROUTES.filter(([a, b]) => !mainIds.has(a) || !mainIds.has(b)),
    isolatedTerritories: [...neighbors].filter(([, links]) => !links.size).map(([id]) => id),
    localEntities: LOCAL_ENTITY_TEMPLATES.length,
    invalidLocalEntities: LOCAL_ENTITY_TEMPLATES.filter(entity => !mainIds.has(entity.theater) || !Array.isArray(entity.coordinates) || entity.coordinates.length !== 2 || entity.coordinates.some(value => !Number.isFinite(value)) || (entity.historical && !entity.source) || (!entity.historical && entity.spatialAccuracy !== 'fictional_approximate_point')).map(entity => entity.id),
    generatedSites: LOCAL_GENERATION_SITES.length,
    invalidGeneratedSites: LOCAL_GENERATION_SITES.filter(site => !mainIds.has(site.theater) || !['city_state','microstate','tribe','strongman'].includes(site.type) || !Array.isArray(site.coordinates) || site.coordinates.length !== 2 || site.coordinates.some(value => !Number.isFinite(value)) || !Number.isFinite(site.scale) || site.scale <= 0).map(site => site.theater),
    duplicateGeneratedSiteIds: LOCAL_GENERATION_SITES.filter((site,index) => LOCAL_GENERATION_SITES.findIndex(item => (item.id || item.theater) === (site.id || site.theater)) !== index).map(site => site.id || site.theater),
    independentVillageSites: INDEPENDENT_VILLAGE_SITES.length,
    invalidIndependentVillageSites: INDEPENDENT_VILLAGE_SITES.filter(site => !mainIds.has(site.theater) || !Array.isArray(site.coordinates) || site.coordinates.length !== 2 || site.coordinates.some(value => !Number.isFinite(value))).map(site => site.theater),
    duplicateIndependentVillageTheaters: INDEPENDENT_VILLAGE_SITES.filter((site,index) => INDEPENDENT_VILLAGE_SITES.findIndex(item => item.theater === site.theater) !== index).map(site => site.theater),
    nomadicRanges: NOMADIC_RANGES.length,
    invalidNomadicRanges: NOMADIC_RANGES.filter(range => !range.id || range.camps?.length !== 2 || range.camps.some(camp => !mainIds.has(camp.theater) || !Array.isArray(camp.coordinates) || camp.coordinates.length !== 2 || camp.coordinates.some(value => !Number.isFinite(value))) || !ROUTES.some(([a,b,kind]) => kind !== 'sea' && (a === range.camps[0].theater && b === range.camps[1].theater || b === range.camps[0].theater && a === range.camps[1].theater))).map(range => range.id),
    wildernessSites: WILDERNESS_SITES.length,
    invalidWildernessSites: WILDERNESS_SITES.filter(site => !mainIds.has(site.theater) || !Array.isArray(site.coordinates) || site.coordinates.length !== 2 || site.coordinates.some(value => !Number.isFinite(value)) || !['forest_interior','highland_valley','remote_hills','dry_frontier','desert_margin','mountain_barrier'].includes(site.kind) || !['difficult','seasonal','impassable'].includes(site.passability) || !['limited','camp_only','none'].includes(site.settlement) || !['sparse','seasonal','unknown'].includes(site.occupancy) || site.passability === 'impassable' && site.settlement !== 'none').map(site => site.theater)
  },
  han: {
    playableTerritories: HAN_REGIONS.length,
    routes: HAN_ROUTES.length,
    invalidRoutes: HAN_ROUTES.filter(({a, b}) => !hanIds.has(a) || !hanIds.has(b)),
    customGeometryAnchors: Object.keys(REGION_GEO).length,
    fallbackToRegionCoordinates: HAN_REGIONS.filter(region => !REGION_GEO[region.id]).map(region => region.id)
  }
};

console.log(JSON.stringify(audit, null, 2));
if([geometry.invalidGeometry,geometry.duplicateFeatureIds,geometry.unassigned,geometry.missingHandlers,geometry.territoriesMissingHitTarget,geometry.noDistinctSample,network.duplicates,network.broken,network.disconnected,audit.main.missingLabels,audit.main.duplicateTerritories].some(list=>list.length))process.exitCode=1;
if (audit.main.invalidPolygonReferences.length || audit.main.invalidRoutes.length || audit.main.isolatedTerritories.length || audit.main.invalidLocalEntities.length || audit.main.invalidGeneratedSites.length || audit.main.duplicateGeneratedSiteIds.length || audit.main.invalidIndependentVillageSites.length || audit.main.duplicateIndependentVillageTheaters.length || audit.main.invalidNomadicRanges.length || audit.main.invalidWildernessSites.length || audit.han.invalidRoutes.length) process.exitCode = 1;
