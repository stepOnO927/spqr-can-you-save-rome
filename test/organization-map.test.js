import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,estimatedStrength,upgradeSave} from '../engine.js?v=world-main-merge-1';
import {formCoalition,renameCoalition,leaveCoalition} from '../coalitions.js?v=world-main-merge-1';
import {knownOrganizations,organizationMapColor,organizationsForOwner,organizationFootprint,organizationName} from '../map-lab/organization-map.js';
import {observeDiplomacy} from '../diplomatic-knowledge.js?v=world-main-merge-1';
import {knownTreatyDocuments,treatyDocument} from '../treaty-observation.js?v=treaty-observation-1';

test('the organization chooser keeps full custom names and translates local records',()=>{
 assert.equal(organizationName({name:'Jupiter Coalition'},'en'),'Jupiter Coalition');
 assert.equal(organizationName({name:'朱庇特联军'},'zh'),'朱庇特联军');
 assert.equal(organizationName({name:['Regional league','地方同盟']},'zh'),'地方同盟');
 assert.equal(organizationName({id:'coalition:4'},'en'),'coalition:4');
});

test('a shared outline has separate member sites and a reported seat, never a live foreign headquarters',()=>{
 const {s,c}=joined(),copy=structuredClone(s.regions);
 const rec=knownOrganizations(s,'caesar').find(x=>x.id===c.id);
 const sites=organizationFootprint(s,'caesar',rec);
 assert.deepEqual(sites.filter(x=>x.coordinator).map(x=>x.theater),['cisalpine']);
 assert.ok(!sites.some(x=>x.theater==='roma'));
 assert.deepEqual(s.regions,copy);
 const report={...rec,leader:'egypt',own:false};
 const read=()=>organizationFootprint(s,'armenia',report);
 const before=read();
 assert.deepEqual(before.filter(x=>x.coordinator).map(x=>x.theater),['egypt']);
 s.regions.find(r=>r.id==='egypt').owner='senate';
 assert.deepEqual(read(),before);
 s.controlKnowledge.armenia.egypt.owner='senate';
 assert.ok(!read().some(x=>x.coordinator||x.theater==='egypt'));
 assert.ok(read().some(x=>x.theater==='egyptUpper'));
 assert.deepEqual(organizationFootprint(s,'caesar',{...rec,status:'ended'}),[]);
});

test('the Han and Southern Route theaters gain reported pins without a guessed historical polygon',()=>{
 const s=newGame('han',{eurasia:true,seed:13});
 const rec={parties:['han','yutian','shache'],leader:'han',status:'active',type:'commercial'};
 const sites=organizationFootprint(s,'han',rec);
 assert.deepEqual(sites.filter(x=>x.coordinator).map(x=>x.theater),['hanGuanzhong']);
 for(const id of ['hanHexi','hanShu','hanHenan','shache','yutian'])assert.ok(sites.some(x=>x.theater===id),id);
 assert.ok(!sites.some(x=>x.theater==='qiemo'));
});

test('a local defense league groups reported courts without coloring or inspecting the host',()=>{
 const s=newGame('caesar');
 const data={type:'local_defensive',leader:'a',parties:['a','b','c','d'],memberTheaters:{a:'syria',b:'syria',c:'armenia',d:'absent'},status:'active',month:1,year:-49};
 const sites=organizationFootprint(s,'caesar',data);
 assert.equal(sites.length,2);
 assert.deepEqual(sites[0].parties,['a','b']);
 assert.equal(sites[0].coordinator,true);
 assert.equal(organizationMapColor(['senate'],data),'#65756d');
 assert.deepEqual(organizationFootprint(s,'caesar',{...data,memberTheaters:undefined}),[]);
});

test('frontier observers identify charter types without gaining access to private accounts',()=>{
 for(const [kind,zh] of Object.entries({offensive:'进攻联军',federal:'外交联邦',confederal:'邦联',political:'政治联盟',defensive:'防御联盟'})){
  const s=newGame('caesar');
  s.coalitions=[{id:'coalition:1',kind,name:'Three courts',status:'active',parties:['egypt','numidia','senate'],leader:'egypt',target:'parthia',expiresAt:s.year*12+s.month+10,cohesion:38,contributions:{}}];
  observeDiplomacy(s);
  const report=knownOrganizations(s,'caesar').find(o=>o.id==='coalition:1');
  assert.equal(report.type,kind);assert.equal(report.cohesion,undefined);assert.equal(report.contributions,undefined);
  assert.ok(s.log.some(e=>e.zh.includes(zh)),kind);
  s.coalitions[0].name='Classified';s.coalitions[0].leader='numidia';
  const old=knownOrganizations(s,'caesar').find(o=>o.id==='coalition:1');
  assert.equal(old.name,'Three courts');assert.equal(old.leader,'egypt');
 }
});

test('an undelivered organization or local report cannot create pins',()=>{
 const s=newGame('caesar');
 const record={id:'coalition:9',kind:'coalition',parties:['egypt','numidia'],status:'active',year:s.year,month:s.month,receivedMonth:s.month+1,receivedYear:s.year};
 s.world.diplomaticKnowledge.caesar={pending:record};
 s.world.localLeagueKnowledge={caesar:{pending:{...record,id:'local-league:9',type:'local_defensive'}}};
 assert.deepEqual(knownOrganizations(s,'caesar'),[]);
 s.month++;
 assert.equal(knownOrganizations(s,'caesar').length,2);
});

function joined(){
 const s=newGame('caesar');
 s.relations['caesar:egypt']=40;s.relations['caesar:numidia']=40;
 s.relations['egypt:senate']=-30;s.relations['numidia:senate']=-30;
 const result=formCoalition(s,'caesar',['egypt','numidia'],'senate',estimatedStrength);
 assert.ok(result.ok,JSON.stringify(result));
 return {s,c:result.coalition};
}

test('organizations retain a charter, member sovereignty and a player chosen name across saves',()=>{
 const {s,c}=joined(),before=s.regions.map(r=>r.owner);
 assert.deepEqual(c.foundingMembers,['caesar','egypt','numidia']);
 assert.equal(c.charter.decision,'independent_members');
 assert.equal(renameCoalition(s,c.id,'egypt','Other name').reason,'authority');
 assert.equal(renameCoalition(s,c.id,'caesar',' <unsafe> ').reason,'name');
 assert.ok(renameCoalition(s,c.id,'caesar','League of the Eagle').ok);
 assert.deepEqual(s.regions.map(r=>r.owner),before);
 const saved=upgradeSave(JSON.parse(JSON.stringify(s)));
 assert.equal(saved.coalitions[0].name,'League of the Eagle');
 assert.equal(knownOrganizations(saved,'caesar')[0].name,'League of the Eagle');
});
test('an offensive charter remains distinct in the organization atlas after a save',()=>{
 const s=newGame('caesar');s.relations['caesar:egypt']=40;s.relations['caesar:numidia']=40;
 const result=formCoalition(s,'caesar',['egypt','numidia'],'senate',estimatedStrength,{kind:'offensive',priorConsent:true,consentingLeader:true});
 assert.ok(result.ok,JSON.stringify(result));
 const saved=upgradeSave(structuredClone(s)),record=knownOrganizations(saved,'caesar')[0];
 assert.equal(record.type,'offensive');assert.equal(record.charter.purpose,'coordinate_campaign');
 assert.equal(treatyDocument(saved.coalitions[0],'coalition').type,'offensive');
 assert.equal(knownTreatyDocuments(saved,'caesar','coalition')[0].type,'offensive');
 assert.deepEqual(record.parties,['caesar','egypt','numidia']);
 const oldPreview=structuredClone(s);oldPreview.world.diplomaticKnowledge.caesar[result.coalition.id].type='defensive';
 oldPreview.world.diplomaticKnowledge.armenia||={};oldPreview.world.diplomaticKnowledge.armenia[result.coalition.id]={id:result.coalition.id,kind:'coalition',type:'defensive',status:'active',parties:['caesar','egypt','numidia'],year:s.year,month:s.month,participantCopy:false};
 const migrated=upgradeSave(oldPreview);assert.equal(knownTreatyDocuments(migrated,'caesar','coalition')[0].type,'offensive');
 assert.equal(migrated.world.diplomaticKnowledge.armenia[result.coalition.id].type,'defensive');
});

test('third party map uses only a dated report and respects the selected organization',()=>{
 const {s,c}=joined();
 assert.deepEqual(knownOrganizations(s,'armenia'),[]);
 assert.equal(organizationMapColor(['egypt'],null),'#65756d');
 s.world.diplomaticKnowledge.armenia||={};
 s.world.diplomaticKnowledge.armenia[c.id]={id:c.id,kind:'coalition',name:'Reported League',status:'active',parties:['egypt','numidia'],leader:'egypt',target:'senate',year:s.year,month:s.month};
 const report=knownOrganizations(s,'armenia')[0];
 assert.equal(report.name,'Reported League');
 assert.deepEqual(report.parties,['egypt','numidia']);
 assert.equal(report.cohesion,undefined);
 assert.equal(organizationMapColor(['egypt'],report),'#9673b6');
 assert.equal(organizationMapColor(['caesar'],report),'#65756d');
 assert.equal(organizationMapColor(['egypt','numidia'],report),'#b39757');
 assert.deepEqual(organizationsForOwner([report],'egypt'),[report]);
 assert.deepEqual(organizationsForOwner([report],'caesar'),[]);
});

test('old coalition saves gain charter fields; departure removes active membership',()=>{
 const {s,c}=joined();
 delete c.name;delete c.kind;delete c.charter;delete c.foundingMembers;
 const restored=upgradeSave(JSON.parse(JSON.stringify(s))),organization=restored.coalitions[0];
 assert.equal(organization.name,'Defensive Coalition 1');
 assert.deepEqual(organization.foundingMembers,['caesar','egypt','numidia']);
 observeDiplomacy(restored);
 assert.ok(leaveCoalition(restored,organization.id,'egypt').ok);
 assert.deepEqual(knownOrganizations(restored,'caesar').filter(x=>x.status==='active'),[]);
});
