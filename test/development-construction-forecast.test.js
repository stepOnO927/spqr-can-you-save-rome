import test from 'node:test';
import assert from 'node:assert/strict';
import {newGrandGame,nationalBudget} from '../engine.js';
import {constructionPanel} from '../development-ui.js';

test('a second Egyptian irrigation project exposes the resulting deficit before spending',()=>{
 const state=newGrandGame('egypt');
 // Retain the tight payroll scenario after the home-domain rebalance.
 state.armies.find(a=>a.owner==="egypt").men+=1100;
 state.regions.find(region=>region.id==='t111').buildings.push('irrigation');
 state.factions.egypt.treasury=30;
 const site=state.regions.find(region=>region.id==='t112');
 assert.equal(nationalBudget(state,'egypt').projectedNet,0);
 const before=JSON.stringify(state);
 const en=constructionPanel(state,'en',site);
 const zh=constructionPanel(state,'zh',site);
 assert.match(en,/If complete today, projected treasury \/ month: 0 → -1¤ · After the construction fee, about 8 months until funds run out/);
 assert.match(zh,/若今日建成，预计国库 \/ 月: 0 → -1¤ · 扣除建造费后，按此收支约 8个月后国库耗尽/);
 assert.equal(JSON.stringify(state),before,'inspecting either forecast must not build or spend');
});

test('a completed workshop forecast reflects the actual national monthly budget rule',()=>{
 const state=newGrandGame('parthia');
 state.development.parthia.knownMaterial.push('craft-workshops');
 const site=state.regions.find(region=>region.id==='parthia');
 const current=nationalBudget(state,'parthia').projectedNet;
 const before=JSON.stringify(state);
 const html=constructionPanel(state,'en',site);
 site.buildings.push('workshop');
 const built=nationalBudget(state,'parthia').projectedNet;
 site.buildings.pop();
 const signed=value=>`${value>0?'+':''}${value}`;
 assert.ok(html.includes(`If complete today, projected treasury / month: ${signed(current)} → ${signed(built)}¤`));
 assert.equal(JSON.stringify(state),before,'the forecast must leave the province and treasury untouched');
});
