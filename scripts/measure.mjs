import {writeFile,readFile,readdir,stat} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {withBrowser,output,before,isolate,ready} from './audit-browser.mjs';

const dir = before ? '.work/audit/before' : 'dist';
const assets = {};
for (const name of await readdir(dir+'/assets')) {
  const buffer = await readFile(dir+'/assets/'+name);
  assets[name] = {bytes:buffer.length,gzip:gzipSync(buffer).length};
}
const images = (await readdir(dir,{recursive:true})).filter(p=>/\.(png|webp|jpe?g)$/i.test(p));
const sizes = await Promise.all(images.map(async p=>[p,(await stat(dir+'/'+p)).size]));
const results = {assets,images:images.length,imageBytes:sizes.reduce((s,[,n])=>s+n,0),largest:sizes.sort((a,b)=>b[1]-a[1]).slice(0,5),runs:{}};
await withBrowser(async (browser,base)=>{
  results.browser=browser.version();
  for (const route of ['', 'officers','tanks']) {
    const runs=[];
    for (let i=0;i<3;i++) {
      const page = await browser.newPage({viewport:{width:390,height:844}});
      await isolate(page,base);
      await page.addInitScript(()=>{
        const metrics=window.metrics={cls:0,lcp:0,blocking:[]};
        let first=0,last=0,score=0;
        for(const type of ['largest-contentful-paint','layout-shift','longtask']) {
          new PerformanceObserver(list=>{
            for(const e of list.getEntries()){
              if(type==='layout-shift'&&!e.hadRecentInput) {
                if(e.startTime-last>1000||e.startTime-first>5000){score=0;first=e.startTime;}
                last=e.startTime;
                metrics.cls=Math.max(metrics.cls,score+=e.value);
              }
              if(type==='largest-contentful-paint') metrics.lcp=e.startTime;
              if(type==='longtask') metrics.blocking.push([e.startTime,e.duration]);
            }
          }).observe({type,buffered:true});
        }
      });
      await page.goto(new URL('ru/'+(route?route+'/':''),base).href);
      await ready(page,route);
      await page.waitForTimeout(1500);
      runs.push(await page.evaluate(()=>{
        const {cls,lcp,blocking}=window.metrics;
        const resources=performance.getEntriesByType('resource');
        const fcp=performance.getEntriesByName('first-contentful-paint')[0]?.startTime;
        const js=resources.filter(r=>r.name.endsWith('.js')).reduce((s,r)=>s+r.decodedBodySize,0);
        return {fcp,lcp,cls,blockingAfterFCP:blocking.reduce((s,[t,d])=>s+Math.max(0,t+d-Math.max(t,fcp)-50),0),
          requests:resources.length+1,js,fonts:resources.filter(r=>/\.woff/.test(r.name)).length};
      }));
      await page.close();
    }
    const median=Object.fromEntries(Object.keys(runs[0]).map(k=>[k,runs.map(r=>r[k]).sort((a,b)=>a-b)[1]]));
    results.runs[route||'home']={runs,median};
    console.log(route||'home',median);
    await writeFile(output+'/metrics.json',JSON.stringify(results,null,2));
  }
});
