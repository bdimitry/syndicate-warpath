// Optional audit dependencies live under .work/audit/lab, outside of the app.
import {createRequire} from 'node:module';
import {dirname, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {preview} from 'vite';
import {siteUrl} from '../site.config.js';
import {before, output, isolate, ready} from './audit-browser.mjs';

const lab = createRequire(new URL('../.work/audit/lab/package.json',import.meta.url));
const optional = async name=>(await import(pathToFileURL(lab.resolve(name)).href)).default;
const lighthouse = await optional('lighthouse');
const puppeteer = await optional('puppeteer-core');
const vitals = await readFile(join(dirname(lab.resolve('web-vitals')), 'web-vitals.iife.js'),'utf8');
const runs = process.argv.includes('--quick') ? 1 : 3;
const executablePath=process.env.CHROMIUM_EXECUTABLE || chromium.executablePath();
const result = {runs,profile:'Lighthouse mobile simulated',routes:{},catalogINP:[]};
const server=await preview({build:{outDir:before?'.work/audit/before':'dist'},preview:{host:'127.0.0.1',port:0,open:false}});
const base=new URL(siteUrl.pathname,server.resolvedUrls.local[0]);
const url=route=>new URL('ru/'+(route?route+'/':''),base).href;
await mkdir(output,{recursive:true});
const save=()=>writeFile(output+'/lab'+(runs===1?'-quick':'')+'.json', JSON.stringify(result,null,2)+'\n');
let browser;
try {
  browser=await puppeteer.launch({headless:true,executablePath,args:['--disable-background-networking']});
  result.chromium=await browser.version();
  for (const route of ['','officers','tanks']) {
    const values=result.routes[route||'home']=[];
    for (let i=0;i<runs;i++) {
      const page=await browser.newPage();
      await page.setRequestInterception(true);
      page.on('request',request=>{
        const loc=new URL(request.url());
        if(loc.origin===base.origin && request.method()==='GET') return request.continue();
        if(/\/(api\/(ready|visits)|builds|skill_analogs|archived_guide_variants)$/.test(loc.pathname))
          return request.respond({status:200,contentType:'application/json',body:'[]',headers:{'access-control-allow-origin':'*'}});
        return request.abort();
      });
      const {lhr}=await lighthouse(url(route),{output:'json',logLevel:'error',onlyCategories:['performance']},undefined,page);
      assert(!lhr.runtimeError,lhr.runtimeError?.message);
      assert.equal(lhr.finalDisplayedUrl,url(route));
      result.lighthouse=lhr.lighthouseVersion;
      const metrics={score:Math.round(lhr.categories.performance.score*100)};
      for(const [key,name] of Object.entries({fcp:'first-contentful-paint',lcp:'largest-contentful-paint',cls:'cumulative-layout-shift',tbt:'total-blocking-time'})) {
        const value=lhr.audits[name].numericValue;
        assert(Number.isFinite(value),name);
        metrics[key]=Number(value.toFixed(key==='cls'?4:0));
      }
      console.log(route||'home',metrics);
      values.push(metrics);
      await page.close();
      await save();
    }
  }
  await browser.close();
  browser=await chromium.launch({executablePath});
  for(let i=0;i<runs;i++) {
    const page=await browser.newPage({viewport:{width:390,height:844}});
    await isolate(page,base);
    await page.addInitScript({content:vitals+'\nwebVitals.onINP(m=>window.testINP=m.value,{reportAllChanges:true,durationThreshold:0});'});
    await page.goto(url('officers'));
    await ready(page,'officers');
    const search=page.locator('.build-filters input');
    await search.click();
    await search.pressSequentially('а',{delay:100});
    await search.press('Backspace');
    await page.locator('.officer-roster button').nth(1).click();
    await page.locator('#officer-detail').waitFor();
    await page.waitForFunction(()=>Number.isFinite(window.testINP));
    await page.waitForTimeout(1000);
    const value=await page.evaluate(()=>window.testINP);
    result.catalogINP.push(value);
    console.log('INP (synthetic, unthrottled)',value);
    await page.close();
    await save();
  }
} finally {
  await browser?.close();
  server.httpServer.closeAllConnections();
  await new Promise(resolve=>server.httpServer.close(resolve));
}
