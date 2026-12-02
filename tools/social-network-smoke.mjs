import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,...(process.env.SPQR_BROWSER_EXECUTABLE?{executablePath:process.env.SPQR_BROWSER_EXECUTABLE}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
const base=`http://127.0.0.1:${process.env.SPQR_SMOKE_PORT||5173}`;
try{
 await page.addInitScript(()=>localStorage.setItem('spqr-lang','en'));
 await page.goto(`${base}/`,{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const {newGame}=await import('/engine.js?v=world-main-merge-1');
  const {rememberTreatyCopy}=await import('/treaty-observation.js?v=treaty-observation-1');
  const state=newGame('caesar');
  state.world.personalRelations['antony:caesar']={trust:34,meetings:2};
  state.world.personalRelations['caesar:cleopatra']={trust:88,meetings:40};
  state.meetings.push({actor:'senate',targetFaction:'egypt',person:'pompey',target:'cleopatra',status:'met',year:state.year,month:state.month,contactCredit:9});
  state.meetings.push({actor:'caesar',targetFaction:'egypt',person:'caesar',target:'cleopatra',status:'met',year:state.year+1,month:state.month,contactCredit:8});
  state.meetings.push({actor:'egypt',targetFaction:'caesar',person:'cleopatra',target:'caesar',status:'met',year:state.year,month:state.month,contactCredit:2});
  rememberTreatyCopy(state,{id:'foreign-paper',kind:'agreement',type:'trade',parties:['egypt','senate'],status:'active'},['egypt','senate']);
  rememberTreatyCopy(state,{id:'own-paper',kind:'agreement',type:'trade',parties:['caesar','egypt'],status:'active'},['caesar','egypt']);
  sessionStorage.setItem('spqr-view-handoff-v1',JSON.stringify({target:'atlas',state}));
 });
 await page.goto(`${base}/map-lab/`,{waitUntil:'domcontentloaded'});
 await page.locator('#social-network').click();
 let panel=await page.locator('#command-detail').innerText();
 assert.match(panel,/OWN COURT RELATIONSHIPS/);
 assert.match(panel,/Gaius Julius Caesar/);
 assert.match(panel,/Marcus Antonius/);
 assert.match(panel,/recorded trust 34/);
 assert.match(panel,/INTERNATIONAL PERSONAL CONTACTS/);
 assert.match(panel,/Cleopatra VII/);
 assert.match(panel,/contact credit 2\/10/);
 assert.match(panel,/POLITICAL COMMITMENTS HELD BY YOUR COURT/);
 assert.equal((panel.match(/Trade agreement/g)||[]).length,1);
 assert.ok(!panel.includes('88')&&!panel.includes('contact credit 8/10')&&!panel.includes('contact credit 9/10'));
 await page.locator('#language').click();
 panel=await page.locator('#command-detail').innerText();
 assert.match(panel,/跨国个人联系/);
 assert.match(panel,/克娄巴特拉七世/);
 assert.match(panel,/本方持有的政治协定/);
 assert.ok(!panel.includes('88'));
 await page.locator('.social-network-group').nth(1).getByRole('button',{name:'克娄巴特拉七世'}).click();
 assert.match(await page.locator('#selection-title').innerText(),/克娄巴特拉七世/);
 assert.deepEqual(errors,[]);
 console.log('Map Lab social overview shows own trust and dated delivered foreign contact in both languages, hides foreign private trust and undelivered or third-party meetings, and opens the known dossier.');
}finally{await browser.close()}
