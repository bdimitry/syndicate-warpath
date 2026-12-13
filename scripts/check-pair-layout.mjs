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
  console.log(lang,'OK')
 }
})
