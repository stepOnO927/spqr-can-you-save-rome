import allier from './allier-river.js';
// Natural Earth describes present-day waterways. These named canals were
// constructed long after the campaign's 49 BCE opening and must not appear
// as Republican-era rivers or count as possible ancient route crossings.
// A Nile-to-Red-Sea canal existed in antiquity, but its course is not the
// nineteenth-century Suez Canal centerline supplied by this dataset.
const modernCanals=new Set([
 'Suez Canal',
 'Ismailiya Canal',
 'Caledonian Canal',
 'Volga-Don Canal',
 'Moscow Canal'
]);

export const isModernCanal=feature=>modernCanals.has(feature.properties?.name);
export const historicalWaterways=collection=>({
 ...collection,
 features:collection.features.filter(feature=>!isModernCanal(feature))
});

export function campaignWaterways(collection){
 const filtered=historicalWaterways(collection);
 return {...filtered,features:[...filtered.features,allier]};
}
