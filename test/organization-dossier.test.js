import test from 'node:test';
import assert from 'node:assert/strict';
import {leagueDossierRows} from '../map-lab/organization-dossier.js';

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
