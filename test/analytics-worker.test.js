import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../analytics-worker/worker.js';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';

const allow=()=>({limit:async()=>({success:true})});
const env={ADMIN_TOKEN:'private-test-token',SESSION_GLOBAL_LIMIT:allow(),SESSION_ID_LIMIT:allow()};
test('private dashboard refuses unauthenticated reads',async()=>{
 const response=await worker.fetch(new Request('https://worker.example/admin'),env);
 assert.equal(response.status,401);
 assert.equal(response.headers.get('Cache-Control'),'no-store');
});

test('receiver rejects foreign origins and malformed events before writing',async()=>{
 const foreign=await worker.fetch(new Request('https://worker.example/api/session',{method:'POST',headers:{Origin:'https://foreign.example','Content-Type':'application/json'},body:'{}'}),env);
 assert.equal(foreign.status,403);
 const malformed=await worker.fetch(new Request('https://worker.example/api/session',{method:'POST',headers:{Origin:'https://stepono927.github.io','Content-Type':'application/json'},body:JSON.stringify({sessionId:'not-a-uuid'})}),env);
 assert.equal(malformed.status,400);
});

test('receiver accepts only the approved GitHub Pages and Cloudflare Pages game origins',async()=>{
 for(const origin of [
  'https://stepono927.github.io',
  'https://spqr-can-you-save-rome.pages.dev',
  'https://codex-world-kings-clean-revi.spqr-can-you-save-rome.pages.dev'
 ]){
  const preflight=await worker.fetch(new Request('https://worker.example/api/session',{method:'OPTIONS',headers:{Origin:origin}}),env);
  assert.equal(preflight.status,204,origin);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),origin);
  const post=await worker.fetch(new Request('https://worker.example/api/session',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}'}),env);
  assert.equal(post.status,400,origin);
  assert.equal(post.headers.get('Access-Control-Allow-Origin'),origin);
 }
 for(const origin of ['https://foreign.example','https://evil.spqr-can-you-save-rome.pages.dev','http://spqr-can-you-save-rome.pages.dev']){
  const preflight=await worker.fetch(new Request('https://worker.example/api/session',{method:'OPTIONS',headers:{Origin:origin}}),env);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),null,origin);
  const post=await worker.fetch(new Request('https://worker.example/api/session',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}'}),env);
  assert.equal(post.status,403,origin);
 }
});

function memoryDatabase(){
 const sqlite=new DatabaseSync(':memory:');
 sqlite.exec(readFileSync(new URL('../analytics-worker/schema.sql',import.meta.url),'utf8'));
 const DB={
  prepare(sql){
   const statement=sqlite.prepare(sql);
   return {bind(...values){
    return {
     first:async()=>statement.get(...values)??null,
     all:async()=>({results:statement.all(...values)}),
     run:async()=>({success:true,meta:{changes:statement.run(...values).changes},results:[]})
    };
   }};
  },
  batch:async statements=>{
   sqlite.exec('BEGIN');
   try{
    const results=[];
    for(const statement of statements)results.push(await statement.run());
    sqlite.exec('COMMIT');
    return results;
   }catch(error){
    sqlite.exec('ROLLBACK');
    throw error;
   }
  }
 };
 return {sqlite,env:{DB,ADMIN_TOKEN:'private-test-token',SESSION_GLOBAL_LIMIT:allow(),SESSION_ID_LIMIT:allow()}};
}

function sessionRequest(data){
 return new Request('https://worker.example/api/session',{
  method:'POST',
  headers:{Origin:'https://stepono927.github.io','Content-Type':'application/json'},
  body:JSON.stringify(data)
 });
}

test('later checkpoints update version and campaign context in the real SQL schema',async t=>{
 const {sqlite,env}=memoryDatabase();
 t.after(()=>sqlite.close());
 const sessionId=randomUUID();
 const first={
  sessionId,sequence:1,channel:'production',releaseVersion:'unversioned',
  context:{campaign:'',civilization:'',difficulty:''},
  totals:{pageMs:0,foregroundMs:0,activeMs:0,actions:0},
  gameStarted:false,tutorialCompleted:false,turns:0,events:[]
 };
 assert.equal((await worker.fetch(sessionRequest(first),env)).status,200);
 sqlite.prepare('UPDATE sessions SET first_seen=?,last_seen=? WHERE id=?').run(Date.now()-150000,Date.now()-2000,sessionId);
 const later={
  ...first,sequence:2,releaseVersion:'0.1.0-beta.200',
  context:{campaign:'roman',civilization:'caesar',difficulty:'standard'},
  totals:{pageMs:140000,foregroundMs:130000,activeMs:125000,actions:12},
  gameStarted:true,tutorialCompleted:true,turns:4,
  events:[{name:'game_start',params:{campaign:'roman',civilization:'caesar',difficulty:'standard'}}]
 };
 assert.equal((await worker.fetch(sessionRequest(later),env)).status,200);
 const row=sqlite.prepare('SELECT * FROM sessions WHERE id=?').get(sessionId);
 assert.equal(row.channel,'production');
 assert.equal(row.version,'0.1.0-beta.200');
 assert.equal(row.campaign,'roman');
 assert.equal(row.civilization,'caesar');
 assert.equal(row.difficulty,'standard');
 assert.equal(row.active_ms,125000);
 assert.equal(row.game_started,1);
 assert.equal(row.tutorial_completed,1);
 assert.equal(row.turns,4);
 assert.equal(row.classification,'engaged_gameplay_session');
 assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM events WHERE session_id=?').get(sessionId).count,1);
 const dashboard=await worker.fetch(new Request('https://worker.example/admin/summary',{headers:{Authorization:'Bearer private-test-token'}}),env);
 assert.equal(dashboard.status,200);
 const report=await dashboard.json();
 assert.equal(report.versions[0].version,'0.1.0-beta.200');
 assert.equal(report.civilizations[0].civilization,'caesar');
 assert.equal(report.difficulties[0].difficulty,'standard');
 assert.equal(report.recent[0].campaign,'roman');
 const html=await worker.fetch(new Request('https://worker.example/admin',{headers:{Authorization:'Bearer private-test-token'}}),env);
 const page=await html.text();
 assert.match(page,/Recent anonymous sessions/);
 assert.match(page,/Selected civilizations/);
 assert.doesNotMatch(page,/<h2>Countries<\/h2>/);
 assert.equal((await worker.fetch(sessionRequest({...later,sequence:3,channel:'staging'}),env)).status,409);
 assert.equal(sqlite.prepare('SELECT channel FROM sessions WHERE id=?').get(sessionId).channel,'production');
});

test('menu activity is not counted as engaged gameplay until a campaign starts',async t=>{
 const {sqlite,env}=memoryDatabase();
 t.after(()=>sqlite.close());
 const sessionId=randomUUID();
 const base={
  sessionId,sequence:1,channel:'production',releaseVersion:'0.1.0',
  context:{campaign:'',civilization:'',difficulty:''},
  totals:{pageMs:0,foregroundMs:0,activeMs:0,actions:0},
  gameStarted:false,tutorialCompleted:false,turns:0,events:[]
 };
 assert.equal((await worker.fetch(sessionRequest(base),env)).status,200);
 sqlite.prepare('UPDATE sessions SET first_seen=? WHERE id=?').run(Date.now()-150000,sessionId);
 const menu={...base,sequence:2,totals:{pageMs:140000,foregroundMs:135000,activeMs:125000,actions:5}};
 assert.equal((await worker.fetch(sessionRequest(menu),env)).status,200);
 assert.equal(sqlite.prepare('SELECT classification FROM sessions WHERE id=?').get(sessionId).classification,'unknown');
 const auth={Authorization:'Bearer private-test-token'};
 const summary=async()=> (await worker.fetch(new Request('https://worker.example/admin/summary',{headers:auth}),env)).json();
 assert.equal((await summary()).totals.engaged,0);
 assert.equal((await summary()).totals.no_gameplay,1);
 const started={...menu,sequence:3,gameStarted:true,events:[{name:'game_start',params:{campaign:'roman'}}]};
 assert.equal((await worker.fetch(sessionRequest(started),env)).status,200);
 assert.equal(sqlite.prepare('SELECT classification FROM sessions WHERE id=?').get(sessionId).classification,'engaged_gameplay_session');
 assert.equal((await summary()).totals.engaged,1);
});

test('receiver rejects oversized JSON even without a trusted content length',async()=>{
 const {sqlite,env}=memoryDatabase();
 try{
  const response=await worker.fetch(sessionRequest({padding:'x'.repeat(9000)}),env);
  assert.equal(response.status,413);
  assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM sessions').get().count,0);
 }finally{sqlite.close()}
});

test('receiver stops an oversized streamed body without a content length',async()=>{
 const {sqlite,env}=memoryDatabase();
 try{
  let pulls=0;
  const stream=new ReadableStream({
   pull(controller){
    pulls++;
    controller.enqueue(new Uint8Array(9000));
    if(pulls>=100)controller.close();
   }
  });
  const request=new Request('https://worker.example/api/session',{
   method:'POST',
   headers:{Origin:'https://stepono927.github.io','Content-Type':'application/json'},
   body:stream,
   duplex:'half'
  });
  const response=await worker.fetch(request,env);
  assert.equal(response.status,413);
  assert.ok(pulls<100,'receiver consumed the entire oversized stream');
  assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM sessions').get().count,0);
 }finally{sqlite.close()}
});

test('receiver rejects non-boolean session status flags',async t=>{
 const {sqlite,env}=memoryDatabase();
 t.after(()=>sqlite.close());
 const base={sessionId:randomUUID(),sequence:1,channel:'production',releaseVersion:'0.1.0',context:{},totals:{pageMs:0,foregroundMs:0,activeMs:0,actions:0},turns:0,events:[]};
 for(const key of ['gameStarted','tutorialCompleted','ended']){
  const response=await worker.fetch(sessionRequest({...base,[key]:'false'}),env);
  assert.equal(response.status,400,key);
  assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM sessions').get().count,0,key);
 }
 assert.equal((await worker.fetch(sessionRequest({...base,gameStarted:false,tutorialCompleted:false,ended:false}),env)).status,200);
});

test('rate limits reject collection before any D1 write',async t=>{
 const {sqlite,env}=memoryDatabase();
 t.after(()=>sqlite.close());
 const payload={sessionId:randomUUID(),sequence:1,channel:'production',releaseVersion:'0.1.0',context:{},totals:{pageMs:0,foregroundMs:0,activeMs:0,actions:0},turns:0,events:[]};
 env.SESSION_GLOBAL_LIMIT={limit:async()=>({success:false})};
 const shared=await worker.fetch(sessionRequest(payload),env);
 assert.equal(shared.status,429);
 assert.equal(shared.headers.get('Retry-After'),'60');
 assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM sessions').get().count,0);
 env.SESSION_GLOBAL_LIMIT=allow();
 env.SESSION_ID_LIMIT={limit:async({key})=>({success:key!==payload.sessionId})};
 const perSession=await worker.fetch(sessionRequest(payload),env);
 assert.equal(perSession.status,429);
 assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM sessions').get().count,0);
});

test('private reports separate production from staging across sessions and events',async testContext=>{
 const {sqlite,env}=memoryDatabase();
 testContext.after(()=>sqlite.close());
 const base={sequence:1,releaseVersion:'0.1.0',context:{campaign:'roman',civilization:'caesar',difficulty:'standard'},totals:{pageMs:0,foregroundMs:0,activeMs:0,actions:1},gameStarted:true,tutorialCompleted:false,turns:1};
 for(const channel of ['production','staging']){
  const sessionId=randomUUID();
  const events=channel==='production'?[{name:'game_start',params:{campaign:'roman'}}]:[{name:'turn_advanced',params:{campaign:'roman'}}];
  assert.equal((await worker.fetch(sessionRequest({...base,sessionId,channel,events}),env)).status,200);
 }
 const auth={Authorization:'Bearer private-test-token'};
 const report=async query=>(await worker.fetch(new Request('https://worker.example/admin/summary'+query,{headers:auth}),env)).json();
 const production=await report('');
 assert.equal(production.channel,'production');
 assert.equal(production.totals.sessions,1);
 assert.deepEqual(production.events.map(x=>x.name),['game_start']);
 assert.equal(production.recent.length,1);
 assert.equal(production.recent[0].channel,'production');
 const staging=await report('?channel=staging');
 assert.equal(staging.totals.sessions,1);
 assert.deepEqual(staging.events.map(x=>x.name),['turn_advanced']);
 assert.equal(staging.recent[0].channel,'staging');
 const all=await report('?channel=all');
 assert.equal(all.totals.sessions,2);
 assert.equal(all.events.length,2);
 assert.equal(all.channels.length,2);
 const bad=await worker.fetch(new Request('https://worker.example/admin/summary?channel=unknown',{headers:auth}),env);
 assert.equal(bad.status,400);
 const page=await worker.fetch(new Request('https://worker.example/admin?channel=staging',{headers:auth}),env);
 assert.match(await page.text(),/aria-current="page">Staging \/ 公测站/);
});

test('rapid sequential checkpoints retain the first game start but ignore replay',async testContext=>{
 const {sqlite,env}=memoryDatabase();
 testContext.after(()=>sqlite.close());
 const sessionId=randomUUID();
 const first={sessionId,sequence:1,channel:'production',releaseVersion:'0.1.0',context:{},totals:{pageMs:0,foregroundMs:0,activeMs:0,actions:0},gameStarted:false,tutorialCompleted:false,turns:0,events:[]};
 assert.equal((await worker.fetch(sessionRequest(first),env)).status,200);
 const second={...first,sequence:2,gameStarted:true,totals:{...first.totals,actions:1},events:[{name:'game_start',params:{campaign:'roman'}}]};
 const accepted=await worker.fetch(sessionRequest(second),env);
 assert.deepEqual(await accepted.json(),{ok:true});
 assert.equal(sqlite.prepare('SELECT game_started FROM sessions WHERE id=?').get(sessionId).game_started,1);
 assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM events WHERE session_id=?').get(sessionId).count,1);
 const replay=await worker.fetch(sessionRequest(second),env);
 assert.deepEqual(await replay.json(),{ok:true,ignored:true});
 assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM events WHERE session_id=?').get(sessionId).count,1);
});

test('event write failure rolls back the session checkpoint so a retry can recover',async t=>{
 const {sqlite,env}=memoryDatabase();
 t.after(()=>sqlite.close());
 const sessionId=randomUUID();
 const payload={
  sessionId,sequence:1,channel:'production',releaseVersion:'0.1.0',
  context:{campaign:'roman'},
  totals:{pageMs:0,foregroundMs:0,activeMs:0,actions:1},
  gameStarted:true,tutorialCompleted:false,turns:1,
  events:[
   {name:'game_start',params:{campaign:'roman'}},
   {name:'turn_advanced',params:{campaign:'roman'}}
  ]
 };
 sqlite.exec("CREATE TRIGGER reject_event BEFORE INSERT ON events BEGIN SELECT RAISE(ABORT,'event write failed'); END");
 await assert.rejects(worker.fetch(sessionRequest(payload),env),/event write failed/);
 assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM sessions').get().count,0);
 assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM events').get().count,0);
 sqlite.exec('DROP TRIGGER reject_event');
 const accepted=await worker.fetch(sessionRequest(payload),env);
 assert.deepEqual(await accepted.json(),{ok:true});
 assert.equal(sqlite.prepare('SELECT last_sequence FROM sessions WHERE id=?').get(sessionId).last_sequence,1);
 assert.deepEqual(sqlite.prepare('SELECT name FROM events WHERE session_id=? ORDER BY id').all(sessionId).map(row=>row.name),['game_start','turn_advanced']);
 const replay=await worker.fetch(sessionRequest(payload),env);
 assert.deepEqual(await replay.json(),{ok:true,ignored:true});
 assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM events WHERE session_id=?').get(sessionId).count,2);
});

test('scheduled retention removes only sessions and events older than 90 days',async testContext=>{
 const {sqlite,env}=memoryDatabase();
 testContext.after(()=>sqlite.close());
 const oldId=randomUUID(),recentId=randomUUID(),now=Date.now(),day=86400000;
 const add=(id,seen)=>{
  sqlite.prepare('INSERT INTO sessions(id,channel,version,first_seen,last_seen,last_sequence) VALUES(?,?,?,?,?,?)').run(id,'production','0.1.0',seen,seen,1);
  sqlite.prepare('INSERT INTO events(session_id,received_at,name) VALUES(?,?,?)').run(id,seen,'game_start');
 };
 add(oldId,now-91*day);
 add(recentId,now-10*day);
 await worker.scheduled({},env);
 assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM sessions').get().count,1);
 assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM events').get().count,1);
 assert.equal(sqlite.prepare('SELECT id FROM sessions').get().id,recentId);
 assert.equal(sqlite.prepare('SELECT session_id FROM events').get().session_id,recentId);
});

test('stale reads cannot overwrite a newer checkpoint or append old events',async testContext=>{
 const {sqlite,env}=memoryDatabase();
 testContext.after(()=>sqlite.close());
 const sessionId=randomUUID();
 const base={sessionId,channel:'production',releaseVersion:'0.1.0',context:{campaign:'roman'},totals:{pageMs:0,foregroundMs:0,activeMs:0,actions:1},gameStarted:true,tutorialCompleted:false,turns:0};
 const newest={...base,sequence:2,events:[{name:'game_start',params:{campaign:'roman'}}]};
 assert.equal((await worker.fetch(sessionRequest(newest),env)).status,200);
 const DB=env.DB;
 env.DB={...DB,prepare(sql){
  if(sql.startsWith('SELECT * FROM sessions WHERE id=?'))return {bind(){return {first:async()=>null}}};
  return DB.prepare(sql);
 }};
 const older={...base,sequence:1,events:[{name:'turn_advanced',params:{campaign:'roman'}}]};
 const stale=await worker.fetch(sessionRequest(older),env);
 assert.deepEqual(await stale.json(),{ok:true,ignored:true});
 const crossed=await worker.fetch(sessionRequest({...base,channel:'staging',sequence:3,events:[{name:'turn_advanced',params:{}}]}),env);
 assert.deepEqual(await crossed.json(),{ok:true,ignored:true});
 const row=sqlite.prepare('SELECT channel,last_sequence,game_started FROM sessions WHERE id=?').get(sessionId);
 assert.equal(row.channel,'production');
 assert.equal(row.last_sequence,2);
 assert.equal(row.game_started,1);
 assert.deepEqual(sqlite.prepare('SELECT name FROM events WHERE session_id=?').all(sessionId).map(x=>x.name),['game_start']);
});

test('engaged-player metrics exclude suspected automation while retaining its evidence',async t=>{
 const {sqlite,env}=memoryDatabase();
 t.after(()=>sqlite.close());
 const base={sequence:1,channel:'production',releaseVersion:'0.1.0',context:{campaign:'roman'},totals:{pageMs:0,foregroundMs:0,activeMs:0,actions:0},gameStarted:false,tutorialCompleted:false,turns:0,events:[]};
 const submit=data=>worker.fetch(sessionRequest(data),env);
 const playerId=randomUUID(),suspectId=randomUUID();
 for(const sessionId of [playerId,suspectId]){
  assert.equal((await submit({...base,sessionId})).status,200);
  sqlite.prepare('UPDATE sessions SET first_seen=? WHERE id=?').run(Date.now()-150000,sessionId);
 }
 const player={...base,sessionId:playerId,sequence:2,gameStarted:true,tutorialCompleted:true,turns:3,context:{campaign:'roman',civilization:'caesar',difficulty:'standard'},totals:{pageMs:140000,foregroundMs:130000,activeMs:125000,actions:5},events:[{name:'game_start',params:{campaign:'roman'}},{name:'turn_advanced',params:{}},{name:'battle_completed',params:{}},{name:'campaign_victory',params:{}}]};
 const suspect={...base,sessionId:suspectId,sequence:2,gameStarted:true,turns:10,context:{campaign:'roman',civilization:'senate',difficulty:'expert'},totals:{pageMs:140000,foregroundMs:100000,activeMs:80000,actions:500},clientSignals:['webdriver'],events:[{name:'game_start',params:{campaign:'roman'}},{name:'battle_completed',params:{}}]};
 assert.equal((await submit(player)).status,200);
 assert.equal((await submit(suspect)).status,200);
 assert.equal(sqlite.prepare('SELECT classification FROM sessions WHERE id=?').get(playerId).classification,'engaged_gameplay_session');
 assert.equal(sqlite.prepare('SELECT classification FROM sessions WHERE id=?').get(suspectId).classification,'likely_automation');
 const auth={Authorization:'Bearer private-test-token'};
 const report=await (await worker.fetch(new Request('https://worker.example/admin/summary',{headers:auth}),env)).json();
 assert.equal(report.totals.sessions,2);
 assert.equal(report.totals.engaged,1);
 assert.equal(report.totals.suspected_automation,1);
 assert.equal(report.totals.avg_active_ms,102500);
 assert.equal(report.totals.avg_engaged_active_ms,125000);
 assert.equal(report.totals.median_engaged_active_ms,125000);
 assert.equal(report.playerJourney.recorded_sessions,1);
 assert.equal(report.playerJourney.campaign_started,1);
 assert.equal(report.playerJourney.early_exits,0);
 assert.equal(report.playerJourney.first_turn,1);
 assert.equal(report.playerJourney.third_turn,1);
 assert.equal(report.playerJourney.battle_sessions,1);
 assert.equal(report.playerJourney.concluded_campaigns,1);
 assert.equal(report.playerJourney.tutorial_completed,1);
 assert.deepEqual(report.playerCivilizations.map(x=>x.civilization),['caesar']);
 assert.deepEqual(report.playerDifficulties.map(x=>x.difficulty),['standard']);
 assert.equal(report.playerEvents.find(x=>x.name==='battle_completed').count,1);
 assert.equal(report.events.find(x=>x.name==='battle_completed').count,2);
 assert.equal(report.recent.length,2);
 const page=await (await worker.fetch(new Request('https://worker.example/admin',{headers:auth}),env)).text();
 assert.match(page,/Suspected automation/);
 assert.match(page,/Journey milestones/);
 assert.ok(page.includes('<td>Game starts (non-flagged)</td><td>1</td>'));
 assert.ok(page.includes('<td>Tutorial completion rate (non-flagged)</td><td>100%</td>'));
 assert.match(page,/Selected civilizations \(non-flagged starts\)/);
 assert.match(page,/webdriver_claim/);
 assert.match(page,/impossible_action_rate/);
});

test('dashboard distinguishes opening a campaign from meaningful play and completed early exits',async t=>{
 const {sqlite,env}=memoryDatabase();
 t.after(()=>sqlite.close());
 const ids={menu:randomUUID(),ended:randomUUID(),stale:randomUUID(),ongoing:randomUUID()};
 const base={sequence:1,channel:'production',releaseVersion:'0.1.0',context:{campaign:'roman'},totals:{pageMs:0,foregroundMs:0,activeMs:0,actions:0},gameStarted:false,tutorialCompleted:false,turns:0,events:[]};
 const submit=data=>worker.fetch(sessionRequest(data),env);
 assert.equal((await submit({...base,sessionId:ids.menu})).status,200);
 for(const key of ['ended','stale','ongoing']){
  const sessionId=ids[key];
  assert.equal((await submit({...base,sessionId,gameStarted:true,ended:key==='ended',totals:{...base.totals,actions:1},events:[{name:'game_start',params:{campaign:'roman'}}]})).status,200);
 }
 sqlite.prepare('UPDATE sessions SET first_seen=?,last_seen=? WHERE id=?').run(Date.now()-380000,Date.now()-360000,ids.stale);
 const auth={Authorization:'Bearer private-test-token'};
 const report=async()=> (await worker.fetch(new Request('https://worker.example/admin/summary',{headers:auth}),env)).json();
 let data=await report();
 assert.equal(data.totals.sessions,4);
 assert.equal(data.totals.starts,3);
 assert.equal(data.totals.no_gameplay,4);
 assert.equal(data.totals.early_exits,2);
 sqlite.prepare('UPDATE sessions SET first_seen=? WHERE id=?').run(Date.now()-20000,ids.ongoing);
 assert.equal((await submit({...base,sessionId:ids.ongoing,sequence:2,gameStarted:true,totals:{pageMs:15000,foregroundMs:15000,activeMs:15000,actions:2},events:[{name:'turn_advanced',params:{campaign:'roman'}}]})).status,200);
 data=await report();
 assert.equal(data.totals.no_gameplay,3);
 assert.equal(data.totals.early_exits,2);
 const suspectId=randomUUID();
 assert.equal((await submit({...base,sessionId:suspectId})).status,200);
 sqlite.prepare('UPDATE sessions SET first_seen=? WHERE id=?').run(Date.now()-150000,suspectId);
 assert.equal((await submit({
  ...base,sessionId:suspectId,sequence:2,gameStarted:true,ended:true,
  totals:{pageMs:140000,foregroundMs:1000,activeMs:500,actions:500},
  clientSignals:['webdriver'],events:[{name:'game_start',params:{campaign:'roman'}}]
 })).status,200);
 assert.equal(sqlite.prepare('SELECT classification FROM sessions WHERE id=?').get(suspectId).classification,'likely_automation');
 data=await report();
 assert.equal(data.totals.starts,4);
 assert.equal(data.totals.early_exits,3);
 assert.equal(data.playerJourney.campaign_started,3);
 assert.equal(data.playerJourney.early_exits,2);
 const page=await (await worker.fetch(new Request('https://worker.example/admin',{headers:auth}),env)).text();
 assert.ok(page.includes('<td>Game starts (non-flagged)</td><td>3</td>'));
 assert.ok(page.includes('<td>Ended or inactive after opening campaign (non-flagged)</td><td>2</td>'));
});

test('suspected automation stays excluded when a later checkpoint omits its original signal',async t=>{
 const {sqlite,env}=memoryDatabase();
 t.after(()=>sqlite.close());
 const sessionId=randomUUID();
 const base={
  sessionId,sequence:1,channel:'production',releaseVersion:'0.1.0',
  context:{campaign:'roman',civilization:'caesar',difficulty:'standard'},
  totals:{pageMs:0,foregroundMs:0,activeMs:0,actions:0},
  gameStarted:false,tutorialCompleted:false,turns:0,events:[]
 };
 const submit=data=>worker.fetch(sessionRequest(data),env);
 assert.equal((await submit(base)).status,200);
 sqlite.prepare('UPDATE sessions SET first_seen=? WHERE id=?').run(Date.now()-150000,sessionId);
 const suspected={
  ...base,sequence:2,gameStarted:true,turns:3,
  totals:{pageMs:140000,foregroundMs:120000,activeMs:80000,actions:500},
  clientSignals:['webdriver'],
  events:[{name:'game_start',params:{campaign:'roman'}}]
 };
 assert.equal((await submit(suspected)).status,200);
 const before=sqlite.prepare('SELECT classification,confidence,reasons FROM sessions WHERE id=?').get(sessionId);
 assert.equal(before.classification,'likely_automation');
 assert.deepEqual(JSON.parse(before.reasons),['webdriver_claim','impossible_action_rate']);
 const later={
  ...suspected,sequence:3,clientSignals:[],
  totals:{pageMs:145000,foregroundMs:135000,activeMs:125000,actions:500},
  events:[{name:'turn_advanced',params:{campaign:'roman'}}]
 };
 assert.equal((await submit(later)).status,200);
 const after=sqlite.prepare('SELECT classification,confidence,reasons FROM sessions WHERE id=?').get(sessionId);
 assert.deepEqual(after,before);
 const report=await (await worker.fetch(new Request('https://worker.example/admin/summary',{
  headers:{Authorization:'Bearer private-test-token'}
 }),env)).json();
 assert.equal(report.totals.suspected_automation,1);
 assert.equal(report.totals.engaged,0);
 assert.equal(report.playerJourney.recorded_sessions,0);
 assert.equal(report.playerEvents.length,0);
});
