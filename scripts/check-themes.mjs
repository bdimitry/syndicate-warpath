import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {withBrowser,ready,isolate,output} from './audit-browser.mjs';
import {localeCodes,direction} from '../src/languages.js';
import {allPages} from '../src/siteRoutes.js';
const fixture=JSON.parse(readFileSync('backend/src/test/resources/light-tank.json'));
const themes=['command','tactical','chronicles'];
const failures=[];
const preview=process.argv.includes('--preview');
const jobs=preview?[{lang:"ru",route:""}]:localeCodes.flatMap(lang=>allPages.map(route=>({lang,route})));
await withBrowser(async(browser,base)=>{
 async function worker(){
  const page=await browser.newPage({reducedMotion:'reduce'});
  await isolate(page,base);
  page.on('pageerror',err=>failures.push([page.url(),err.message]));
  while(jobs.length){
    const {lang,route}=jobs.shift();
    await page.goto(new URL(lang+'/'+(route?route+'/':''),base).href,{waitUntil:'domcontentloaded'});
    await ready(page,route);
    for(const width of [360,1440]){
      await page.setViewportSize({width,height:850});
      const defects=await page.evaluate(([themes,dir])=>{
        const root=document.documentElement,issues=[];
        for(const theme of themes){
          root.dataset.theme=theme;
          if(root.scrollWidth>innerWidth+1)issues.push([theme,root.scrollWidth]);
          if(root.dir!==dir||!document.querySelector('main h1')||document.querySelector('.why-box p:empty'))issues.push('content');
          if([...document.querySelectorAll('.part-shot-image img')].some(img=>getComputedStyle(img).transform!=='none'))issues.push('image');
        }
        root.dataset.theme=document.querySelector('.theme-picker').value;
        return issues;
      },[themes,direction(lang)]);
      if(defects.length)failures.push([lang,route,width,defects]);
      if(lang==='ru'&&['','builder','tanks'].includes(route)){
        if(!route)for(const theme of themes){
          await page.locator('.theme-picker').selectOption(theme);
          await page.waitForFunction(theme=>document.documentElement.dataset.theme===theme,theme);
          await page.screenshot({path:output+'/theme-'+theme+width+'.png'});
        }
        await page.locator('.theme-picker').selectOption('command');
        await page.evaluate(()=>document.documentElement.dataset.theme='command');
        await page.screenshot({path:output+'/theme-'+(route||'home')+width+'.png'});
      }
    }
  }
  await page.close();
 }
 await Promise.all(Array.from({length:4},worker));
 if(preview)return;
 console.log('layouts',allPages.length*localeCodes.length*6,'failures',failures.length,JSON.stringify(failures.slice(0,8)));
 const page=await browser.newPage();
 await isolate(page,base);
 await page.route('**/builds?*',route=>route.fulfill({json:['A','B','C','D'].map((id,i)=>({id,data:{...fixture,nickname:id,status:'community',tier:'F2P',tasks:{primary:i===2?'siege':'field',additional:[]},commander:{...fixture.commander,officer:i===3?'rapier':fixture.commander.officer,skills:i===1?['33120']:fixture.commander.skills}}}))}));
 await page.goto(new URL('ru/builds/',base).href);
 await ready(page,'builds');
 await page.waitForSelector('#build-A',{timeout:5000});
 assert.equal(await page.locator('.published-build').count(),3);
 await page.locator('.build-variant-select select').selectOption('B');
 assert.equal(await page.locator('#build-B').count(),1);
 await page.locator('.build-filters select').first().selectOption('light-tank');
 assert.equal(await page.locator('#build-B').count(),1);
 for(const theme of themes){
   await page.locator('.theme-picker').selectOption(theme);
   await page.reload();
   await ready(page,'builds');
   assert.equal(await page.locator('.theme-picker').inputValue(),theme);
 }
 assert.deepEqual(failures,[]);
});
