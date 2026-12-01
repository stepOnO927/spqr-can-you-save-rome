// Optional private session store. Deploy only after binding a D1 database and setting secrets.
const events=new Set(['page_view','game_loaded','game_start','campaign_selected','country_selected','difficulty_selected','tutorial_started','tutorial_completed','tutorial_skipped','turn_advanced','army_order_issued','battle_completed','diplomatic_action','official_appointed','trade_completed','game_saved','campaign_victory','campaign_defeat']);
const channels=new Set(['production','staging']);
const token=/^[a-zA-Z0-9_.:-]{0,40}$/;
const integer=(value,max)=>Number.isSafeInteger(value)&&value>=0&&value<=max;
const clean=value=>typeof value==='string'&&token.test(value)?value:'';
const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers}});
const allowedOrigin=new Set([
  'https://stepono927.github.io',
  'https://spqr-can-you-save-rome.pages.dev',
  'https://codex-world-kings-clean-revi.spqr-can-you-save-rome.pages.dev'
]);
function cors(request){const origin=request.headers.get('Origin');return allowedOrigin.has(origin)?{'Access-Control-Allow-Origin':origin,'Vary':'Origin'}:{}}
function classify(record,clientSignals){
  const elapsed=Math.max(1,record.last_seen-record.first_seen);
  const signals=[];
  // A claimed browser flag is weak evidence; require independent server-observed behavior.
  if(Array.isArray(clientSignals)&&clientSignals.includes('webdriver'))signals.push('webdriver_claim');
  if(elapsed>=3000&&record.actions>=20&&record.actions/elapsed>0.003)signals.push('impossible_action_rate');
  if(signals.length>=2)return {category:'likely_automation',confidence:.7,reasons:signals};
  if(record.game_started&&record.active_ms>=120000&&record.actions>=3)return {category:'engaged_gameplay_session',confidence:.7,reasons:['active_time_and_game_actions']};
  return {category:'unknown',confidence:0,reasons:signals};
}
async function collect(request,env){
  const headers=cors(request),origin=request.headers.get('Origin');
  if(!allowedOrigin.has(origin))return json({error:'origin'},403,headers);
  if(Number(request.headers.get('Content-Length')||0)>8192)return json({error:'size'},413,headers);
  // Fixed shared quota protects D1 without reading or storing visitor IP addresses.
  if(!(await env.SESSION_GLOBAL_LIMIT.limit({key:'collect'})).success)return json({error:'rate_limit'},429,{...headers,'Retry-After':'60'});
  const reader=request.body?.getReader();
  let raw='',size=0;
  if(reader){
    const chunks=[];
    try{
      while(true){
        const {done,value}=await reader.read();
        if(done)break;
        size+=value.byteLength;
        if(size>8192){await reader.cancel().catch(()=>{});return json({error:'size'},413,headers)}
        chunks.push(value);
      }
    }finally{reader.releaseLock()}
    const bytes=new Uint8Array(size);let offset=0;
    for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}
    raw=new TextDecoder().decode(bytes);
  }
  let body;try{body=JSON.parse(raw)}catch{return json({error:'json'},400,headers)}
  if(!body||typeof body!=='object'||!body.sessionId||!/^[-a-f0-9]{36}$/i.test(body.sessionId)||!channels.has(body.channel)||!integer(body.sequence,1000000)||body.sequence<1||!clean(body.releaseVersion)||typeof body.context!=='object'||!body.context||typeof body.totals!=='object'||!body.totals||!Array.isArray(body.events)||body.events.length>16)return json({error:'payload'},400,headers);
  for(const key of ['gameStarted','tutorialCompleted','ended'])if(body[key]!==undefined&&typeof body[key]!=='boolean')return json({error:'payload'},400,headers);
  if(!(await env.SESSION_ID_LIMIT.limit({key:body.sessionId})).success)return json({error:'rate_limit'},429,{...headers,'Retry-After':'60'});
  const t=body.totals;
  if(!integer(t.pageMs,86400000)||!integer(t.foregroundMs,86400000)||!integer(t.activeMs,86400000)||!integer(t.actions,100000)||t.activeMs>t.foregroundMs||t.foregroundMs>t.pageMs||!integer(body.turns,100000))return json({error:'totals'},400,headers);
  const sanitized=[];
  for(const e of body.events){if(!e||!events.has(e.name)||typeof e.params!=='object'||!e.params)return json({error:'event'},400,headers);sanitized.push({name:e.name,campaign:clean(e.params.campaign),civilization:clean(e.params.civilization),difficulty:clean(e.params.difficulty)})}
  const now=Date.now(),current=await env.DB.prepare('SELECT * FROM sessions WHERE id=?').bind(body.sessionId).first();
  if(current&&current.channel!==body.channel)return json({error:'channel_mismatch'},409,headers);
  // Sequence numbers prevent replay; a time-based drop can discard a real game start.
  if(current&&body.sequence<=current.last_sequence)return json({ok:true,ignored:true},200,headers);
  const first=current?.first_seen||now;
  // Client clocks are untrusted. Limit claimed durations to the server-observed span.
  const ceiling=now-first+5000;
  const page=Math.max(current?.page_ms||0,Math.min(t.pageMs,ceiling));
  const foreground=Math.max(current?.foreground_ms||0,Math.min(t.foregroundMs,page));
  const active=Math.max(current?.active_ms||0,Math.min(t.activeMs,foreground));
  const record={first_seen:first,last_seen:now,page_ms:page,foreground_ms:foreground,active_ms:active,actions:Math.max(current?.actions||0,t.actions),turns:Math.max(current?.turns||0,body.turns),game_started:!!(current?.game_started||body.gameStarted)};
  const observedClassification=classify(record,body.clientSignals);
  // A later checkpoint may omit the original browser signal. Keep the server-observed
  // automation verdict and its evidence instead of counting that session as a player.
  const classification=current?.classification==='likely_automation'&&observedClassification.category!=='likely_automation'
    ? {category:'likely_automation',confidence:current.confidence,reasons:JSON.parse(current.reasons||'[]')}
    : observedClassification;
  const context=body.context;
  const binds=[body.sessionId,body.channel,clean(body.releaseVersion),first,now,body.sequence,page,foreground,active,record.actions,record.turns,record.game_started?1:0,body.tutorialCompleted?1:0,body.ended?1:0,clean(context.campaign),clean(context.civilization),clean(context.difficulty),classification.category,classification.confidence,JSON.stringify(classification.reasons)];
  const insertSql="INSERT INTO sessions(id,channel,version,first_seen,last_seen,last_sequence,page_ms,foreground_ms,active_ms,actions,turns,game_started,tutorial_completed,ended,campaign,civilization,difficulty,classification,confidence,reasons) VALUES("
    +Array(20).fill("?").join(",")
    +") ON CONFLICT(id) DO UPDATE SET "
    +"version=CASE WHEN excluded.version<>'unversioned' THEN excluded.version ELSE sessions.version END,"
    +"campaign=CASE WHEN excluded.campaign<>'' THEN excluded.campaign ELSE sessions.campaign END,"
    +"civilization=CASE WHEN excluded.civilization<>'' THEN excluded.civilization ELSE sessions.civilization END,"
    +"difficulty=CASE WHEN excluded.difficulty<>'' THEN excluded.difficulty ELSE sessions.difficulty END,"
    +"last_seen=excluded.last_seen,last_sequence=excluded.last_sequence,page_ms=excluded.page_ms,"
    +"foreground_ms=excluded.foreground_ms,active_ms=excluded.active_ms,actions=excluded.actions,turns=excluded.turns,"
    +"game_started=MAX(sessions.game_started,excluded.game_started),"
    +"tutorial_completed=MAX(sessions.tutorial_completed,excluded.tutorial_completed),"
    +"ended=MAX(sessions.ended,excluded.ended),classification=excluded.classification,"
    +"confidence=excluded.confidence,reasons=excluded.reasons"
    +" WHERE excluded.last_sequence>sessions.last_sequence AND excluded.channel=sessions.channel";
  const sessionWrite=env.DB.prepare(insertSql).bind(...binds);
  let write;
  if(sanitized.length){
    // D1 batch commits the session and its events together. changes() stays 0
    // after a stale upsert, so replay cannot append duplicate events.
    const eventSql='INSERT INTO events(session_id,received_at,name,campaign,civilization,difficulty) SELECT ?,?,?,?,?,? WHERE changes()>0';
    const writes=[sessionWrite,...sanitized.map(e=>env.DB.prepare(eventSql).bind(body.sessionId,now,e.name,e.campaign,e.civilization,e.difficulty))];
    [write]=await env.DB.batch(writes);
  }else{
    write=await sessionWrite.run();
  }
  if(write.meta.changes===0)return json({ok:true,ignored:true},200,headers);
  return json({ok:true},200,headers);
}
async function dashboard(request,env,html=false){
  const auth=request.headers.get('Authorization')||'';
  let basic='';try{if(auth.startsWith('Basic '))basic=atob(auth.slice(6))}catch{}
  if(!env.ADMIN_TOKEN||!(auth==='Bearer '+env.ADMIN_TOKEN||basic==='admin:'+env.ADMIN_TOKEN))return new Response('Authentication required',{status:401,headers:{'WWW-Authenticate':'Basic realm="SPQR private analytics"','Cache-Control':'no-store'}});
  const url=new URL(request.url),days=Math.min(90,Math.max(1,Number(url.searchParams.get('days'))||7)),since=Date.now()-days*86400000;
  const channel=url.searchParams.get('channel')||'production';
  if(!['production','staging','all'].includes(channel))return json({error:'channel'},400);
  const channelArgs=channel==='all'?[]:[channel],channelClause=channel==='all'?'':' AND channel=?';
  const scoped=(sql,...params)=>env.DB.prepare(sql.replace('WHERE last_seen>=?','WHERE last_seen>=?'+channelClause)).bind(since,...channelArgs,...params);
  const inactiveBefore=Date.now()-300000;
  const [totals,channels,classes,eventsByName,recent,civilizations,difficulties,versions,medianRow,engagedMedianRow,longest,playerJourney,playerEvents,playerCivilizations,playerDifficulties]=await Promise.all([
    scoped(`SELECT COUNT(*) sessions, SUM(game_started) starts, SUM(tutorial_completed) tutorial_completed, SUM(CASE WHEN game_started=0 OR active_ms<10000 OR actions<2 THEN 1 ELSE 0 END) no_gameplay, SUM(CASE WHEN game_started=1 AND (active_ms<10000 OR actions<2) AND (ended=1 OR last_seen<${inactiveBefore}) THEN 1 ELSE 0 END) early_exits, SUM(CASE WHEN classification='engaged_gameplay_session' THEN 1 ELSE 0 END) engaged, SUM(CASE WHEN classification='likely_automation' THEN 1 ELSE 0 END) suspected_automation, AVG(page_ms) avg_page_ms, AVG(foreground_ms) avg_foreground_ms, AVG(active_ms) avg_active_ms, AVG(CASE WHEN classification='engaged_gameplay_session' THEN active_ms END) avg_engaged_active_ms FROM sessions WHERE last_seen>=?`).first(),
    env.DB.prepare('SELECT channel,COUNT(*) sessions FROM sessions WHERE last_seen>=? GROUP BY channel').bind(since).all(),
    scoped('SELECT classification,COUNT(*) sessions FROM sessions WHERE last_seen>=? GROUP BY classification').all(),
    env.DB.prepare('SELECT e.name,COUNT(*) count FROM events e JOIN sessions s ON s.id=e.session_id WHERE e.received_at>=?'+(channel==='all'?'':' AND s.channel=?')+' GROUP BY e.name').bind(since,...channelArgs).all(),
    scoped('SELECT id,channel,version,first_seen,last_seen,page_ms,foreground_ms,active_ms,actions,turns,game_started,tutorial_completed,campaign,civilization,difficulty,classification,confidence,reasons FROM sessions WHERE last_seen>=? ORDER BY last_seen DESC LIMIT 100').all(),
    scoped('SELECT civilization,COUNT(*) count FROM sessions WHERE last_seen>=? AND game_started=1 AND civilization<>? GROUP BY civilization ORDER BY count DESC','').all(),
    scoped('SELECT difficulty,COUNT(*) count FROM sessions WHERE last_seen>=? AND game_started=1 AND difficulty<>? GROUP BY difficulty ORDER BY count DESC','').all(),
    scoped('SELECT channel,version,COUNT(*) count FROM sessions WHERE last_seen>=? GROUP BY channel,version ORDER BY count DESC').all(),
    scoped('WITH ranked AS (SELECT active_ms,ROW_NUMBER() OVER (ORDER BY active_ms) rn,COUNT(*) OVER () n FROM sessions WHERE last_seen>=?) SELECT AVG(active_ms) median_active_ms FROM ranked WHERE rn IN ((n+1)/2,(n+2)/2)').first(),
    scoped("WITH ranked AS (SELECT active_ms,ROW_NUMBER() OVER (ORDER BY active_ms) rn,COUNT(*) OVER () n FROM sessions WHERE last_seen>=? AND classification='engaged_gameplay_session') SELECT AVG(active_ms) median_engaged_active_ms FROM ranked WHERE rn IN ((n+1)/2,(n+2)/2)").first(),
    scoped('SELECT id,channel,classification,active_ms,actions,turns FROM sessions WHERE last_seen>=? ORDER BY active_ms DESC LIMIT 20').all(),
    scoped(`SELECT COUNT(*) recorded_sessions, SUM(CASE WHEN game_started=1 THEN 1 ELSE 0 END) campaign_started, SUM(CASE WHEN game_started=1 AND (active_ms<10000 OR actions<2) AND (ended=1 OR last_seen<${inactiveBefore}) THEN 1 ELSE 0 END) early_exits, SUM(CASE WHEN game_started=1 AND turns>=1 THEN 1 ELSE 0 END) first_turn, SUM(CASE WHEN game_started=1 AND turns>=3 THEN 1 ELSE 0 END) third_turn, SUM(CASE WHEN game_started=1 AND tutorial_completed=1 THEN 1 ELSE 0 END) tutorial_completed, SUM(CASE WHEN game_started=1 AND EXISTS (SELECT 1 FROM events e WHERE e.session_id=sessions.id AND e.name='battle_completed') THEN 1 ELSE 0 END) battle_sessions, SUM(CASE WHEN game_started=1 AND EXISTS (SELECT 1 FROM events e WHERE e.session_id=sessions.id AND e.name IN ('campaign_victory','campaign_defeat')) THEN 1 ELSE 0 END) concluded_campaigns FROM sessions WHERE last_seen>=? AND classification<>'likely_automation'`).first(),
    env.DB.prepare("SELECT e.name,COUNT(*) count FROM events e JOIN sessions s ON s.id=e.session_id WHERE e.received_at>=? AND s.game_started=1 AND s.classification<>'likely_automation' AND e.name NOT IN ('page_view','game_loaded')"+(channel==='all'?'':' AND s.channel=?')+' GROUP BY e.name ORDER BY count DESC').bind(since,...channelArgs).all(),
    scoped("SELECT civilization,COUNT(*) count FROM sessions WHERE last_seen>=? AND game_started=1 AND classification<>'likely_automation' AND civilization<>? GROUP BY civilization ORDER BY count DESC",'').all(),
    scoped("SELECT difficulty,COUNT(*) count FROM sessions WHERE last_seen>=? AND game_started=1 AND classification<>'likely_automation' AND difficulty<>? GROUP BY difficulty ORDER BY count DESC",'').all()
  ]);
  const median=medianRow?.median_active_ms||0;
  const engagedMedian=engagedMedianRow?.median_engaged_active_ms||0;
  const report={days,channel,totals:{...totals,median_active_ms:median,median_engaged_active_ms:engagedMedian},channels:channels.results,classification:classes.results,events:eventsByName.results,civilizations:civilizations.results,difficulties:difficulties.results,versions:versions.results,longest:longest.results,recent:recent.results,playerJourney,playerEvents:playerEvents.results,playerCivilizations:playerCivilizations.results,playerDifficulties:playerDifficulties.results};
  if(!html)return json(report);
  const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const table=(title,rows)=>`<section><h2>${title}</h2><table><tbody>${rows.map(row=>'<tr>'+row.map(cell=>'<td>'+escape(cell)+'</td>').join('')+'</tr>').join('')}</tbody></table></section>`;
  const mins=ms=>(Number(ms||0)/60000).toFixed(1)+' min';
  const summary=table('Sessions / 会话',[
    ['Recorded visits',totals.sessions],['Game starts (non-flagged)',playerJourney.campaign_started||0],['Mean active time (all sessions)',mins(totals.avg_active_ms)],['Median active time (all sessions)',mins(median)],['Mean engaged gameplay',mins(totals.avg_engaged_active_ms)],['Median engaged gameplay',mins(engagedMedian)],['No meaningful gameplay yet (all sessions)',totals.no_gameplay||0],['Ended or inactive after opening campaign (non-flagged)',playerJourney.early_exits||0],['Suspected automation (excluded from engaged)',totals.suspected_automation||0],['Tutorial completion rate (non-flagged)',playerJourney.campaign_started?Math.round(100*(playerJourney.tutorial_completed||0)/playerJourney.campaign_started)+'%':'—'],['Engaged sessions',totals.engaged||0]
  ]);
  const journey=table('Journey milestones / 游玩进程 (opt-in; excludes likely automation)',[
    ['Recorded sessions',playerJourney.recorded_sessions],['Campaign started',playerJourney.campaign_started||0],['Early exits',playerJourney.early_exits||0],['First turn',playerJourney.first_turn||0],['Third turn',playerJourney.third_turn||0],['First battle',playerJourney.battle_sessions||0],['Campaign outcome',playerJourney.concluded_campaigns||0],['Tutorial completed',playerJourney.tutorial_completed||0]
  ]);
  const nav='<nav aria-label="Build channel">'+['production','staging','all'].map(value=>'<a href="/admin?channel='+value+'&amp;days='+days+'"'+(value===channel?' aria-current="page"':'')+'>'+({production:'Production / 正式站',staging:'Staging / 公测站',all:'All / 全部'}[value])+'</a>').join(' · ')+'</nav>';
  const page='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SPQR private analytics</title><style>body{font:16px/1.5 Georgia,serif;background:#192322;color:#efe2c6;max-width:1100px;margin:auto;padding:20px}h1,h2{color:#f0cf86}section{margin:24px 0}table{border-collapse:collapse;width:100%}td{border-bottom:1px solid #59615b;padding:6px 10px;overflow-wrap:anywhere}td:first-child{font-weight:bold}small{color:#c0b69e}nav{margin:12px 0}a{color:#f0cf86}a[aria-current=page]{font-weight:bold}</style><h1>SPQR private analytics</h1><small>Anonymous, opt-in sessions only · Last '+days+' days · '+channel+' · Not a human identity count</small>'+nav+summary+journey+table('Classification',classes.results.map(x=>[x.classification,x.sessions]))+table('Build channels',channels.results.map(x=>[x.channel,x.sessions]))+table('Versions',versions.results.map(x=>[x.channel,x.version,x.count]))+table('Selected civilizations (non-flagged starts)',playerCivilizations.results.map(x=>[x.civilization,x.count]))+table('Difficulties (non-flagged starts)',playerDifficulties.results.map(x=>[x.difficulty,x.count]))+table('Gameplay events (non-flagged starts)',playerEvents.results.map(x=>[x.name,x.count]))+table('Longest observed sessions (all classifications)',longest.results.map(x=>[x.id.slice(0,8),x.channel,x.classification,mins(x.active_ms),x.actions+' actions',x.turns+' turns']))+table('Recent anonymous sessions',recent.results.map(x=>[x.id.slice(0,8),x.channel,x.version,x.campaign||'—',x.civilization||'—',x.difficulty||'—',x.classification,Math.round(Number(x.confidence||0)*100)+'% confidence',JSON.parse(x.reasons||'[]').join(', ')||'—',mins(x.active_ms),x.turns+' turns']))+'</html>';
  return new Response(page,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'"}});
}
export default {
 async fetch(request,env){const url=new URL(request.url);if(url.pathname==='/api/session'&&request.method==='OPTIONS')return new Response(null,{status:204,headers:{...cors(request),'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'}});if(url.pathname==='/api/session'&&request.method==='POST')return collect(request,env);if(url.pathname==='/admin/summary'&&request.method==='GET')return dashboard(request,env);if(url.pathname==='/admin'&&request.method==='GET')return dashboard(request,env,true);return json({error:'not_found'},404)},
 async scheduled(_event,env){const before=Date.now()-90*86400000;await env.DB.prepare('DELETE FROM events WHERE received_at<?').bind(before).run();await env.DB.prepare('DELETE FROM sessions WHERE last_seen<?').bind(before).run()}
};
