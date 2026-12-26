import assert from 'node:assert/strict';
import {withBrowser,isolate,ready} from './audit-browser.mjs';
import {localeCodes,direction} from '../src/languages.js';

const routes = ['research','construction','units','parts','events'];
await withBrowser(async (browser,base)=>{
  const page = await browser.newPage({reducedMotion:'reduce'});
  await isolate(page,base);
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400) errors.push(r.url())});
  for(const lang of localeCodes){
    await page.goto(new URL(lang+'/',base).href);
    await ready(page,'');
    assert.equal(await page.locator('html').getAttribute('dir'),direction(lang));
    for(const width of [320,1440]){
      await page.setViewportSize({width,height:850});
      for(const theme of ['command','chronicles','tactical']){
        await page.selectOption('.theme-picker',theme);
        await page.waitForFunction(t=>document.documentElement.dataset.theme===t,theme);
        const paper = theme==='chronicles';
        assert.equal(await page.locator('.folio').isVisible(),paper);
        assert.equal(await page.locator('.chapter-layout').isVisible(),!paper);
        for(const [index,route] of routes.entries()){
          if(!paper) await page.locator('.chapter-list button').nth(index).click();
          const link=paper?page.locator('.folio a').nth(index):page.locator('.preview');
          assert.equal(new URL(await link.getAttribute('href'),base).pathname,new URL(lang+'/'+route+'/',base).pathname);
        }
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),lang+' '+width+' '+theme);
      }
    }
    await page.reload();
    await ready(page,'');
    assert.equal(await page.inputValue('.theme-picker'),'tactical');
    assert.equal(await page.inputValue('.language select'),lang);
    console.log(lang,'OK');
  }
  assert.deepEqual(errors,[]);
});
