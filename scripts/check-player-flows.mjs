import assert from 'node:assert/strict';
import {localeCodes as langs} from '../src/languages.js';
import {withBrowser,isolate,ready} from './audit-browser.mjs';

async function checkQuiz(page, topic, size) {
  await page.locator('main select').selectOption(topic);
  await page.locator('main button').click();
  const fields = page.locator('fieldset');
  assert.equal(await fields.count(), size);
  assert.equal(await fields.locator('input').evaluateAll(inputs => new Set(inputs.map(i => i.name)).size), size);
  assert.equal(await page.locator('.quiz-solution').count(), 0);
  assert(await fields.locator('label').evaluateAll(labels => labels.every(l => l.textContent.trim())));
  for (const [index, correct] of [true, false].entries()) {
    for (const option of await fields.nth(index).locator('input').all()) {
      if (((await option.getAttribute('name')) === (await option.getAttribute('value'))) === correct) {
        await option.check();
        break;
      }
    }
  }
  await page.locator('form button').click();
  const summary = await page.locator('main [role=status] p').innerText();
  assert.deepEqual(summary.match(/\d+/g), ['1','1',String(size - 2)]);
  assert.equal(await page.locator('.quiz-solution').count(), size);
  await page.reload();
  await ready(page,'quiz');
  await page.locator('main select').waitFor();
  assert.equal(await fields.count(), 0);
}

await withBrowser(async (browser,previewBase)=>{
  const base = new URL(process.env.TEST_SITE_URL || previewBase);
  if (!['localhost','127.0.0.1'].includes(base.hostname)) throw Error('Use an isolated local test server');
  for (const width of [390, 1440]) {
    const page = await browser.newPage({viewport:{width, height:900}});
    await isolate(page,base);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const lang of langs) {
      await page.goto(new URL(lang + '/', base).href);
      await ready(page,'');
      await page.locator('.manual-directory a[href$="/quiz/"]').click();
      await ready(page,'quiz');
      await page.locator('main select').waitFor();
      assert.equal(await page.locator('html').getAttribute('dir'), ['ar', 'fa'].includes(lang) ? 'rtl' : 'ltr');
      for (const topic of ['parts', 'units', 'general','synapse']) {
        await checkQuiz(page, topic, topic === 'general' ? 25 : topic === 'synapse' ? 20 : 10);
      }
      await page.goto(new URL(lang + '/admin/', base).href);
      await page.locator('input[autocomplete="current-password"]').waitFor();
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      console.log(lang, width);
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
});
