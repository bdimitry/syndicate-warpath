import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {siteUrl} from '../site.config.js';
import {direction, localeCodes} from '../src/languages.js';
import {redirects} from '../src/redirects.js';
import {allPages, privatePages} from '../src/siteRoutes.js';

// Read the generated HTML, not a hydrated browser DOM. The templates and React
// serialize attributes with quoted values. No network or running server is used.
const read = path => readFileSync(join('dist', path), 'utf8');
const absolute = path => new URL(path, siteUrl).href;
const route = (lang, page) => lang + '/' + (page ? page + '/' : '');
const decode = text => text.replace(/&(amp|lt|gt|quot|#39|#x27);/g, (_,key) =>
  ({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'",'#x27':"'"})[key]);
const plain = html => decode(html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim());
const tags = (html, name) => [...html.matchAll(new RegExp('<'+name+'\\b[^>]*>', 'gi'))].map(([tag]) =>
  Object.fromEntries([...tag.matchAll(/\s([\w:-]+)="([^"]*)"/g)].map(([,key,value]) => [key,decode(value)])));
const paths = new Map([['', {lang:'en',page:''}]]);
for (const lang of localeCodes) {
  for (const page of allPages) paths.set(route(lang,page),{lang,page});
}
paths.set('404.html', {lang:'en',page:'404'});
const expected = new Set();
const ids = new Map();
const links = [];
const errors = [];
const labels = new Map();
const guideLayouts = new Map();
const outgoing = new Map();
const check = (ok, path, message) => {
  if (!ok) errors.push((path || '/')+' '+message);
};
const validText = text => text?.trim() && !/\b(undefined|null)\b|\uFFFD|\{\{[^}]+\}\}/.test(text);

for (const [path,{lang,page}] of paths) {
  const url = absolute(path);
  const canonical = page === '404' ? url : absolute(route(lang,page));
  const isPrivate = privatePages.includes(page) || page === '404';
  if (!isPrivate) expected.add(canonical);
  const html = read(page === '404' ? path : path+'index.html');
  if (!path) {
    const canonicals = tags(html,'link').filter(tag=>tag.rel==='canonical');
    const fallback = tags(html,'a')[0]?.href;
    check(canonicals.length===1 && canonicals[0].href===canonical &&
      fallback==='./en/' && html.includes('<noscript><meta http-equiv="refresh" content="0;url=./en/"></noscript>') &&
      !html.includes('<main'),path,'invalid language redirect');
    outgoing.set(url,[fallback]);
    continue;
  }
  const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? '';
  const [root] = tags(html,'html');
  check(root?.lang === lang && root?.dir === direction(lang), path, 'wrong lang or dir');
  const metadata = tags(head,'meta');
  const meta = key => {
    const items = metadata.filter(tag => (tag.property ?? tag.name) === key);
    check(items.length === 1, path, 'expected one '+key);
    return items[0]?.content;
  };
  const titles = [...head.matchAll(/<title>([\s\S]*?)<\/title>/gi)];
  const title = decode(titles[0]?.[1] ?? '');
  const description = meta('description');
  if (!isPrivate) {
    const schema = JSON.parse(head.match(/<script type="application\/ld\+json">(.+?)<\/script>/)?.[1] || '{}');
    check(schema.url === canonical && schema.name === title && schema.description === description &&
      schema.inLanguage === lang && schema['@type'] === 'WebPage', path, 'page schema');
  }
  check(titles.length === 1 && validText(title) && validText(description), path, 'title or description');
  if (!isPrivate && path) {
    for (const [kind,value] of Object.entries({title,description})) {
      const key = lang+':'+kind+':'+value;
      check(!labels.has(key),path,'duplicate '+kind+' with '+labels.get(key));
      labels.set(key,path);
    }
  }
  const robots = metadata.filter(item => item.name === 'robots').map(item => item.content).join(',');
  check(/\b(noindex|none)\b/i.test(robots) === isPrivate,path,'unexpected indexing policy');
  const headLinks = tags(head,'link');
  const canonicals = headLinks.filter(tag => tag.rel === 'canonical');
  check(canonicals.length === 1 && canonicals[0].href === canonical, path, 'canonical');
  const alternates = headLinks.filter(tag => tag.rel === 'alternate' && tag.hreflang);
  check(alternates.length === (isPrivate ? 0 : localeCodes.length+1),path,'alternate count');
  for (const code of isPrivate ? [] : [...localeCodes,'x-default']) {
    const target = route(code === 'x-default' ? 'en' : code,page);
    check(alternates.some(link => link.hreflang === code && link.href === absolute(target)),path,'hreflang '+code);
  }
  check(meta('og:type') === 'website' && meta('og:url') === canonical,path,'Open Graph type or URL');
  check(meta('og:title') === title && meta('og:description') === description,path,'Open Graph title or description');
  const image = meta('og:image');
  check(image?.startsWith(siteUrl.href) && /\.(png|jpe?g|webp)$/i.test(image),path,'Open Graph image');
  if (image) links.push([path, image]);

  const staticHtml = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
  const mains = [...staticHtml.matchAll(/<main\b[^>]*>([\s\S]*?)<\/main>/gi)];
  const main = mains[0]?.[1] ?? '';
  const headings = [...main.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)];
  check(mains.length === 1 && tags(staticHtml,'h1').length === 1 && headings[0]?.[1] === '1',path,'main or H1');
  check(plain(main).length > plain(headings[0]?.[2] ?? '').length && validText(plain(main)),path,'empty or unresolved static content');
  for (const [i,[,level,text]] of headings.entries()) {
    check(plain(text) && (!i || +level <= +headings[i-1][1]+1),path,'empty heading or skipped level at H'+level);
  }
  const anchors = [...staticHtml.matchAll(/<[a-z][^>]*?\sid="([^"]+)"/gi)].map(match => decode(match[1]));
  check(new Set(anchors).size === anchors.length,path,'duplicate IDs');
  const spans = tags(main,'span');
  const shots = spans.filter(tag=>tag.class==='part-shot-image');
  const markers = spans.filter(tag=>tag.class==='part-shot-marker').map(tag=>tag.style);
  check(shots.every(tag=>tag.dir==='ltr'),path,'screenshot direction');
  check(markers.every(style=>/^left:[\d.]+%;top:[\d.]+%$/.test(style)),path,'invalid marker');
  const explanations = tags(main,'details').filter(tag=>tag.class==='why-box').length;
  const layout = JSON.stringify([shots.length,markers,explanations]);
  if (!guideLayouts.has(page)) guideLayouts.set(page,layout);
  check(guideLayouts.get(page)===layout,path,'inconsistent annotations or explanation count');
  ids.set(url,new Set(anchors));
  const anchorsOnPage = tags(staticHtml,'a');
  outgoing.set(url, anchorsOnPage.map(({href}) => href).filter(Boolean));
  for (const {href} of anchorsOnPage) {
    check(href && href !== '#',path,'empty link');
    if (href) links.push([path,href]);
  }
  for (const img of tags(staticHtml,'img')) {
    check(img.src && 'alt' in img,path,'missing image source or alt attribute');
    if (img.src) links.push([path,img.src]);
  }
  for (const item of headLinks.filter(tag => tag.rel === 'stylesheet')) links.push([path,item.href]);
  for (const item of tags(html,'script')) if (item.src) links.push([path,item.src]);
}

for (const [path,href] of links) {
  if (!URL.canParse(href,absolute(path))) { check(false,path,'invalid URL'); continue; }
  const target = new URL(href,absolute(path));
  if (target.origin !== siteUrl.origin) continue;
  const destination = target.origin+target.pathname;
  if (ids.has(destination)) {
    if (target.hash) check(ids.get(destination).has(decodeURIComponent(target.hash.slice(1))),path,'missing anchor '+href);
  } else {
    const localFile = decodeURIComponent(target.pathname.slice(siteUrl.pathname.length));
    check(target.pathname.startsWith(siteUrl.pathname) && !localFile.endsWith('/') &&
      !localFile.includes('..') && existsSync(join('dist',localFile)),path,'missing local target '+href);
  }
}
const generated = readdirSync('dist',{recursive:true}).filter(name => /(^|[\\/])index\.html$/.test(name));
for (const lang of localeCodes) for (const [oldPage,target] of Object.entries(redirects)) {
  const path = route(lang,oldPage);
  const url = absolute(route(lang,target));
  const html = read(path+'index.html');
  check(expected.has(url) && !expected.has(absolute(path)) &&
    tags(html,'meta').some(tag=>tag['http-equiv']==='refresh' && tag.content==='0;url='+url) &&
    tags(html,'link').some(tag=>tag.rel==='canonical' && tag.href===url) &&
    tags(html,'a')[0]?.href===url,path,'invalid redirect');
}
check(generated.length === paths.size - 1 + localeCodes.length*Object.keys(redirects).length,'dist','unexpected route count');
const sitemap = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => decode(match[1]));
check(sitemap.length === expected.size && new Set(sitemap).size === expected.size,'sitemap.xml','missing or duplicate entries');
for (const canonical of expected) check(sitemap.includes(canonical),'sitemap.xml','missing '+canonical);
const reachable = new Set([absolute('')]);
for (const source of reachable) {
  for (const href of outgoing.get(source) ?? []) {
    if (!URL.canParse(href,source)) continue;
    const target = new URL(href,source);
    target.hash = '';
    if (expected.has(target.href)) reachable.add(target.href);
  }
}
for (const url of expected) check(reachable.has(url),url,'unreachable from homepage via HTML links');
check(read('sitemap.txt').trim() === sitemap.join('\n'),'sitemap.txt','differs from XML');
const robots = read('robots.txt');
const maps = [...robots.matchAll(/^\s*Sitemap:\s*(\S+)/gim)].map(match => match[1]);
check(maps.length === 1 && maps[0] === absolute('sitemap.xml'),'robots.txt','sitemap URL');
check(/^User-agent:\s*\*\s*$/im.test(robots) && !/^Disallow:\s*\/\s*$/im.test(robots),'robots.txt','crawler access');

if (errors.length) {
  console.error(errors.slice(0,30).join('\n'));
  throw new Error(errors.length+' static SEO issues in '+paths.size+' documents.');
}
console.log('Checked '+paths.size+' static HTML documents, '+expected.size+' canonical sitemap URLs and '+links.length+' references.');
