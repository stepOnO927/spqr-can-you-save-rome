// Exercise the client on a synthetic production origin. No traffic leaves Chromium.
import assert from 'node:assert/strict';

export async function checkConsent(browser){
 const context=await browser.newContext({serviceWorkers:'block'});
 const page=await context.newPage();
 try{
  await context.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin!=='https://consent-test.pages.dev')return route.abort();
   if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<html lang="en"><body><script type="module" src="/analytics.js"></script></body></html>'});
   if(/^\/analytics(?:-core|-settings)?\.js$/.test(url.pathname))return route.fulfill({path:url.pathname.slice(1),contentType:'text/javascript'});
   return route.fulfill({contentType:'application/json',body:'{}'});
  });
  await context.addInitScript(()=>{
   window.posts=[];
   const original=window.fetch;
   window.fetch=(url,opts)=>{
    if(opts?.method==='POST'){window.posts.push(JSON.parse(opts.body));return Promise.resolve(new Response('{}'))}
    return original(url,opts);
   };
  });
  const choose=async index=>{
   await page.evaluate(()=>window.__SPQR_ANALYTICS.openPrivacy());
   await page.locator('.spqr-analytics-privacy button').nth(index).click();
  };
  const play=()=>page.evaluate(()=>{
   for(const event of ['turn_advanced','tutorial_completed','game_start'])window.__SPQR_ANALYTICS.track(event);
  });
  const posts=()=>page.evaluate(()=>window.posts);
  const tags=page.locator('script[src*="googletagmanager.com/gtag/js"]');
  await page.goto('https://consent-test.pages.dev/');
  await play();
  assert.deepEqual(await posts(),[]);
  assert.equal(await tags.count(),0);
  await choose(0);
  const first=(await posts())[0];
  assert.equal(first.turns,0);
  assert.equal(first.gameStarted,false);
  assert.equal(first.tutorialCompleted,false);
  await play();
  assert.equal((await posts()).at(-1).turns,1);
  await choose(0);
  assert.equal((await posts()).length,2);
  await choose(1);
  await play();
  assert.equal((await posts()).length,2);
  await choose(0);
  const fresh=(await posts()).at(-1);
  assert.notEqual(fresh.sessionId,first.sessionId);
  assert.equal(fresh.sequence,1);
  assert.equal(fresh.turns,0);
  assert.deepEqual(fresh.events,[]);
  assert.equal(await tags.count(),1);
  assert.equal(await page.evaluate(()=>{
   const entries=window.dataLayer;
   const id=entries.find(e=>e[0]==='config')[1];
   return window['ga-disable-'+id]===false&&entries.filter(e=>e[0]==='consent').at(-1)[2].analytics_storage==='granted';
  }),true);
  await page.reload();
  assert.equal(await tags.count(),1);
  assert.equal((await posts())[0].events[0].name,'page_view');
  await choose(1);
  await page.reload();
  await play();
  assert.deepEqual(await posts(),[]);
  assert.equal(await tags.count(),0);
  const other=await context.newPage();
  await other.goto(page.url());
  const waitForChoice=value=>other.waitForFunction(expected=>window.__SPQR_ANALYTICS.snapshot().consent===expected,value,{polling:100});
  await choose(0);
  await waitForChoice('yes');
  const prior=await other.evaluate(()=>window.posts[0].sessionId);
  await choose(1);
  await waitForChoice('no');
  assert.equal(await other.evaluate(()=>{
   window.__SPQR_ANALYTICS.track('game_start');
   const id=window.dataLayer.find(e=>e[0]==='config')[1];
   return window['ga-disable-'+id]===true&&window.posts.length===1;
  }),true);
  await choose(0);
  await waitForChoice('yes');
  assert.notEqual(await other.evaluate(()=>window.posts.at(-1).sessionId),prior);
  await page.evaluate(()=>localStorage.clear());
  await waitForChoice('unset');
  await other.locator('.spqr-analytics-prompt').waitFor();
  assert.equal(await other.evaluate(()=>{
   window.__SPQR_ANALYTICS.track('game_start');
   return window.posts.length;
  }),2);
  console.log('PASS: cross-tab opt-out, new consent period and storage reset');
  console.log('PASS: isolated analytics consent, withdrawal, regrant and reload');
 }finally{await context.close()}
}
