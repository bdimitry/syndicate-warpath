import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {chooseImage} from './choose-build-image.mjs';
import {interceptBuildApi,startBuildSite} from './build-fixture.mjs';
import {localeCodes,direction} from '../src/languages.js';

const json=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const fixture=json('backend/src/test/resources/light-tank.json');
const roster=json('public/catalog/officers.json');
const skills=json('public/catalog/skills.json');
const isolated=process.argv.includes('--isolated');
const {base,server}=await startBuildSite(isolated);
const widths=[390,1440];
const errors=[];
let browser;
const fits=async page=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page.url()+' overflow');

async function checkCatalog(page,lang) {
  const names=json('public/catalog/officers/locales/'+lang+'.json');
  const descriptions=json('public/catalog/skills/locales/'+lang+'.json');
  const copy=json('src/features/builds/locales/'+lang+'.json');
  await page.goto(new URL(lang+'/officers/',base).href);
  const officers=page.locator('.officer-roster button');
  const ids=()=>officers.locator('img').evaluateAll(images=>images.map(img=>img.src.split('/').at(-1).slice(0,-4)));
  const filters=page.locator('main .build-filters');
  const search=filters.getByRole('searchbox');
  const tier=filters.getByLabel(copy.tier,{exact:true});
  const unit=filters.getByLabel(copy.unit,{exact:true});
  const sort=filters.getByRole('combobox',{name:copy.sortLabel,exact:true});
  const detail=page.locator('#officer-detail');
  await officers.first().waitFor();
  assert.deepEqual(await ids(),roster.map(o=>o.id));
  assert.equal(await page.locator('html').getAttribute('dir'),direction(lang));
  await fits(page);
  const open=async (button,o)=>{
    await button.click();
    await detail.waitFor();
    if(o.enhancedSkills){
      const t=json("src/features/builds/locales/"+lang+".json");
      assert.deepEqual(await detail.locator(":scope > section > h3").allTextContents(),[t.generation1,t['generation'+o.enhancedGeneration]]);
    }
    assert.equal(await detail.locator('h2').textContent(),names[o.id].name);
    const skillIds=[o.skills,o.enhancedSkills].filter(Boolean).flatMap(slots=>Object.values(slots).flat());
    assert.deepEqual(await detail.locator('.skill-detail h3').allTextContents(),skillIds.map(id=>descriptions[id].name));
    assert.equal(await detail.locator('select').inputValue(),'1');
    await detail.locator('select').selectOption('5');
    assert.doesNotMatch(await detail.innerText(),/\$\{|undefined|NaN|\[object Object\]/);
    await detail.locator('img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
    await fits(page);
  };
  await open(officers.last(),roster.at(-1));
  for(const officer of roster.filter(o=>o.enhancedSkills)){
    await open(officers.nth(roster.indexOf(officer)),officer);
  }
  const collator=new Intl.Collator(lang);
  await sort.selectOption('name');
  const sorted=roster.toSorted((a,b)=>collator.compare(names[a.id].name,names[b.id].name));
  assert.deepEqual(await ids(),sorted.map(o=>o.id));
  for (const category of ['ground','air','naval']) {
    await unit.selectOption(category);
    for (const value of ['P2W','F2P','']) {
      await tier.selectOption(value);
      const expected=sorted.filter(o=>o.category===category && (!value||o.specialBar===(value==='P2W')));
      assert.deepEqual(await ids(),expected.map(o=>o.id));
    }
  }
  await open(officers.first(),sorted.find(o=>o.category==='naval'));
  await unit.selectOption('');
  await search.fill('___no_such_officer___');
  assert.equal(await officers.count(),0);
  assert.equal(await detail.count(),0);
  assert.equal(await page.locator('main [role=status]').textContent(),copy.noMatches);
  const selected=roster.find(o=>o.enhancedSkills && names[o.id].fullName);
  const {name,fullName}=names[selected.id];
  await search.fill('  '+name.replace(/\s+/g,' ')+'  ');
  const matching=officers.filter({has:page.locator('img[src$="/'+selected.id+'.png"]')});
  assert.equal(await matching.count(),1,lang+' call sign');
  if (lang==='ar' && await officers.count()>1) assert((await matching.textContent()).includes(fullName));
  await search.fill(fullName.replace(/\s+/g,' '));
  await open(matching,selected);
  await page.reload();
  await detail.waitFor();
  assert.equal(await search.inputValue(),fullName.replace(/\s+/g,' '));
  assert.equal(await sort.inputValue(),'name');
  assert.equal(await detail.locator('select').inputValue(),'5');
  assert.equal(await detail.locator('h2').textContent(),name);
  await fits(page);
}

async function checkLibrary(page,lang,width) {
  await page.goto(new URL(lang+'/builds/',base).href);
  if (width<700) await page.locator('.filters-toggle').click();
  await page.locator('.build-filters select').first().waitFor();
  assert.equal(await page.locator('.build-filters select:visible').count(),3);
  await fits(page);
  await page.goto(new URL(lang+'/recommendations/',base).href);
  const links=page.locator('main .hub-build');
  await links.first().waitFor();
  const targets=await links.evaluateAll(list=>list.map(a=>a.href));
  for(const route of ['tanks','infantry','artillery','aircraft','naval']){
    assert(targets.includes(new URL(lang+'/'+route+'/',base).href),lang+' '+route);
  }
  await fits(page);
}

async function checkPublication(page,mock) {
  const t=json('src/features/builds/locales/ru.json');
  // The catalog and editor must work even while the publication API is unavailable.
  await page.route('**/api/**',route=>route.abort());
  await page.goto(new URL('ru/builds/',base).href);
  await page.locator('.studio-link').click();
  const form=page.locator('.build-form');
  await form.getByLabel(t.unit,{exact:true}).selectOption(fixture.unit);
  for (const key of ['commander','adjutant']) {
    const role=form.getByRole('group',{name:t[key],exact:true});
    const {officer,item,skills:assigned}=fixture[key];
    await chooseImage(role,t.officer,officer);
    await chooseImage(role,t.item,item);
    for (const [i,id] of assigned.entries()) await chooseImage(role,t.skills+' '+(i+1),id);
    const choices=await role.locator('[data-choice]').evaluateAll(items=>items.map(b=>b.dataset.choice));
    for (const s of skills.filter(s=>!s.additionalEligible || (key==='adjutant' && s.additionalGroup==='action'))) {
      assert(!choices.includes(s.id),key+' invalid additional skill '+s.id);
    }
    assert.equal(await role.locator('option[value="21610"],option[value="21650"]').count(),0);
  }
  await page.unroute('**/api/**');
  const submit=form.getByRole('button',{name:t.publish,exact:true});
  const link=form.getByRole('link',{name:t.open,exact:true});
  await submit.click();
  await link.waitFor();
  if (isolated) {
    assert.deepEqual(mock.published,[{...fixture,nickname:''}]);
    assert.equal(await form.locator('[role=status] strong').textContent(),t.saved);
  }
  const href=await link.getAttribute('href');
  await submit.click();
  await form.getByText(t.duplicate,{exact:true}).waitFor();
  assert.equal(await link.getAttribute('href'),href);
  assert.equal(await form.getByLabel(t.unit,{exact:true}).inputValue(),fixture.unit);
  await link.click();
  const result=page.locator('.published-build');
  await result.waitFor();
  assert.equal(await result.count(),1);
  assert((await result.innerText()).includes('Стальная коса'));
  await result.locator('.build-role-grid').waitFor();
  assert.deepEqual(await result.locator('[data-skill]').evaluateAll(items=>items.map(i=>i.dataset.skill)),
    [...fixture.commander.skills,...fixture.adjutant.skills]);
  if (isolated) {
    assert.deepEqual(mock.published,[{...fixture,nickname:''},{...fixture,nickname:''}]);
    assert.deepEqual(mock.reads,['eq.'+mock.id]);
  }
}

async function checkTooltipFailure(page) {
  const t=json('src/features/builds/locales/ru.json');
  await page.route('**/catalog/skills.json',route=>route.fulfill({status:503,json:{}}));
  await page.goto(new URL('ru/tanks/',base).href);
  const card=page.locator('[data-pair="haymaker+lady-shadow"]').first();
  await card.locator('.role-loadout').first().waitFor();
  const trigger=card.locator('.skill-info-trigger').first();
  await trigger.focus();
  await card.getByRole('tooltip').getByText(t.failed,{exact:true}).waitFor();
  await trigger.press('Escape');
  await page.unroute('**/catalog/skills.json');
  await trigger.click();
  await card.getByRole('tooltip').getByText(t.level+' 5',{exact:true}).waitFor();
  await trigger.press('Escape');
  await card.getByRole('tooltip').waitFor({state:'hidden'});
}

try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});
  const page=await browser.newPage({serviceWorkers:'block'});
  const mock=await interceptBuildApi(page,base,isolated);
  page.on('pageerror',e=>errors.push(e.message));
  for (const width of widths) {
    await page.setViewportSize({width,height:900});
    for(const lang of localeCodes) {
      console.log('Checking',lang,width);
      await checkCatalog(page,lang);
      await checkLibrary(page,lang,width);
    }
  }
  await checkPublication(page,mock);
  if (isolated) await checkTooltipFailure(page);
  assert.deepEqual(mock.unexpected,[]);
  assert.deepEqual(errors,[]);
  console.log('Verified %d locales at %s px, catalog, library, offline selection, publication, duplicate and direct read (%s).',
    localeCodes.length,widths.join('/'),isolated?'mock API':'local test API');
} finally {
  await browser?.close();
  await server?.close();
}
