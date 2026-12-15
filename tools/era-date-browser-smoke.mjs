import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage();
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.route('http://spqr.test/**',async route=>{
  const relative=new URL(route.request().url()).pathname.slice(1);
  if(!relative){await route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><div id="root"></div>'});return}
  const target=path.resolve(root,relative);
  if(!target.startsWith(root+path.sep)){await route.abort();return}
  try{
   const body=await readFile(target);
   await route.fulfill({status:200,contentType:relative.endsWith('.js')?'text/javascript':'application/octet-stream',body});
  }catch{await route.fulfill({status:404,body:'Not found'})}
 });
 await page.goto('http://spqr.test/');
 const labels=await page.evaluate(async()=>{
  const {newGrandGame}=await import('/engine.js');
  const {evaluateAchievements,endCampaign}=await import('/achievement-system.js');
  const {campaignEndingHtml}=await import('/achievement-ui.js');
  const {renderNavalPanel}=await import('/map-lab/naval-ui.js');
  const {drawMap}=await import('/map.js');
  const {constructionPanel}=await import('/development-ui.js');
  const state=newGrandGame('senate');
  state.year=1;state.month=1;
  state.naval.reports.unshift({kind:'harbor-congestion',owner:'senate',year:1,month:1,port:'roma',amount:5,good:'grain'});
  const root=document.querySelector('#root');
  const render=lang=>{renderNavalPanel({state,lang,root,section:'reports',onAction:()=>{}});return root.innerText};
  const view=[0,0,1200,650];
  const map=lang=>drawMap(state,{selectedRegion:null,selectedArmy:null,mode:'political',lang,view});
  const region=state.regions.find(r=>r.owner===state.player);
  region.inscriptions=[{text:'SPQR',year:1,month:1}];
  const inscription=lang=>constructionPanel(state,lang,region).match(/<blockquote class="dev-inscription">[^<]*<small>([^<]+)<\/small>/)?.[1];
  const campaign=newGrandGame('senate');campaign.startYear=-1;campaign.startMonth=12;campaign.year=1;campaign.month=1;campaign.militaryRecon=[{owner:'senate',source:'scouts'}];campaign.campaignEvents=[{type:'warContribution',year:1,month:1,regions:1,income:2}];
  evaluateAchievements(campaign);
  const premature=Boolean(campaign.achievementState.completed['survive:12']);
  const privateEnding=campaignEndingHtml(campaign,'en');
  endCampaign(campaign,'retired');
  return {en:render('en'),zh:render('zh'),mapEn:map('en').match(/aria-label="([^"]+)"/)?.[1],mapZh:map('zh').match(/aria-label="([^"]+)"/)?.[1],inscriptionEn:inscription('en'),inscriptionZh:inscription('zh'),premature,privateEnding,duration:campaign.achievementState.summary.duration,endingEn:campaignEndingHtml(campaign,'en'),endingZh:campaignEndingHtml(campaign,'zh')};
 });
 assert.match(labels.en,/HARBOR CONGESTION · 1\/1 CE/);
 assert.doesNotMatch(labels.en,/1\/1 BCE/);
 assert.match(labels.zh,/港口拥堵 · 公元1年1月/);
 assert.doesNotMatch(labels.zh,/BCE/);
 assert.match(labels.mapEn,/1 CE/);
 assert.match(labels.mapZh,/公元1年/);
 assert.equal(labels.inscriptionEn,'1/1 CE');
 assert.equal(labels.inscriptionZh,'公元1年1月');
 assert.equal(labels.premature,false);
 assert.equal(labels.privateEnding,'');
 assert.equal(labels.duration,1);
 assert.match(labels.endingEn,/Hidden · 1\/1 CE/);
 assert.match(labels.endingZh,/隐藏 · 公元1年1月/);
 assert.doesNotMatch(labels.endingEn,/1\/1 BCE/);
 assert.deepEqual(errors,[]);
 console.log('Cross-era naval reports rendered in English and Chinese.');
}finally{await browser.close()}
