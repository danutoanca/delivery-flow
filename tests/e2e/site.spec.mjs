// Main flows. The tests never submit forms, never accept cookies and block analytics and pixels,
// so a test run cannot create leads or inflate reports.
import { test, expect } from '@playwright/test';

const TRACKING = /googletagmanager|google-analytics|analytics\.google|doubleclick|facebook\.(com|net)|cloudflareinsights|\/cdn-cgi\/rum/i;
const PAGES = ['/'];
const PRIVATE_FILES = ['/.env', '/package.json', '/.git/config', '/README.md'];

test.beforeEach(async ({ page }, testInfo) => {
  testInfo.jsErrors = [];
  testInfo.writes = [];
  await page.route(TRACKING, route => route.abort());
  page.on('pageerror', error => testInfo.jsErrors.push(String(error.message).slice(0, 200)));
  page.on('request', request => { if (request.method() !== 'GET' && !TRACKING.test(request.url())) testInfo.writes.push(`${request.method()} ${request.url()}`); });
});
test.afterEach(async ({}, testInfo) => {
  expect(testInfo.jsErrors, 'JavaScript errors on the page').toEqual([]);
  expect(testInfo.writes, 'tests must not send data').toEqual([]);
});

const health = page => page.evaluate(() => ({
  h1: document.querySelectorAll('h1').length,
  overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  broken: [...document.images].filter(image => image.complete && image.naturalWidth === 0 && image.currentSrc).map(image => image.currentSrc)
}));

for (const path of PAGES) {
  test(`page ${path} loads clean`, async ({ page }) => {
    const response = await page.goto(path, { waitUntil: 'load' });
    expect(response.status()).toBe(200);
    const state = await health(page);
    expect(state.h1, 'exactly one h1').toBe(1);
    expect(state.overflow, 'no horizontal scroll').toBeLessThanOrEqual(2);
    expect(state.broken, 'no broken images').toEqual([]);
  });
}

test('unknown address answers 404 with real content', async ({ page }) => {
  const response = await page.goto('/this-page-does-not-exist-xyz/', { waitUntil: 'load' });
  expect(response.status()).toBe(404);
  expect((await page.locator('body').innerText()).length).toBeGreaterThan(20);
});

test('project files are not published', async ({ request }) => {
  for (const path of PRIVATE_FILES) expect((await request.get(path)).status(), path).toBe(404);
});

// Catches pages that exist on the live site but would disappear if this version were released.
test('every address in the live sitemap also answers on this version', async ({ request, baseURL }, testInfo) => {
  const live = (process.env.LIVE_URL || '').replace(/\/$/, '');
  test.skip(!live, 'LIVE_URL is not set');
  test.skip(testInfo.project.name !== 'desktop', 'one run is enough');
  test.setTimeout(180000);
  const sitemap = await request.get(`${live}/sitemap.xml`);
  expect(sitemap.status()).toBe(200);
  const paths = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1].trim()).filter(url => url.startsWith(live)).map(url => url.slice(live.length) || '/');
  expect(paths.length, 'the live sitemap has addresses').toBeGreaterThan(0);
  const missing = [];
  for (let index = 0; index < paths.length; index += 8) {
    await Promise.all(paths.slice(index, index + 8).map(async path => {
      const response = await request.get(new URL(path, baseURL).toString());
      if (response.status() !== 200) missing.push(`${response.status()} ${path}`);
    }));
  }
  expect(missing, 'live addresses missing from this version').toEqual([]);
});
