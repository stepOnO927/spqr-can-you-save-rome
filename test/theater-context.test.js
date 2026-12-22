import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {proposeAgreement} from '../agreements.js?v=world-main-merge-1';
import {theaterContext,renderTheaterContext} from '../map-lab/theater-context.js';

test('theater panel uses the real route graph and distinguishes land, sea, war and scoped passage',()=>{
 const s=newGame('caesar');
 const italy=theaterContext(s,'caesar','italiaN');
 assert.deepEqual(italy.routes.map(row=>row.id).sort(),['cisalpine','picenum','roma']);
 assert.equal(italy.routes.find(row=>row.id==='cisalpine').access.kind,'own');
 assert.equal(italy.routes.find(row=>row.id==='roma').access.kind,'war');
 assert.equal(theaterContext(s,'caesar','sicilia').routes.find(row=>row.id==='africa').kind,'sea');
 s.relations['caesar:egypt']=70;
 assert.equal(proposeAgreement(s,'caesar','egypt','military_access',{access:{permittedParty:'caesar',permittedTerritories:['egyptUpper']}}).ok,true);
 const egypt=theaterContext(upgradeSave(structuredClone(s)),'caesar','egypt');
 assert.equal(egypt.routes.find(row=>row.id==='egyptUpper').access.kind,'limited');
 assert.match(renderTheaterContext({state:s,viewer:'caesar',theaterId:'egypt',language:'en'}),/Theater-scoped passage/);
});

test('missing and stale reports do not reveal a foreign controller, hidden local site or secret organization',()=>{
 const a=newGame('caesar'),b=structuredClone(a);
 for(const s of [a,b]){delete s.controlKnowledge.caesar.media;delete s.localDiscovery.caesar.ariminum}
 b.regions.find(row=>row.id==='media').owner='egypt';
 b.regions.find(row=>row.id==='italiaN').localEntities.find(entity=>entity.id==='ariminum').name=['Secret name','秘密名称'];
 b.world.diplomaticKnowledge.caesar={};
 (b.coalitions||=[]).push({id:'secret:test',name:'Hidden League',status:'active',parties:['parthia','egypt']});
 const media=state=>theaterContext(state,'caesar','parthia').routes.find(row=>row.id==='media');
 assert.deepEqual(media(a),media(b));
 assert.equal(media(b).access.kind,'unknown');
 assert.equal(renderTheaterContext({state:b,viewer:'caesar',theaterId:'italiaN'}).includes('Secret name'),false);
 assert.equal(renderTheaterContext({state:b,viewer:'caesar',theaterId:'parthia'}).includes('Hidden League'),false);
});

test('subject status is known from own treaty or a dated report, and conflicting foreign reports remain uncertain',()=>{
 const s=newGame('senate');s.factions.senate.treasury=100;
 assert.equal(proposeAgreement(s,'senate','egypt','protectorate',{priorConsent:true}).ok,true);
 assert.equal(theaterContext(s,'senate','egypt').subject.kind,'your_subject');
 assert.equal(theaterContext(s,'egypt','egypt').subject.kind,'own_suzerain');
 assert.equal(theaterContext(s,'parthia','egypt').subject,null);
 s.world.diplomaticKnowledge.parthia||={};
 s.world.diplomaticKnowledge.parthia.report1={id:'report1',kind:'agreement',status:'active',type:'protectorate',parties:['senate','egypt'],year:s.year,month:s.month};
 assert.match(renderTheaterContext({state:s,viewer:'parthia',theaterId:'egypt'}),/Reported subject of Senate/);
 s.world.diplomaticKnowledge.parthia.report2={id:'report2',kind:'agreement',status:'active',type:'protectorate',parties:['armenia','egypt'],year:s.year,month:s.month};
 assert.equal(theaterContext(s,'parthia','egypt').subject.kind,'disputed');
 assert.match(renderTheaterContext({state:s,viewer:'parthia',theaterId:'egypt',language:'zh'}),/宗属报告相互矛盾/);
});

test('known local places and dated organization membership appear without opening their private records',()=>{
 const s=newGame('caesar');
 assert.ok(theaterContext(s,'caesar','narbo').sites.some(site=>site.id==='massilia'));
 s.world.diplomaticKnowledge.caesar||={};
 s.world.diplomaticKnowledge.caesar['reported:league']={id:'reported:league',kind:'coalition',name:'Reported Mediterranean League',status:'active',parties:['egypt','numidia'],leader:'egypt',year:s.year,month:s.month};
 const panel=renderTheaterContext({state:s,viewer:'caesar',theaterId:'egypt'});
 assert.match(panel,/Reported Mediterranean League \(reported/);
 assert.doesNotMatch(panel,/financialCommitments|cohesion|charter/);
});
