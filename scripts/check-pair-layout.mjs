import {withBrowser,isolate,ready,output} from './audit-browser.mjs'
import {localeCodes} from '../src/languages.js'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const fixture=JSON.parse(readFileSync('backend/src/test/resources/light-tank.json'))
await withBrowser(async(browser,base)=>{
 const page=await browser.newPage({reducedMotion:'reduce'})
 await isolate(page,base)
 await page.route('**/builds?*',r=>r.fulfill({json:['A','B','C','D','E'].map((id,i)=>({id,data:{...fixture,status:'community_approved',tier:'F2P',nickname:'SyndiCate '+id,unit:['light-tank','light-tank','main-battle-tank','rocket-artillery','military-helicopter'][i],commander:{...fixture.commander,officer:i===2?'madame-havoc':'haymaker'}}}))}))
 for(const lang of ['ru',...localeCodes.filter(x=>x!=='ru')]){
  await page.goto(new URL(lang+'/recommendations/',base).href)
  await ready(page,'recommendations')
  await page.locator('#build-A').waitFor({timeout:5000})
  assert.equal(await page.locator('.published-build').count(),4)
  for (const width of [3840,1920,1440,360]){
   await page.setViewportSize({width,height:1500})
   for(const theme of ['command','tactical','chronicles']){
    await page.locator('.theme-picker').selectOption(theme)
    const issue=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('.published-build,.role-loadout,.pair-heading')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.className))
    assert.deepEqual(issue,[],[lang,width,theme].join(' '))
    if(lang==='ru'&&theme==='command'){
      await page.locator('#build-A').evaluate(el=>el.scrollIntoView({block:'center'}))
      await page.waitForTimeout(300)
      await page.locator(width===360?'#build-A':'.build-library > .build-results').screenshot({path:output+'/cards'+width+'.png'})
    }
   }
  }
  await page.locator('#build-A select').selectOption('B')
  await page.locator('#build-B').waitFor()
  const themes=['chronicles','command','tactical']
  await page.route('**/builds?*',r=>r.fulfill({json:[{id:'extra',data:{...fixture,status:'official',tier:'F2P',nickname:'Extra'}}]}),{times:1})
  await page.goto(new URL(lang+'/tanks/',base).href)
  await ready(page,'tanks')
  const pair=page.locator('#pair-light-f2p-haymaker-lady-shadow')
  const picker=pair.locator('.build-variant-select select')
  await picker.locator('option[value=extra]').waitFor({state:'attached',timeout:8000})
  const original=await picker.inputValue()
  for(const width of [1440,360]){
    await page.setViewportSize({width,height:1000})
    for(const theme of themes){
      await page.locator('.theme-picker').selectOption(theme)
      const cat=page.locator('#pair-light-p2w-catseye-haymaker')
      const options=cat.locator('.shared-gear')
      assert.equal(await options.count(),2)
      assert.equal(await cat.locator('.workbook-gear:visible').count(),0)
      assert.equal(await cat.locator('.role-loadout .build-gear-item').count(),2)
      await options.first().click()
      const dialog=cat.locator('dialog[open]')
      await dialog.waitFor({timeout:4000})
      assert.equal(await dialog.locator('li').count(),6)
      assert(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+2))
      await dialog.locator('button').click()
      if(lang==='ru'&&theme==='tactical'){
        await cat.scrollIntoViewIfNeeded()
        await cat.locator('img:visible').evaluateAll(list=>Promise.all(list.map(i=>i.decode())))
        await cat.screenshot({path:output+'/catseye-'+width+'.png'})
      }
      await options.last().click()
      await page.keyboard.press('Escape')
      assert.equal(await dialog.count(),0)
      for(const value of [original,'extra']){
        await picker.selectOption(value)
        assert.equal(await pair.locator('.role-loadout:visible').count(),2)
        assert.equal(await pair.locator('.build-unit-rank:visible').count(),1)
        assert.equal(await pair.locator('.why-box').count(),1)
        assert(await pair.evaluate(el=>el.scrollWidth<=el.clientWidth+2))
        if(lang==='ru'&&theme==='chronicles'){
          await pair.scrollIntoViewIfNeeded()
          await pair.locator('img').evaluateAll(list=>Promise.all(list.map(i=>i.decode())))
          await pair.screenshot({path:output+'/unified-'+width+(value==='extra'?'-extra':'')+'.png'})
        }
      }
    }
  }
  console.log(lang,'OK')
 }
})
