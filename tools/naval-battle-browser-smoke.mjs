import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import {newGrandGame,moveArmy,upgradeSave} from '../engine.js';
import {resolveBattle,orderFleet,advanceNaval,reserveFleet} from '../naval.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const s=newGrandGame('senate'),own=s.naval.fleets.find(f=>f.id==='senate-adriatic'),enemy=s.naval.fleets.find(f=>f.id==='caesar-adriatic');
own.port=null;own.ships={light:2,trireme:2};own.sailors=490;own.tactic='ramming';enemy.port=null;enemy.zone=own.zone;enemy.ships={quinquereme:2,transport:2};enemy.sailors=760;enemy.hull=50;enemy.order={kind:'intercept',target:enemy.zone,path:[]};s.seed=83;
s.development.senate.slots.military[0]='fleet-coordination';
s.development.caesar.slots.military[0]='naval-crew-training';
own.commanderId='pompey';
own.experience=37;
s.world.characters.pompey.navalSkills={commander:61};
resolveBattle(s,own,enemy,own.zone,()=>{});
own.commanderId=null;
own.experience=99;
s.world.characters.pompey.navalSkills.commander=94;
s.development.senate.slots.military[0]=null;
const battle=s.naval.reports.find(r=>r.kind==='battle');assert.ok(battle?.maneuver?.[own.id]);
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}),page=await browser.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.hostname!=='spqr.test')return route.abort();if(url.pathname==='/')return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><html><body><main id="root"></main></body></html>'});const target=path.resolve(root,url.pathname.slice(1));if(!target.startsWith(root+path.sep))return route.abort();try{const body=await readFile(target),type={'.js':'text/javascript','.json':'application/json'}[path.extname(target)]||'application/octet-stream';await route.fulfill({status:200,contentType:type,body})}catch{await route.fulfill({status:404,body:'Not found'})}});
await page.goto('http://spqr.test/');
for(const [language,effects,noRoute] of [['en',/remove 1 food\/month.*about 30%/,/No modeled merchant corridor/],['zh',/每月减少1.*约降30%/,/目前没有游戏商路/]]){
 const state=newGrandGame('senate');
 await page.evaluate(async({state,language})=>{const {renderNavalPanel}=await import('/map-lab/naval-ui.js');renderNavalPanel({state,lang:language,root:document.querySelector('#root'),section:'fleets',onAction:()=>{},onZone:()=>{},onPort:()=>{}})},{state,language});
 await page.locator('[data-order-kind="senate-adriatic"]').selectOption('blockade');
 await page.locator('[data-order-target="senate-adriatic"]').selectOption('cisalpine');
 const note=page.locator('[data-sea-risk="senate-adriatic"]');
 assert.ok(await note.isVisible());assert.match(await note.innerText(),effects);assert.match(await note.innerText(),noRoute);
}
for(const [lang,expected] of [['en',/Friendly warship maneuver/],['zh',/己方战船机动形势/]]){
 await page.evaluate(async({state,language})=>{const {renderNavalPanel}=await import('/map-lab/naval-ui.js');renderNavalPanel({state,lang:language,root:document.querySelector('#root'),section:'reports',onAction:()=>{},onZone:()=>{},onPort:()=>{}})},{state:s,language:lang});
 const text=await page.locator('.naval-content').innerText();assert.match(text,expected);assert.match(text,lang==='zh'?/敌舰损失目击估计/:/Observed enemy ship losses/);assert.doesNotMatch(text,/Enemy exact ship losses|敌方精确沉船数/);
 assert.ok(text.includes((lang==='zh'?'己方天气系数':'Friendly weather factor')+': '+battle.weather+'%'));
 assert.ok(text.includes((lang==='zh'?'己方政策战力加成':'Friendly policy power bonus')+' +6%'));
 assert.doesNotMatch(text,/\+8%/);
 assert.match(text,lang==='zh'?/战前己方状态.*补给.*士气.*水手.*船况/:/Friendly condition before battle.*Supply.*Morale.*Crew.*Hull/);
 assert.match(text,lang==='zh'?/这些数值不能单独保证胜负/:/no single factor guarantees the result/);
}
const combined=upgradeSave(JSON.parse(JSON.stringify(s)));
const action=combined.naval.reports.find(r=>r.kind==='battle');
action.coordinated=true;
action.participants.push('support');
action.snapshots.support={...action.snapshots[own.id],name:['Support squadron','支援舰队'],commanderId:null,commanderSkill:null,experience:12,hull:88,tactic:'formation',tacticPercent:104};
action.tactics.support='formation';
action.damage.support=16;
action.losses.support={sailors:72,sunk:0};
action.snapshots[enemy.id].name=['SECRET FLEET','保密舰队'];
action.snapshots[enemy.id].commanderSkill=97;
for(const language of ['en','zh']){
 await page.evaluate(async({state,language})=>{const {renderNavalPanel}=await import('/map-lab/naval-ui.js');renderNavalPanel({state,lang:language,root:document.querySelector('#root'),section:'reports'})},{state:combined,language});
 const rows=await page.locator('.fleet-action').allInnerTexts();
 assert.equal(rows.length,2);
 assert.match(rows[0],language==='zh'?/冲撞.*132%.*船员经验 37.*舰长指挥能力 61/s:/Ram.*132%.*Crew experience 37.*Command skill 61/s);
 assert.match(rows[1],language==='zh'?/支援舰队.*保持阵型.*104%.*船体损伤: 16%.*88% → 72%/s:/Support squadron.*Keep formation.*104%.*Hull damage: 16%.*88% → 72%/s);
 assert.doesNotMatch(await page.locator('.naval-content').innerText(),/SECRET FLEET|保密舰队|(?:Command skill|舰长指挥能力) (?:94|97)/);
}
const retired=structuredClone(s);retired.naval.fleets=retired.naval.fleets.filter(f=>f.id!==own.id);
for(const [language,heading] of [['en',/NAVAL BATTLE/],['zh',/海战/]]){
 await page.evaluate(async({state,language})=>{const {renderNavalPanel}=await import('/map-lab/naval-ui.js');renderNavalPanel({state,lang:language,root:document.querySelector('#root'),section:'reports'})},{state:retired,language});
 const text=await page.locator('.naval-content').innerText();assert.match(text,heading);
 assert.match(text,language==='zh'?/战前己方状态.*己方水手伤亡.*沉船/s:/Friendly condition before battle.*Friendly sailor casualties.*Ships sunk/s);
}
const reverse=structuredClone(s);reverse.player='caesar';
await page.evaluate(async state=>{const {renderNavalPanel}=await import('/map-lab/naval-ui.js');renderNavalPanel({state,lang:'en',root:document.querySelector('#root'),section:'reports'})},reverse);
const reverseText=await page.locator('.naval-content').innerText();
assert.match(reverseText,/Friendly weather factor: 100%/);
assert.ok(reverseText.includes('Friendly chance factor: '+battle.factors.caesar.chance+'%'));
assert.ok(reverseText.includes('Friendly policy power bonus +8%'));
assert.doesNotMatch(reverseText,/\+6%/);
const old=structuredClone(s);
delete old.naval.reports.find(r=>r.kind==='battle').factors;delete old.naval.reports.find(r=>r.kind==='battle').maneuver;

await page.evaluate(async state=>{const {renderNavalPanel}=await import('/map-lab/naval-ui.js');renderNavalPanel({state,lang:'en',root:document.querySelector('#root'),section:'reports',onAction:()=>{},onZone:()=>{},onPort:()=>{}})},old);
assert.doesNotMatch(await page.locator('.naval-content').innerText(),/Friendly warship maneuver|Friendly chance factor/);

const exhausted=newGrandGame('senate'),exhaustedFleet=exhausted.naval.fleets.find(f=>f.id==='senate-adriatic');
exhaustedFleet.port=null;exhaustedFleet.supply=0;exhaustedFleet.order={kind:'intercept',target:'adriatic',path:[]};
for(const [lang,label] of [['en',/Offshore fleet supplies are below 25%/],['zh',/海上舰队补给低于25%/]]){
 await page.evaluate(async({state,language})=>{const {renderNavalPanel}=await import('/map-lab/naval-ui.js');renderNavalPanel({state,lang:language,root:document.querySelector('#root'),section:'fleets',onAction:()=>{},onZone:()=>{},onPort:()=>{}})},{state:exhausted,language:lang});
 assert.match(await page.locator('.naval-content').innerText(),label);
}
assert.equal(orderFleet(exhausted,'senate','senate-adriatic','return','italiaS').ok,true);
for(const [lang,label] of [['en',/Pursue reported fleet/],['zh',/追击已目击舰队/]]){
 const sighted=newGrandGame('senate');sighted.naval.intel.senate={'caesar-adriatic':{owner:'caesar',zone:'ionian',year:sighted.year,month:sighted.month,source:'recon',range:[2,6],confidence:'medium'}};
 await page.evaluate(async({state,language})=>{const {renderNavalPanel}=await import('/map-lab/naval-ui.js'),{orderFleet}=await import('/naval.js');window.pursuitState=state;renderNavalPanel({state,lang:language,root:document.querySelector('#root'),section:'fleets',onAction:(action,id,kind,target)=>action==='order'?orderFleet(state,state.player,id,kind,target):{ok:true},onZone:()=>{},onPort:()=>{}})},{state:sighted,language:lang});
 await page.locator('[data-order-kind="senate-adriatic"]').selectOption('pursue');
 assert.match(await page.locator('[data-order-target="senate-adriatic"]').innerText(),lang==='en'?/2–6 estimated ships/:/估计2–6艘/);
 await page.locator('[data-order="senate-adriatic"]').click();
 assert.deepEqual(await page.evaluate(()=>{const order=window.pursuitState.naval.fleets.find(f=>f.id==='senate-adriatic').order;return {kind:order.kind,reportId:order.reportId,target:order.target}}),{kind:'intercept',reportId:'caesar-adriatic',target:'ionian'});
 await page.evaluate(async language=>{const {renderNavalPanel}=await import('/map-lab/naval-ui.js');renderNavalPanel({state:window.pursuitState,lang:language,root:document.querySelector('#root'),section:'fleets',onAction:()=>{},onZone:()=>{},onPort:()=>{}})},lang);
 assert.match(await page.locator('.naval-content').innerText(),label);
 assert.match(await page.locator('.naval-content').innerText(),lang==='en'?/Last sighting: Ionian Sea/:/上次目击：爱奥尼亚海/);
}
const oldSighting=newGrandGame('senate');oldSighting.naval.intel.senate={'caesar-adriatic':{owner:'caesar',zone:'ionian',year:oldSighting.year,month:oldSighting.month,source:'sighting',confidence:'low'}};
await page.evaluate(async state=>{const {renderNavalPanel}=await import('/map-lab/naval-ui.js');renderNavalPanel({state,lang:'en',root:document.querySelector('#root'),section:'fleets',onAction:()=>{},onZone:()=>{},onPort:()=>{}})},oldSighting);
await page.locator('[data-order-kind="senate-adriatic"]').selectOption('pursue');
assert.match(await page.locator('[data-order-target="senate-adriatic"]').innerText(),/ship count unknown/);
const pirateState=newGrandGame('senate'),weak=pirateState.naval.fleets.find(f=>f.owner==='senate'),pirates=pirateState.naval.pirates.find(p=>p.zone==='adriatic');
pirateState.naval.fleets.find(f=>f.owner==='caesar').zone='ligurian';weak.ships={light:1};weak.sailors=65;pirates.ships=8;pirates.pressure=70;
assert.equal(orderFleet(pirateState,'senate',weak.id,'patrol','adriatic').ok,true);advanceNaval(pirateState);
assert.equal(pirateState.naval.reports.find(r=>r.kind==='pirate-clash').outcome,'repelled');
for(const [lang,label] of [['en',/Patrol repelled/],['zh',/巡逻舰被击退/]]){
 await page.evaluate(async({state,language})=>{const {renderNavalPanel}=await import('/map-lab/naval-ui.js');renderNavalPanel({state,lang:language,root:document.querySelector('#root'),section:'reports',onAction:()=>{},onZone:()=>{},onPort:()=>{}})},{state:pirateState,language:lang});
 const text=await page.locator('.naval-content').innerText();assert.match(text,label);assert.match(text,lang==='en'?/Pirate ships lost 0/:/海盗船损失 0/);
}
const convoyState=newGrandGame('senate'),soldiers=convoyState.armies.find(a=>a.id==='italy'),hostileFleet=convoyState.naval.fleets.find(f=>f.id==='caesar-adriatic');
soldiers.region='italiaS';soldiers.men=5200;convoyState.regions.find(r=>r.id==='t075').owner='caesar';
assert.equal(moveArmy(convoyState,soldiers.id,'t075').ok,true);
assert.equal(orderFleet(convoyState,'caesar',hostileFleet.id,'intercept','adriatic').ok,true);
hostileFleet.ships={quinquereme:4,trireme:2};hostileFleet.sailors=1500;hostileFleet.hull=100;hostileFleet.morale=80;hostileFleet.supply=100;convoyState.seed=83;
advanceNaval(convoyState);const withdrawn=convoyState.naval.reports.find(r=>r.kind==='battle');
assert.equal(withdrawn?.winner,'caesar');assert.equal(soldiers.move?.returning,true);
for(const [lang,label] of [['en',/troop voyage was aborted/],['zh',/运兵行动中止/]]){
 await page.evaluate(async({state,language})=>{const {renderNavalPanel}=await import('/map-lab/naval-ui.js');renderNavalPanel({state,lang:language,root:document.querySelector('#root'),section:'reports',onAction:()=>{},onZone:()=>{},onPort:()=>{}})},{state:convoyState,language:lang});
 const text=await page.locator('.naval-content').innerText();assert.match(text,label);assert.match(text,lang==='en'?/Army casualties: 630/:/陆军伤亡: 630/);
 assert.match(text,lang==='en'?/returning by ship/:/正乘船返回/);
}
advanceNaval(convoyState);assert.equal(soldiers.move,null);assert.equal(soldiers.region,'italiaS');
for(const lang of ['en','zh']){
 const state=newGrandGame('caesar'),fleet=state.naval.fleets.find(f=>f.id==='caesar-adriatic');fleet.ships={transport:2};fleet.sailors=140;fleet.port=null;fleet.zone='adriatic';
 await page.evaluate(async({state,language})=>{const {renderNavalPanel}=await import('/map-lab/naval-ui.js'),{orderFleet}=await import('/naval.js');renderNavalPanel({state,lang:language,root:document.querySelector('#root'),section:'fleets',onAction:(action,id,kind,target)=>action==='order'?orderFleet(state,state.player,id,kind,target):{ok:true},onZone:()=>{},onPort:()=>{}})},{state,language:lang});
 assert.equal(await page.locator('[data-order-kind="caesar-adriatic"] option[value="blockade"]').count(),0,'transport-only fleets must not offer a warship blockade');
 assert.deepEqual(orderFleet(state,'caesar',fleet.id,'blockade','italiaS'),{ok:false,reason:'warships'});
}
for(const [lang,label] of [['en',/Patrol, escort and raid need crewed, supplied and seaworthy warships/],['zh',/巡逻、护航和袭扰需要有足够水手、补给和船况的战船/]]){
 const state=newGrandGame('caesar'),fleet=state.naval.fleets.find(f=>f.id==='caesar-adriatic');fleet.port=null;fleet.zone='alexandrian';fleet.sailors=0;
 await page.evaluate(async({state,language})=>{const {renderNavalPanel}=await import('/map-lab/naval-ui.js'),{orderFleet}=await import('/naval.js');renderNavalPanel({state,lang:language,root:document.querySelector('#root'),section:'fleets',onAction:(action,id,kind,target)=>action==='order'?orderFleet(state,state.player,id,kind,target):{ok:true},onZone:()=>{},onPort:()=>{}})},{state,language:lang});
 await page.locator('[data-order-kind="caesar-adriatic"]').selectOption('raid');
 await page.locator('[data-order-target="caesar-adriatic"]').selectOption('egypt-italy');
 await page.locator('[data-order="caesar-adriatic"]').click();
 assert.match(await page.locator('#naval-feedback').innerText(),label);
}
for(const [lang,label] of [['en','Merge docked fleet'],['zh','同港合并舰队']]){
 const state=newGrandGame('senate');
 const {queueShip}=await import('../naval.js');
 assert.equal(queueShip(state,'senate','italiaS','transport').ok,true);
 assert.equal(orderFleet(state,'senate','senate-adriatic','intercept','ionian').ok,true);
 for(let i=0;i<3;i++)advanceNaval(state);
 assert.equal(orderFleet(state,'senate','senate-adriatic','return','italiaS').ok,true);
 advanceNaval(state);advanceNaval(state);
 await page.evaluate(async({state,language})=>{
  const {renderNavalPanel}=await import('/map-lab/naval-ui.js'),{mergeFleets}=await import('/naval.js');
  window.mergeState=state;
  const render=()=>renderNavalPanel({state,lang:language,root:document.querySelector('#root'),section:'fleets',onAction:(action,id,donor)=>action==='merge'?mergeFleets(state,state.player,id,donor):(render(),{ok:true}),onZone:()=>{},onPort:()=>{}});
  render();
 },{state,language:lang});
 assert.ok(await page.getByText(label).first().isVisible());
 await page.locator('[data-merge="senate-adriatic"]').click();
 assert.deepEqual(await page.evaluate(()=>({ships:window.mergeState.naval.fleets.find(f=>f.id==='senate-adriatic').ships.transport,donor:window.mergeState.naval.fleets.some(f=>f.id==='fleet-1')})),{ships:3,donor:false});
}
const exposed=newGrandGame('caesar');assert.equal(reserveFleet(exposed,'caesar','caesar-adriatic').ok,true);
await page.setViewportSize({width:390,height:844});
for(const [language,warning] of [['en',/losing this harbor raises it to 10¤\/month/],['zh',/若失去港口，将变为 10¤/]]){
 await page.evaluate(async({state,language})=>{const {renderNavalPanel}=await import('/map-lab/naval-ui.js');renderNavalPanel({state,lang:language,root:document.querySelector('#root'),section:'fleets',onAction:()=>{},onZone:()=>{},onPort:()=>{}})},{state:exposed,language});
 const merchant=exposed.naval.fleets.find(f=>f.owner==='caesar'&&f.port==='narbo'&&f.ships.merchant);
 assert.ok(merchant);
 assert.equal(await page.locator('[data-fleet-tactic="'+merchant.id+'"]').count(),0);
 assert.equal(await page.locator('[data-fleet-tactic="caesar-adriatic"]').count(),1);
 assert.match(await page.locator('.naval-content').innerText(),language==='zh'?/有水手的战船或军用运输船/:/crewed warship or military transport/);
 const note=page.locator('[data-reserve-harbor="caesar-adriatic"]');assert.match(await note.innerText(),warning);assert.ok(await note.isVisible());
}
assert.deepEqual(errors,[]);await browser.close();console.log('Naval battle, transport, fleet merge, pirate defeat, fleet pursuit and exposed reserve-harbor warning passed in English and Chinese.');
