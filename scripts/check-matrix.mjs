import {writeFile} from 'node:fs/promises';
import {withBrowser,output,isolate,ready} from './audit-browser.mjs';
import {localeCodes,direction} from '../src/languages.js';
import {allPages} from '../src/siteRoutes.js';

const sizes = [[320,568],[360,800],[375,812],[390,844],[412,915],[430,932],[768,1024],[1024,768],[1366,768],[1440,900],[1920,1080],[2560,1440]];
const sample = process.argv.includes('--sample');
const selected = sample ? [[320,568],[1440,900]] : sizes;
const jobs = (sample ? ['de','ar','fa','ru'] : localeCodes).flatMap(lang=>allPages.map(route=>({lang,route})));
const results = [], failures = [];

function inspect([lang,dir]) {
  const problems = [];
  const root = document.documentElement;
  if(root.lang!==lang || root.dir!==dir) problems.push('language');
  if(root.scrollWidth>innerWidth+1) problems.push('width '+root.scrollWidth);
  if(document.querySelector('svg,[src*=".svg" i], [href*=".svg" i]')) problems.push('vector');
  if(document.querySelectorAll('main h1').length!==1) problems.push('heading');
  if(document.querySelector('img:not([alt])')) problems.push('alt');
  if(document.querySelector('img[src=""]') || [...document.images].some(i=>i.complete&&!i.naturalWidth)) problems.push('image');
  if(document.querySelector('.part-shot-image:not([dir=ltr])') || [...document.querySelectorAll('.part-shot-image img')].some(i=>getComputedStyle(i).transform!=='none')) problems.push('mirrored');
  if(document.querySelector('.why-box p:empty')) problems.push('rationale');
  const name = el=>el.tagName+'.'+el.className+' '+el.innerText.trim().slice(0,28);
  for(const el of document.querySelectorAll('.header a,.header button,main h1,main h2,main h3,main button,main label,main summary,footer a,main p,main .text-link,.language select')) {
    if(!el.offsetWidth || el.closest('dialog:not([open])')) continue;
    const box=el.getBoundingClientRect();
    if(box.left< -1 || box.right>innerWidth+1) problems.push('edge '+name(el));
    if(el.clientWidth && el.scrollWidth>el.clientWidth+2 && getComputedStyle(el).overflowX==='hidden') problems.push('clip '+name(el));
  }
  const header=[...document.querySelectorAll('.header > *')].map(n=>n.getBoundingClientRect()).filter(r=>r.width);
  for(const [i,r] of header.entries()) if(header.slice(i+1).some(b=>Math.min(r.right,b.right)>Math.max(r.left,b.left)+1 && Math.min(r.bottom,b.bottom)>Math.max(r.top,b.top)+1)) problems.push('header overlap');
  return [...new Set(problems)].slice(0,10);
}

await withBrowser(async (browser,base)=>{
  async function worker(){
    const page=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce'});
    await isolate(page,base);
    const errors=[];
    page.on('pageerror',e=>errors.push('JS '+e.message.slice(0,120)));
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,140))});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)});
    page.on('requestfailed',r=>{if(r.failure().errorText!=='net::ERR_ABORTED')errors.push(r.failure().errorText+' '+new URL(r.url()).pathname)});
    while(jobs.length){
      const {lang,route}=jobs.shift();
      const label=lang+'-'+(route||'home');
      errors.length=0;
      try{
        await page.goto(new URL(lang+'/'+(route?route+'/':''),base).href,{timeout:45000});
        await ready(page,route);
        for (const [width,height] of selected){
          await page.setViewportSize({width,height});
          const issues=await page.evaluate(inspect,[lang,direction(lang)]);
          const key=label+'-'+width;
          if((width===320&&lang==='de')||(width===1440&&lang==='ar')||((width===320||width===1440)&&lang==='ru')||issues.length&&[320,768,1024,1440].includes(width)){
            await page.screenshot({path:output+'/'+key+'.png',animations:'disabled',timeout:20000});
          }
          results.push([key,...issues]);
          if(issues.length) failures.push([key,...issues]);
        }
        if(errors.length)failures.push([label,...new Set(errors)]);
      }catch(e){failures.push([label,e.message.slice(0,250)]);}
      if(results.length%(10*selected.length)===0) console.log(results.length,'layouts,',failures.length,'with issues');
    }
    await page.close();
  }
  await Promise.all(Array.from({length:4},worker));
});
const expected = (sample?4:localeCodes.length)*allPages.length*selected.length;
await writeFile(output+'/matrix.json',JSON.stringify({expected,checked:results.length,failures,results},null,1));
console.log({expected,checked:results.length,issues:failures.length},failures.slice(0,5));
if(failures.length||results.length!==expected) process.exitCode=1;
