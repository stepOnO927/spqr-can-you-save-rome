// Fictional local rulers have stable campaign artwork without a public image
// asset for every possible seed. No name, report or save content enters SVG.
const hash = value => {
  let result = 2166136261;
  for (const char of String(value)) result = Math.imul(result ^ char.charCodeAt(0), 16777619) >>> 0;
  return result;
};

export function localRulerPortraitSvg(id) {
  const seed = hash(id), hue = seed % 360, skin = ['#c5916e', '#b77b57', '#d3a681', '#9d654c'][seed >>> 4 & 3];
  const hair = ['#30231f', '#59402d', '#1f262b', '#755943'][seed >>> 7 & 3];
  const cloak = [`hsl(${hue} 31% 35%)`, `hsl(${(hue + 43) % 360} 34% 31%)`][seed >>> 10 & 1];
  const hairline = seed & 1 ? '<path d="M26 43q-2-25 22-26 23 1 22 26l-7-6-4-9q-14 9-31 8z"/>' : '<path d="M25 43q-1-27 23-27 25 0 23 27l-7-9q-17 7-32 0z"/>';
  const beard = seed & 4 ? `<path d="M35 61q3 20 13 22 11-2 14-22-7 8-14 8t-13-8" fill="${hair}" opacity=".82"/>` : '';
  const trim = seed & 8 ? '<path d="M25 89q23-12 46 0" fill="none" stroke="#d3b876" stroke-width="3"/>' : '<path d="M47 78v29" fill="none" stroke="#d3b876" stroke-width="3"/>';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 112" role="img" aria-label="Fictional campaign portrait"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="hsl(${hue} 22% 35%)"/><stop offset="1" stop-color="#172922"/></linearGradient></defs><rect width="96" height="112" fill="url(#bg)"/><circle cx="48" cy="45" r="31" fill="#d3ba87" opacity=".22"/><path d="M8 112q4-37 40-37t40 37" fill="${cloak}"/><path d="M39 72h18v14q-9 8-18 0" fill="${skin}"/><ellipse cx="48" cy="48" rx="21" ry="27" fill="${skin}"/><path d="M27 39q-2-20 21-24 25 2 22 24v10l-7-8V31q-13 8-30 6v12l-6 4z" fill="${hair}"/><g fill="${hair}">${hairline}</g><path d="M35 48h8m10 0h8" stroke="${hair}" stroke-width="2" stroke-linecap="round"/><path d="M48 49l-2 11h4" fill="none" stroke="#734d3d" stroke-width="1.5"/><path d="M42 65q6 3 12 0" fill="none" stroke="#704638" stroke-width="1.5"/>${beard}${trim}<path d="M5 5h86v102H5z" fill="none" stroke="#c9ae76" stroke-width="2"/></svg>`;
}

export const localRulerPortraitUrl = id => `data:image/svg+xml,${encodeURIComponent(localRulerPortraitSvg(id))}`;

// A city office is visible only to the player's own court. Keep the current
// appointment distinct from a saved former appointment in character dossiers.
export function localCivicOfficePosition(state, personId, viewer = state.player) {
  const person = state.world?.characters?.[personId];
  if (!person || person.faction !== viewer || viewer !== state.player || !person.localOrigin) return null;
  const city = state.regions?.flatMap(region => region.localEntities || [])
    .find(entity => entity.id === person.localOrigin);
  if (!city) return null;
  for (const role of ['steward', 'captain']) {
    const office = city.civicOfficers?.[role];
    if (office?.personId === personId && office.active && person.alive && person.health !== 'deceased')
      return {role, current: true, cityId: city.id};
  }
  const former = city.civicOfficeHistory?.find(office => office?.personId === personId);
  return former && ['steward', 'captain'].includes(former.role)
    ? {role: former.role, current: false, cityId: city.id} : null;
}

// Only a member of the inspecting court can use the live local registry for
// character artwork. Foreign portraits require a separately recorded report.
export function localCareerPortraitUrl(state, personId, viewer = state.player) {
  const person = state.world?.characters?.[personId];
  if (!person || person.faction !== viewer || viewer !== state.player || !person.localOrigin) return null;
  const city = state.regions?.flatMap(region => region.localEntities || [])
    .find(entity => entity.id === person.localOrigin);
  if (!city) return null;
  if (city.marketHire?.personId===personId && city.marketHire.actor===viewer)
    return localRulerPortraitUrl('clerk:'+city.id+':'+city.marketHire.clerk.seed);
  if ((city.careerPersonId === personId || city.rulerPersonId === personId) && city.ruler?.fictional && city.ruler.id)
    return localRulerPortraitUrl(city.ruler.id);
  const current = Object.values(city.civicOfficers || {}).some(office => office?.personId === personId);
  const former = city.civicOfficeHistory?.some(office => office?.personId === personId);
  return current || former ? localRulerPortraitUrl(personId) : null;
}
