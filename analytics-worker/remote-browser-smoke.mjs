import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = 'https://stepono927.github.io/spqr-public-release-staging/';
const endpoint = 'https://spqr-analytics.stephenchu927.workers.dev/api/session';
const releaseResponse = await fetch(base + 'release.json');
assert.equal(releaseResponse.status, 200, 'Verified staging release is unavailable');
const release = { ...(await releaseResponse.json()), version: 'ci-browser-smoke' };
assert.equal(release.buildStatus, 'published');

const browser = await chromium.launch({ headless: true });
async function newPage() {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const page = await context.newPage();
  const posts = [];
  let patchedChunks = 0;
  page.on('request', request => {
    if (request.url() === endpoint && request.method() === 'POST') posts.push(request);
    if (request.url().includes('spqr-analytics.stephenchu927.workers.dev')) console.log('Worker request:', request.method(), request.url());
  });
  page.on('response', response => {
    if (response.url().includes('spqr-analytics.stephenchu927.workers.dev')) console.log('Worker response:', response.status(), response.url());
  });
  page.on('requestfailed', request => console.log('Request failed:', request.url(), request.failure()?.errorText));
  page.on('pageerror', error => console.log('Page error:', error.message));
  page.on('console', message => { if (message.type() === 'error') console.log('Browser console error:', message.text()); });
  await page.route(url => ['cloudflareinsights.com', 'googletagmanager.com', 'google-analytics.com'].some(domain => url.hostname.endsWith(domain)), route => route.abort());
  await page.route('**/bundles/chunks/*.js', async route => {
    const response = await route.fetch();
    let body = await response.text();
    if (body.includes('consentStorageKey:"spqr-analytics-consent-v1"')) {
      assert.equal(body.includes('sessionEndpoint:""'), true, 'Unexpected compiled analytics settings');
      body = body.replace('sessionEndpoint:""', 'sessionEndpoint:"' + endpoint + '"');
      patchedChunks++;
    }
    await route.fulfill({ response, body });
  });
  await page.route('**/release.json*', route => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(release)
  }));
  await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(
    () => window.__SPQR_ANALYTICS?.snapshot()?.version === 'ci-browser-smoke',
    null,
    { timeout: 60000 }
  );
  const diagnostics = await page.evaluate(async () => ({
    snapshot: window.__SPQR_ANALYTICS?.snapshot(),
    doNotTrack: navigator.doNotTrack,
    globalPrivacyControl: navigator.globalPrivacyControl,
    readyState: document.readyState,
    testMode: window.__SPQR_TEST_MODE,
    versionCount: document.querySelectorAll('.spqr-version').length,
    promptCount: document.querySelectorAll('.spqr-analytics-prompt').length,
    promptDisplay: document.querySelector('.spqr-analytics-prompt') && getComputedStyle(document.querySelector('.spqr-analytics-prompt')).display
  }));
  console.log('Staging analytics diagnostics:', JSON.stringify({ ...diagnostics, patchedChunks }));
  assert.equal(patchedChunks, 1, 'Compiled analytics configuration was not patched');
  const prompt = page.locator('.spqr-analytics-prompt');
  const openPrivacy = async () => {
    if (await prompt.isVisible()) await prompt.click();
    else {
      await page.locator('.spqr-version').click();
      await page.locator('.spqr-release-privacy').click();
    }
    await page.locator('.spqr-analytics-privacy').waitFor({ timeout: 10000 });
  };
  return { context, page, posts, openPrivacy };
}

try {
  const allowed = await newPage();
  await allowed.openPrivacy();
  const delivered = allowed.page.waitForResponse(
    response => response.url() === endpoint && response.request().method() === 'POST',
    { timeout: 30000 }
  );
  const allow = allowed.page.locator('.spqr-analytics-privacy button').first();
  console.log('Allow disabled:', await allow.isDisabled());
  await allow.click();
  console.log('After allow:', JSON.stringify(await allowed.page.evaluate(() => window.__SPQR_ANALYTICS?.snapshot())));
  const response = await delivered;
  console.log('Captured Worker response:', response.status());
  assert.equal(response.status(), 200, 'Consented session was not accepted by the live Worker');
  const payload = response.request().postDataJSON();
  assert.equal(payload.channel, 'staging');
  assert.equal(payload.releaseVersion, 'ci-browser-smoke');
  assert.equal(payload.events.some(event => event.name === 'page_view'), true);
  console.log('Consented staging payload verified');

  console.log('Starting opt-out browser context');
  const denied = await newPage();
  await denied.openPrivacy();
  await denied.page.locator('.spqr-analytics-privacy button').nth(1).click();
  await denied.page.waitForTimeout(6000);
  assert.equal(denied.posts.length, 0, 'Declined session sent analytics data');
  console.log('Opt-out sent no Worker requests');
  console.log('Cloud browser consent and refusal verified against live staging Worker');
} finally {
  await browser.close();
}
