import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {createServer} from 'vite';
import {siteUrl} from '../site.config.js';
import {localeCodes as locales, direction} from '../src/languages.js';
import {redirects} from '../src/redirects.js';
import {privatePages} from '../src/siteRoutes.js';

const escape = value => value.replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const localizedPath = (lang,page) => lang + '/' + (page ? page + '/' : '');
const absolute = path => new URL(path,siteUrl).href;
const template = await readFile('dist/index.html','utf8');
const vite = await createServer({base:siteUrl.pathname,server:{middlewareMode:true,ws:false,watch:null},appType:'custom'});
try {
  const {renderPage,summaries,guidePages} = await vite.ssrLoadModule('/src/prerender.jsx');
  const navData = JSON.stringify(summaries).replaceAll('<','\\u003c');
  const sitemap = [];
  async function writePage(lang,page,path) {
    const {title,description,body} = await renderPage(lang,page);
    const canonical = absolute(path);
    const hidden = privatePages.includes(page) || page === '404';
    const alternates = locales.map(code => `<link rel="alternate" hreflang="${code}" href="${absolute(localizedPath(code,page))}">`);
    alternates.push(`<link rel="alternate" hreflang="x-default" href="${absolute(localizedPath('en',page))}">`);
    const schema = JSON.stringify({
      '@context':'https://schema.org', '@type':'WebPage', url:canonical,
      name:title, description, inLanguage:lang,
      isPartOf:{'@type':'WebSite', name:'SyndiCate Warpath', url:absolute('')}
    }).replaceAll('<','\\u003c');
    const metadata = [
      ...(hidden ? [] : ['<script type="application/ld+json">'+schema+'</script>']),
      `<link rel="canonical" href="${canonical}">`,
      ...(hidden ? ['<meta name="robots" content="noindex,follow">'] : alternates),
      '<meta property="og:type" content="website">',
      `<meta property="og:title" content="${escape(title)}">`,
      `<meta property="og:description" content="${escape(description)}">`,
      `<meta property="og:url" content="${canonical}">`,
      `<meta property="og:image" content="${absolute('syndicate-banner.png')}">`,
    ].join('\n');
    const html = template
      .replace(/<html\b[^>]*>/,`<html lang="${lang}" dir="${direction(lang)}">`)
      .replace(/<title>.*?<\/title>/,() => `<title>${escape(title)}</title>`)
      .replace(/<meta name="description"[^>]*>/,() => `<meta name="description" content="${escape(description)}">`)
      .replace('</head>',() => `${metadata}\n</head>`)
      .replace('<div id="root"></div>',() => `<div id="root">${body}</div><script type="application/json" id="guide-summaries">${navData}</script>`);
    if (page === '404') return writeFile('dist/404.html',html);
    const dir = join('dist',path);
    await mkdir(dir,{recursive:true});
    await writeFile(join(dir,'index.html'),html);
    if (path && !hidden) sitemap.push(canonical);
  }
  // main.jsx resolves saved preferences and legacy queries. Keep the fallback on this host for mirrors.
  const home = escape(absolute('en/'));
  const entry = template
    .replace('<html lang="ru"', '<html lang="en"')
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="SyndiCate Warpath"><link rel="canonical" href="${home}"><noscript><meta http-equiv="refresh" content="0;url=./en/"></noscript>`)
    .replace('<div id="root"></div>', '<div id="root"><a href="./en/">SyndiCate Warpath</a></div>');
  await writeFile('dist/index.html',entry);
  for (const lang of locales) {
    for (const [oldPage,target] of Object.entries(redirects)) {
      const dir = join('dist',localizedPath(lang,oldPage));
      const url = escape(absolute(localizedPath(lang,target)));
      const label = escape(summaries[lang][target].title);
      const html = [
        '<!doctype html><html lang="'+lang+'" dir="'+direction(lang)+'"><head><meta charset="utf-8">',
        '<meta http-equiv="refresh" content="0;url='+url+'">',
        '<link rel="canonical" href="'+url+'"><title>'+label+'</title></head>',
        '<body><a href="'+url+'">'+label+'</a></body></html>'
      ].join('');
      await mkdir(dir,{recursive:true});
      await writeFile(join(dir,'index.html'),html);
    }
    for (const page of ['',...guidePages]) await writePage(lang,page,localizedPath(lang,page));
  }
  await writeFile('dist/sitemap.txt', sitemap.join('\n') + '\n');
  const xmlEntries = sitemap.map(url => `  <url><loc>${escape(url)}</loc></url>`);
  await writeFile('dist/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlEntries.join('\n')}\n</urlset>\n`);
  await writePage('en','404','404.html');
  const robots = (await readFile('public/robots.txt','utf8')).replace(/^Sitemap:.*$/m,'Sitemap: '+absolute('sitemap.xml'));
  await writeFile('dist/robots.txt',robots);
  console.log(`Prerendered ${1+locales.length*(guidePages.length+1)} pages plus 404.html, ${sitemap.length} sitemap entries`);
} finally {
  await vite.close();
}
