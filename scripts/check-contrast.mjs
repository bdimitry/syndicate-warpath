import {withBrowser,isolate,ready,output} from './audit-browser.mjs';
import {allPages} from '../src/siteRoutes.js';
import {writeFile} from 'node:fs/promises';
// Check solid surfaces and both ends of the dark research gradient.
// Photos, arbitrary gradients and transient overlays still need manual review.
const issues=new Map();
await withBrowser(async(browser,base)=>{
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  await isolate(page,base);
  for(const route of allPages){
    await page.goto(new URL('ru/'+(route?route+'/':''),base).href);
    await ready(page,route);
    const found=await page.evaluate(()=>{
      const lum=color=>{
        const ch=color.match(/\d+/g).map(x=>+x/255).map(x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4));
        return .2126*ch[0]+.7152*ch[1]+.0722*ch[2];};
      const problems=[];
      for (const el of document.querySelectorAll('body *')){
        if(![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||!el.getClientRects().length||el.closest('dialog:not([open])')||el.matches('option,script,noscript')) continue;
        const css=getComputedStyle(el);
        let backgrounds=[];
        for(let p=el;p;p=p.parentElement){
          const style=getComputedStyle(p);
          if (p.classList.contains('research-roadmap') && style.backgroundImage.startsWith('linear-gradient(')) {
            backgrounds=style.backgroundImage.match(/rgb\([^)]+\)/g)??[];
            if(backgrounds.length!==2)throw Error('Review research gradient stops');
            break;
          }
          if(style.backgroundImage!=='none'||style.opacity!=='1')break;
          if(style.backgroundColor!=='rgba(0, 0, 0, 0)'){if(style.backgroundColor.startsWith('rgb('))backgrounds=[style.backgroundColor]; break;}
        }
        if(!backgrounds.length||!css.color.startsWith('rgb('))continue;
        const a=lum(css.color),r=Math.min(...backgrounds.map(lum).map(b=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05)));
        if(r<((parseFloat(css.fontSize)>=24||parseInt(css.fontWeight)>=700&&parseFloat(css.fontSize)>=18.66)?3:4.5))
          problems.push([r.toFixed(2),el.parentElement.className,el.tagName,el.className,css.color,backgrounds.join('/'),el.innerText.trim().slice(0,28)]);
      }return problems;
    });
    for(const item of found)issues.set(item.slice(0,-1).join('|'),[route,...item]);
  }
  await writeFile(output+'/contrast.json',JSON.stringify([...issues.values()],null,1));
  console.log(allPages.length+' routes, '+issues.size+' low contrast styles in Russian at 1366px');
  if (issues.size) process.exitCode=1;
})
