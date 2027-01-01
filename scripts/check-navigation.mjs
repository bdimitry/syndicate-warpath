import assert from 'node:assert/strict';
import {withBrowser,ready,isolate,output} from './audit-browser.mjs';
import {localeCodes,direction} from '../src/languages.js';

await withBrowser(async (browser,base)=>{
  const url = path=>new URL(path,base).href;
  for(const [i,lang] of localeCodes.entries()){
    const page=await browser.newPage({viewport:{width:375,height:812},locale:lang,reducedMotion:'reduce'});
    page.setDefaultTimeout(12000);
    await isolate(page,base);
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
    async function language(code){
      await page.waitForFunction(code=>document.documentElement.dataset.ready===code,code);
      assert.equal(await page.locator('html').getAttribute('dir'),direction(code));
      assert.equal(await page.locator('.language select').inputValue(),code);
      assert.equal(await page.evaluate(()=>localStorage.getItem('syndicate-language')),code);
    }
    const next=localeCodes[(i+1)%localeCodes.length];
    await page.goto(url(''));
    await language(lang);
    assert.equal(page.url(),url(lang+'/'));
    await page.locator('.language select').selectOption(next);
    await language(next);
    await page.reload();
    await language(next);
    await page.goto(url(''));
    await language(next);
    assert.equal(page.url(),url(next+'/'));
    await page.setViewportSize({width:1440,height:900});
    await page.goto(url('?utm_source=test#guide'));
    await language(next);
    assert.equal(page.url(),url(next+'/?utm_source=test#guide'));
    await page.setViewportSize({width:375,height:812});
    await page.goto(url('?page=research&lang='+lang+'#guide'));
    await page.waitForURL(url(lang+'/research/#guide'));
    await language(lang);
    const roadmap=page.locator('.research-roadmap');
    const links=roadmap.locator('.research-action-link');
    assert.equal(await links.count(),4+await page.locator('article > section[id^="research-"]').count()-1);
    for (const link of await links.all()) {
      const target=await link.getAttribute('href');
      await link.click();
      await page.waitForURL(url(lang+'/research/'+target));
      const item=page.locator(target);
      assert.equal(await item.count(),1);
      if (target.startsWith('#research-node-')) {
        assert.equal(await item.locator('.part-shot-open').count(),1);
      } else {
        assert(await item.locator('.why-box').count()>0);
      }
    }
    const menu=page.locator('.site-nav-dialog');
    await page.locator('.site-nav-open').click();
    const search=menu.locator('input');
    await search.fill('zzz-missing-0000');
    await menu.getByRole('status').waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(()=>document.activeElement.className),'site-nav-open');
    await page.keyboard.press('Control+k');
    const parts=menu.locator('a[href$="/parts/"]');
    await search.fill((await parts.textContent()).replace('↗','').trim());
    await parts.click();
    await page.waitForURL(url(lang+'/parts/'));
    await language(lang);
    await page.goBack();
    await language(lang);
    await page.goForward();
    await language(lang);
    await page.locator('.part-shot-open').first().scrollIntoViewIfNeeded();
    const top=page.locator('.site-nav-top');
    await top.waitFor();
    assert(await top.evaluate(link=>{
      const rect=link.getBoundingClientRect();
      return rect.top>document.querySelector('.header').getBoundingClientRect().bottom &&
        rect.bottom<=innerHeight && rect.top>innerHeight/2;
    }),lang+' back-to-top link overlaps header');
    await top.click();
    await page.waitForFunction(()=>scrollY<2);
    await page.locator('.part-shot-open').first().click();
    const dialog=page.locator('.part-shot-dialog[open]');
    await dialog.waitFor();
    // The image in a closed dialog is lazy. Chromium can reject decode()
    // before layout has started the request, even when the thumbnail is loaded.
    await page.waitForFunction(()=>{
      const image=document.querySelector('.part-shot-dialog[open] img');
      return image?.complete && image.naturalWidth>0;
    });
    assert(await dialog.locator('img').first().evaluate(async el=>{await el.decode();return el.naturalWidth>0;}));
    const marks=()=>dialog.locator('.part-shot-marker').evaluateAll(all=>all.map(n=>[n.style.left,n.style.top]));
    const positions=await marks();
    assert(positions.length);
    assert.equal(await dialog.locator('.part-shot-image').getAttribute('dir'),'ltr');
    await page.setViewportSize({width:812,height:375});
    assert.deepEqual(await marks(),positions);
    assert(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    await page.setViewportSize({width:320,height:568});
    await page.goto(url(lang+'/construction/#construction-calculator'));
    await language(lang);
    const target=page.locator('#construction-calculator fieldset input').nth(1);
    await target.fill('2');
    await page.reload();
    await language(lang);
    assert.equal(await target.inputValue(),'2');
    await page.goto(url(lang+'/quiz/'));
    await language(lang);
    await page.locator('.quiz-controls select').selectOption('units');
    await page.locator('.quiz-controls input[type=radio]').last().check();
    await page.locator('.quiz-controls button').click();
    const fields=page.locator('form fieldset');
    assert.equal(await fields.count(),40);
    const answer=fields.first().locator('input').first();
    await answer.check();
    const ids=()=>fields.locator('input').evaluateAll(inputs=>inputs.map(n=>n.value));
    const original=await ids(),text=await fields.allTextContents();
    await page.locator('.language select').selectOption(next);
    await language(next);
    assert.deepEqual(await ids(),original);
    assert(await answer.isChecked());
    assert.notDeepEqual(await fields.allTextContents(),text);
    await page.locator('form button').click();
    assert.equal(await page.locator('.quiz-solution').count(),40);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.goto(url(lang+'/unknown-route/'));
    await language(lang);
    await page.locator('main a[href="'+base.pathname+lang+'/"]').waitFor();
    assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex,follow');
    assert.deepEqual(errors,[]);
    console.log(lang,'navigation, modal, orientation, calculator, quiz, 404');
    await page.close();
  }

  const page=await browser.newPage({locale:'fr',viewport:{width:390,height:844}});
  await isolate(page,base);
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('Storage unavailable');}}));
  await page.goto(url(''));
  await ready(page,'');
  assert.equal(await page.locator('.language select').inputValue(),'fr');
  await page.locator('.language select').selectOption('ar');
  await page.locator('html[dir=rtl]').waitFor();
  await page.route('**/catalog/officers.json',route=>route.fulfill({status:503}));
  await page.goto(url('ar/officers/'));
  await ready(page,'');
  const status=page.locator('main [role=status]');
  const failure=(await import('../src/features/builds/locales/ar.json',{with:{type:'json'}})).default.failed;
  await status.filter({hasText:failure}).waitFor();
  await page.unroute('**/catalog/officers.json');
  await page.route('**/catalog/officers.json',async route=>{
    await new Promise(resolve=>setTimeout(resolve,1100));
    await route.continue();
  });
  await page.locator('main button').click();
  const loading=(await import('../src/features/builds/locales/ar.json',{with:{type:'json'}})).default.loading;
  await status.filter({hasText:loading}).waitFor();
  await ready(page,'officers');
  await page.screenshot({path:output+'/ar-officers-restored.png'});
  console.log('Disabled storage, catalog 503 and slow recovery');
});
