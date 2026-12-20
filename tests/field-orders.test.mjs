import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const draft=app.slice(app.indexOf('let column=[]'),app.indexOf('\n}',app.indexOf('function issueColumn(){'))+2);
function fixture(){
 const state={player:'rome',factions:{rome:{treasury:12,food:16}},armies:['A','B','C'].map(id=>({id,owner:'rome',men:1500,region:'port',name:[id]}))};
 const sent=[];
 const ui=Function('state','sent',draft+`
 let ordering=true,selectedArmy='A',selectedRegion='port',panelOpen=false,tab='map';
 const army=(s,id)=>s.armies.find(b=>b.id===id),ownArmies=()=>state.armies;
 const lang='en',fmt=String,esc=String,n=x=>x[0],t=x=>x,region=(s,id)=>({name:[id]});
 const flash=()=>{},marchReason=x=>x,recordExperience=()=>{},analytics={track:()=>{}};
 const adjacent=()=>[{to:'east'},{to:'closed'}];
 const previewMarch=(s,id,to)=>to==='east'?{ok:true,months:id==='A'?1:3,sea:true,seaCost:6,frontierCost:{treasury:0,food:8},provisionCost:4}:{ok:false,reason:'peace'};
 const moveArmy=(s,id,to)=>{sent.push([id,to]);return {ok:true}};
 column=['A','B'];destination='east';draftState=state;
 return {quote:()=>columnQuote(destination),routes:()=>routesFor(state.armies[0]),dock:()=>marchDock(state.armies[0],[{id:'east',name:['East']}]),issueColumn};
 `)(state,sent);
 return {state,sent,...ui};
}
test('preview accounts for reserves, staggered arrival and closed borders',()=>{
 const f=fixture();
 assert.deepEqual(f.routes(),['east']);
 assert.deepEqual(f.quote(),{ok:true,gold:12,food:16,months:3,first:1,men:3000,rations:8});
 assert.match(f.dock(),/Stay 1500/);
 assert.deepEqual(f.sent,[]);
 f.issueColumn();f.issueColumn();
 assert.deepEqual(f.sent,[['A','east'],['B','east']]);
});
for(const [key,value] of [['treasury',11],['food',15]])test('combined '+key+' cost blocks all departures',()=>{
 const f=fixture();f.state.factions.rome[key]=value;
 assert.deepEqual(f.routes(),[]);f.issueColumn();assert.deepEqual(f.sent,[]);
});
for(const change of [{owner:'enemy'},{move:{}},{region:'away'},{reorg:true},{siege:{}},{men:0}])test('stale order '+JSON.stringify(change),()=>{
 const f=fixture();Object.assign(f.state.armies[1],change);f.issueColumn();assert.deepEqual(f.sent,[]);
});
