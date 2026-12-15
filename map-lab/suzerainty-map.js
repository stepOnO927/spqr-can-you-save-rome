import {SUBJECT_TYPES,subjectRelation} from '../suzerainty.js?v=world-main-merge-1';
import {reportedDiplomacy} from '../diplomatic-knowledge.js?v=world-main-merge-1';

// The atlas receives reported controllers, never hidden current foreign
// theater ownership. A treaty alone does not paint unseen land as known.
// Own treaties are known directly; every other link in a hierarchy requires
// a dated public report. Conflicting reports leave the parent uncertain.
export function knownSuzeraintyDepth(state, viewer, subject, ancestor) {
  const reports=reportedDiplomacy(state,viewer).filter(report=>report.kind==='agreement'&&report.status==='active'&&SUBJECT_TYPES.includes(report.type)&&report.parties?.length===2);
  const parents=new Map();
  for(const report of reports){
    const [suzerain,dependent]=report.parties;
    if(report.parties.includes(viewer))continue;
    const values=parents.get(dependent)||new Set();values.add(suzerain);parents.set(dependent,values);
  }
  const knownParent=dependent=>{
    if(dependent===viewer)return subjectRelation(state,viewer)?.terms.subject.suzerain||null;
    if(subjectRelation(state,dependent)?.terms.subject.suzerain===viewer)return viewer;
    const values=parents.get(dependent);
    return values?.size===1?[...values][0]:null;
  };
  const seen=new Set([subject]);let current=subject,depth=0;
  while(current&&depth<=reports.length+1){
    const parent=knownParent(current);
    if(!parent||seen.has(parent))return 0;
    depth++;if(parent===ancestor)return depth;
    seen.add(parent);current=parent;
  }
  return 0;
}
export function suzeraintyColor(state, viewer, reportedOwners) {
  if (reportedOwners.length !== 1) return '#b39757';
  const owner = reportedOwners[0];
  if (owner === viewer) return '#a74737';
  if (!owner || owner === 'shared') return '#65756d';
  const subjectDepth=knownSuzeraintyDepth(state,viewer,owner,viewer);
  if(subjectDepth===1)return '#c0a35b';
  if(subjectDepth>1)return '#d3bd7b';
  const suzerainDepth=knownSuzeraintyDepth(state,viewer,viewer,owner);
  if(suzerainDepth===1)return '#6d91ac';
  if(suzerainDepth>1)return '#8ea9bf';
  // Third-party dependency is visible only after a dated public treaty report.
  // The report may be old; never inspect a foreign treaty to discover it here.
  if (reportedDiplomacy(state, viewer).some(report =>
    report.kind === 'agreement' && report.status === 'active' &&
    SUBJECT_TYPES.includes(report.type) &&
    report.parties[1] === owner && !report.parties.includes(viewer)
  )) return '#9673b6';
  return '#65756d';
}
