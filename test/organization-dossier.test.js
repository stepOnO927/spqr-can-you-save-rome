import test from 'node:test';
import assert from 'node:assert/strict';
import {leagueDossierRows,coalitionDossierRows,organizationDiplomacyRows} from '../map-lab/organization-dossier.js';
import {newGame,estimatedStrength,upgradeSave} from '../engine.js';
import {formCoalition} from '../coalitions.js';
import {rememberTreatyCopy} from '../treaty-observation.js';
import {visiblePoliticalLinks,visibleForeignPoliticalLinks} from '../map-lab/social-network.js';

const league={type:'commercial',status:'active',parties:['caesar','egypt','numidia'],foundingMembers:['caesar','egypt','armenia'],start:{year:-49,month:1},expiresAt:-46*12+1,
 charter:{purpose:'mutual_food_and_goods_trade',admission:'unanimous_member_vote_and_invitee_consent',expulsion:'two_thirds_member_vote',withdrawal:'any_member',dissolution:'two_thirds_member_vote_or_term',leadership:'member_majority',militaryObligations:'none',diplomaticObligations:'none',trade:'mutual_market_access_and_quarterly_surplus_transfer'},
 requirements:{contact:true,peace:true,treasury:3},goals:['balance_member_food_supply'],financialCommitments:{caesar:7,egypt:3,numidia:4},duesArrears:{caesar:0,egypt:2,numidia:0},disagreements:[{kind:'unpaid_dues',member:'egypt',year:-49,month:4}]};
const rows=(viewer,language='en')=>leagueDossierRows(league,viewer,language,id=>id.toUpperCase(),(month,year)=>`${month}/${year}`,(index)=>String(index));

test('member dossier shows the saved charter and current arrears without rewriting founding membership',()=>{
 const entries=rows('caesar'),value=label=>entries.find(row=>row.label===label)?.value;
 assert.equal(value('Founding courts'),'CAESAR, EGYPT, ARMENIA');
 assert.match(value('Membership requirements'),/entry treasury at least 3¤/);
 assert.match(value('Trade obligation'),/finite quarterly cargo/);
 assert.match(value('Member payments and arrears'),/EGYPT 3¤ \(arrears 2¤\)/);
 assert.match(value('Recent disagreements'),/Unpaid dues · EGYPT · 4\/-49/);
 assert.equal(value('Military obligation'),'None');
});

test('nonmembers and ended leagues cannot read internal charter or accounts',()=>{
 assert.equal(rows('parthia'),null);
 assert.equal(leagueDossierRows({...league,status:'dissolved'},'caesar','en',id=>id,()=>'',()=>''),null);
 assert.match(rows('egypt','zh').find(row=>row.label==='成员缴费与欠费').value,/欠缴 2¤/);
});

test('an early save with missing founding and account records is not described as a fresh foundation or a zero balance',()=>{
 const old={...league,start:undefined,foundingMembers:undefined,financialCommitments:undefined,duesArrears:undefined,requirements:undefined,goals:undefined};
 const entries=leagueDossierRows(old,'caesar','en',id=>id,(month,year)=>`${month}/${year}`,String),value=label=>entries.find(row=>row.label===label)?.value;
 assert.equal(value('Founded'),'not recorded');
 assert.equal(value('Founding courts'),'not recorded');
 assert.equal(value('Shared goals'),'not recorded');
 assert.equal(value('Membership requirements'),'not recorded');
 assert.match(value('Member payments and arrears'),/CAESAR|caesar/);
 assert.match(value('Member payments and arrears'),/not recorded \(arrears not recorded\)/);
});

test('a coalition member can inspect the real charter, founding courts, dues and disagreements after save reload',()=>{
 const state=newGame('caesar');state.wars=[];
 for(const [a,b] of [['caesar','egypt'],['caesar','numidia'],['egypt','numidia']])state.relations[[a,b].sort().join(':')]=40;
 for(const id of ['caesar','egypt','numidia'])state.relations[[id,'senate'].sort().join(':')]=-35;
 const formed=formCoalition(state,'caesar',['egypt','numidia'],'senate',estimatedStrength,{kind:'confederal',name:'Three Courts Concord',priorConsent:true,consentingLeader:true});
 assert.equal(formed.ok,true);
 const coalition=formed.coalition;coalition.contributions.egypt.paid=3;coalition.disagreements=['rival_members'];
 const describe=(record,viewer='caesar',language='en')=>coalitionDossierRows(record,viewer,language,id=>id.toUpperCase(),(month,year)=>`${month}/${year}`,String);
 const rows=describe(coalition),value=label=>rows.find(row=>row.label===label)?.value;
 assert.equal(value('Founding courts'),'CAESAR, EGYPT, NUMIDIA');
 assert.match(value('Membership requirements'),/at most 5 members.*entry treasury at least 5¤.*member consent required/);
 assert.equal(value('Military obligation'),'None');
 assert.equal(value('Diplomatic obligation'),'Diplomatic position by member majority');
 assert.equal(value('Admission'),'Invitation and consent');
 assert.equal(value('Contribution changes'),'Member-majority vote');
 assert.equal(value('Decision rule'),'Members govern independently');
 assert.equal(value('Common fund'),'Quarterly member levy and council grants');
 assert.equal(value('Quarterly dues'),'1¤ per member per quarter');
 assert.match(value('Member pledges and contributions'),/EGYPT: Diplomatic pledge · paid 3¤ · supplies delivered 0/);
 assert.equal(value('Recent disagreements'),'Rival members');
 assert.equal(value('Cohesion'),'70/100');
 assert.equal(describe(coalition,'parthia'),null,'an outsider must not read participant charter details');
 assert.equal(describe({...coalition,status:'dissolved'}),null);
 const saved=upgradeSave(structuredClone(state));
 assert.notEqual(saved.coalitions[0].foundingMembersInferred,true);
 assert.deepEqual(describe(saved.coalitions[0]),rows);
 assert.equal(describe(coalition,'caesar','zh').find(row=>row.label==='近期分歧').value,'成员竞争');
 const federal={...coalition,kind:'federal',charter:{...coalition.charter,externalPolicy:'binding_two_thirds_council_position'}};
 assert.equal(describe(federal).find(row=>row.label==='External policy').value,'Two-thirds council position binds members');
});

test('legacy coalition upgrade retains a usable member list without presenting it as known founders',()=>{
 const state=newGame('caesar');state.wars=[];
 for(const [a,b] of [['caesar','egypt'],['caesar','numidia'],['egypt','numidia']])state.relations[[a,b].sort().join(':')]=40;
 const formed=formCoalition(state,'caesar',['egypt','numidia'],'senate',estimatedStrength,{kind:'confederal',name:'Old Concord',priorConsent:true,consentingLeader:true});
 assert.equal(formed.ok,true);
 delete state.coalitions[0].foundingMembers;
 const loaded=upgradeSave(structuredClone(state)),coalition=loaded.coalitions[0];
 assert.deepEqual(coalition.foundingMembers,['caesar','egypt','numidia'],'old coalition rules still have a usable list');
 assert.equal(coalition.foundingMembersInferred,true);
 const describe=record=>coalitionDossierRows(record,'caesar','en',id=>id,(month,year)=>`${month}/${year}`,String);
 assert.equal(describe(coalition).find(row=>row.label==='Founding courts').value,'not recorded');
 assert.equal(describe(upgradeSave(structuredClone(loaded)).coalitions[0]).find(row=>row.label==='Founding courts').value,'not recorded');
});

test('an incomplete coalition record is described as unknown rather than as a new foundation or zero paid dues',()=>{
 const early={status:'active',parties:['caesar','egypt'],charter:{},contributions:{caesar:{policy:'diplomacy'}}};
 const rows=coalitionDossierRows(early,'caesar','en',id=>id,(month,year)=>`${month}/${year}`,String),value=label=>rows.find(row=>row.label===label)?.value;
 assert.equal(value('Founded'),'not recorded');
 assert.equal(value('Founding courts'),'not recorded');
 assert.equal(value('Membership requirements'),'not recorded');
 assert.match(value('Member pledges and contributions'),/paid not recorded¤/);
});

test('organization diplomacy shows only held papers and delivered dated member reports',()=>{
 const state=newGame('caesar'),organization={id:'coalition:fixture',parties:['caesar','egypt','numidia']};
 rememberTreatyCopy(state,{id:'trade:fixture',kind:'agreement',type:'trade',parties:['caesar','egypt'],status:'active'},['caesar']);
 state.world.diplomaticKnowledge.caesar['foreign:fixture']={id:'foreign:fixture',kind:'agreement',type:'non_aggression',parties:['egypt','numidia'],status:'ended',year:state.year,month:state.month,source:'frontier'};
 state.world.diplomaticKnowledge.caesar['future:fixture']={id:'future:fixture',kind:'war',type:'war',parties:['egypt','parthia'],status:'active',year:state.year+1,month:state.month,source:'frontier'};
 state.agreements.push({id:'hidden:fixture',type:'trade',parties:['egypt','armenia'],status:'active',expiresAt:state.year*12+state.month+12});
 const rows=organizationDiplomacyRows(organization,visiblePoliticalLinks(state),visibleForeignPoliticalLinks(state),'en',id=>id.toUpperCase(),(month,year)=>`${month}/${year}`);
 assert.ok(rows.some(row=>row.label==='Trade agreement'&&/CAESAR ↔ EGYPT · active signed copy held/.test(row.value)));
 assert.ok(rows.some(row=>row.label==='Non-aggression agreement'&&/EGYPT ↔ NUMIDIA · reported ended · .*may be stale/.test(row.value)));
 assert.ok(!rows.some(row=>/PARTHIA|ARMENIA/.test(row.value)),'future reports and unreported live treaties remain hidden');
 assert.deepEqual(organizationDiplomacyRows(organization,visiblePoliticalLinks(upgradeSave(structuredClone(state))),visibleForeignPoliticalLinks(upgradeSave(structuredClone(state))),'en',id=>id.toUpperCase(),(month,year)=>`${month}/${year}`),rows);
});
