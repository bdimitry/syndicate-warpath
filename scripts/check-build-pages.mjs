import {chooseImage} from './choose-build-image.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';

const base=new URL(process.env.TEST_SITE_URL || 'http://127.0.0.1:4782/syndicate-warpath/');
const fixture=JSON.parse(await readFile(new URL('../backend/src/test/resources/light-tank.json',import.meta.url),'utf8'));
const browser=await chromium.launch();
try{
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  for(const width of [390,1440]){
    await page.setViewportSize({width,height:900});
    for(const lang of ['ru','en','ar','vi','pl','pt','fr']){
      await page.goto(new URL(lang+'/officers/',base).href);
      const officers=page.locator('.officer-roster button');
      await officers.first().waitFor();
      assert.equal(await officers.count(),97);
      await officers.last().click();
      assert.equal(await page.locator('#officer-detail .skill-detail').count(),5);
      await page.locator('#officer-detail select').selectOption('5');
      assert.equal(await page.locator('html').getAttribute('dir'),lang==='ar'?'rtl':'ltr');
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      for (const route of ['builds','recommendations']){
        await page.goto(new URL(lang+'/'+route+'/',base).href);
        if(width<700)await page.locator('.filters-toggle').click();
        await page.locator('.build-filters select').first().waitFor();
        assert.equal(await page.locator('.build-filters select:visible').count(),3);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      }
    }
  }
  await page.route('**/api/**',route=>route.abort());
  await page.goto(new URL('ru/builds/',base).href);
  
  await page.locator('.studio-link').click();
  const form=page.locator('.build-form');
  await form.getByLabel('Тип подразделения').selectOption(fixture.unit);
  for(const [key,label] of [['commander','Командующий'],['adjutant','Адъютант']]){
    const role=form.getByRole('group',{name:label,exact:true});
    await chooseImage(role,'Офицер',fixture[key].officer);
    await role.getByLabel('Снаряжение').selectOption(fixture[key].item);
    await chooseImage(role,'Дополнительные навыки 1',fixture[key].skills[0]);
    await chooseImage(role,'Дополнительные навыки 2',fixture[key].skills[1]);
    assert.equal(await role.locator('option[value="21610"],option[value="21650"]').count(),0);
  }
  await page.unroute('**/api/**');
  await form.getByRole('button',{name:'Опубликовать',exact:true}).click();
  await form.locator('[role="status"] a').waitFor();
  await form.getByRole('button',{name:'Опубликовать',exact:true}).click();
  await form.getByText('Такая сборка уже есть',{exact:true}).waitFor();
  assert.equal(await form.getByLabel('Тип подразделения').inputValue(),fixture.unit);
  await form.getByRole('link',{name:'Открыть сборку'}).click();
  await page.locator('.published-build').waitFor();
  assert.equal(await page.locator('.published-build').count(),1);
  assert(await page.locator('.published-build').innerText().then(s=>s.includes('Стальная коса')));
  assert.deepEqual(errors,[]);
  console.log('Verified seven locales at 390/1440px; offline selection, publication, duplicate link and direct public read.');
}finally{await browser.close();}
