import {chromium} from 'playwright';
import {preview} from 'vite';
import {siteUrl} from '../site.config.js';
import {mkdir} from 'node:fs/promises';

export const before = process.argv.includes('--before');
export const output = '.work/audit/' + (before ? 'baseline' : 'final');

export async function withBrowser(run) {
  await mkdir(output, {recursive:true});
  const server = await preview({
    build:{outDir:before ? '.work/audit/before' : 'dist'},
    preview:{host:'127.0.0.1', port:0, open:false},
  });
  const base = new URL(siteUrl.pathname, server.resolvedUrls.local[0]);
  let browser;
  try {
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});
    await run(browser, base);
  } finally {
    await browser?.close();
    server.httpServer.closeAllConnections();
    await new Promise(resolve => server.httpServer.close(resolve));
  }
}

// Keep real publications, login and visit counters out of the test.
export async function isolate(page, base) {
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === base.origin) return route.continue();
    if (/\/(api\/(ready|visits)|builds|skill_analogs|archived_guide_variants)$/.test(url.pathname)) {
      return route.fulfill({json:[], headers:{'access-control-allow-origin':'*'}});
    }
    return route.abort('blockedbyclient');
  });
}

export async function ready(page, route) {
  await page.waitForFunction(legacy => document.documentElement.dataset.ready || (legacy &&
    document.querySelector('.language select') && Object.keys(document.querySelector('.language select')).some(k=>k.startsWith('__reactProps'))), before, {timeout:15000});
  const selector = {officers:'.officer-roster button', builds:'.build-filters', builder:'.build-form'}[route];
  if (selector) await page.locator(selector).first().waitFor({state:'attached',timeout:10000});
}
