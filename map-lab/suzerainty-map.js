import {subjectRelation} from '../suzerainty.js?v=world-main-merge-1';
import {reportedDiplomacy} from '../diplomatic-knowledge.js?v=world-main-merge-1';

// The atlas receives reported controllers, never hidden current foreign
// theater ownership. A treaty alone does not paint unseen land as known.
export function suzeraintyColor(state, viewer, reportedOwners) {
  if (reportedOwners.length !== 1) return '#b39757';
  const owner = reportedOwners[0];
  if (owner === viewer) return '#a74737';
  if (!owner || owner === 'shared') return '#65756d';
  if (subjectRelation(state, owner)?.terms.subject.suzerain === viewer) return '#c0a35b';
  if (subjectRelation(state, viewer)?.terms.subject.suzerain === owner) return '#6d91ac';
  // Third-party dependency is visible only after a dated public treaty report.
  // The report may be old; never inspect a foreign treaty to discover it here.
  if (reportedDiplomacy(state, viewer).some(report =>
    report.kind === 'agreement' && report.status === 'active' &&
    ['protectorate', 'client_kingdom'].includes(report.type) &&
    report.parties[1] === owner && !report.parties.includes(viewer)
  )) return '#9673b6';
  return '#65756d';
}
