import React, {useEffect,useState} from 'react';
import {content,languages} from './content';
import {direction} from './languages';
import {GuideAdminProvider} from './features/builds/GuideBuildActions';
import SiteNavigation from './SiteNavigation';
import FieldHub from './FieldHub';
import {sponsors} from './Sponsors';
import {Breadcrumbs, GuideLinks, LanguageLinks} from './SiteMap';
import {privatePages, pageUrl} from './siteRoutes';
import {AccountAction, adminCopy} from './features/admin/Admin';

const themeLabels={
  ru:['Тема','Штаб','Тактика','Хроники'], en:['Theme','Command','Tactical','Chronicles'],
  de:['Design','Zentrale','Taktik','Chronik'], fr:['Thème','Quartier général','Tactique','Chroniques'],
  "fa":["موضوع","فرمان","تاکتیکی","تواریخ"],
  ar:['المظهر','القيادة','التكتيك','السجلات'], vi:['Giao diện','Chỉ huy','Chiến thuật','Biên niên'],
  pl:['Motyw','Sztab','Taktyka','Kroniki'], pt:['Tema','Comando','Tática','Crônicas']
};
function ThemePicker({lang}){
  const [label,...names]=themeLabels[lang];
  const [theme,setTheme]=useState(()=>typeof document==='undefined'?'command':document.documentElement.dataset.theme||'command');
  useEffect(()=>{
    document.documentElement.dataset.theme=theme;
    document.querySelector('meta[name="theme-color"]').content=getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
    try{localStorage.setItem('syndicate-theme',theme)}catch{}
  },[theme]);
  return <select className="theme-picker" aria-label={label} title={label} value={theme} onChange={event=>setTheme(event.target.value)}>
    {['command','tactical','chronicles'].map((key,i)=><option key={key} value={key}>{names[i]}</option>)}
  </select>;
}

import {loadLocales} from './loadLocales';
const seo = loadLocales(import.meta.glob('./features/seo/locales/*.json', {eager:true, import:'default'}));

export function pageMetadata(lang, page, summaries) {
  const meta = seo[lang][page];
  if (meta) {
    const [headline, description] = meta;
    return {title:headline.includes('SyndiCate') ? headline : headline+' | SyndiCate', description};
  }
  const guide = summaries[lang][page];
  if(page==='404')return {title:content[lang].notFound+' | SyndiCate Warpath',description:content[lang].notFound};
  return {
    title: guide ? `${guide.title} | SyndiCate Warpath` : `SyndiCate Warpath | ${content[lang].nav[0]}`,
    description: guide ? (page === 'builder' || !guide.intro ? guide.title + ' · ' : '') + (guide.intro || content[lang].intro) : content[lang].intro,
  };
}

export default function App({initialLanguage, page, Guide, summaries}) {
  const [lang,setLang] = useState(initialLanguage);
  const t = content[lang];
  const home = pageUrl(lang);
  const guides = summaries[lang];
  const publicGuide = page && page !== "404" && !privatePages.includes(page);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = direction(lang);
    document.documentElement.dataset.ready = lang;
    const {title,description} = pageMetadata(lang,page,summaries);
    document.title = title;
    document.querySelector('meta[name="description"]').content = description;
    const ogTitle = document.querySelector('meta[property="og:title"]');
    const ogDescription = document.querySelector('meta[property="og:description"]');
    if (ogTitle) ogTitle.content = title;
    if (ogDescription) ogDescription.content = description;
    try { localStorage.setItem('syndicate-language',lang); } catch {}
  }, [lang,page,summaries]);

  useEffect(() => {
    document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'});
  }, []);

  function changeLanguage(nextLanguage) {
    const url = new URL(location.href);
    if(page!=='404') url.pathname = pageUrl(nextLanguage,page);
    url.searchParams.delete('lang');
    url.searchParams.delete('page');
    history.replaceState(history.state,'',url);
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical && page!=='404') {
      canonical.href = new URL(url.pathname,canonical.href).href;
      document.querySelector('meta[property="og:url"]')?.setAttribute('content',canonical.href);
    }
    setLang(nextLanguage);
  }

  return <>
    <a className="skip" href={page ? '#guide' : '#manual'}>{t.skip}</a>
    <header className="header">
      <a className="brand" href={home} aria-label="SyndiCate"><span>SyndiCate<small>{t.allianceLabel}</small></span></a>
      <nav aria-label={t.nav[0]}>
        {['manual','approach','alliance'].map((id,index) => <a key={id} href={`${home}#${id}`}>{t.nav[index]}</a>)}
      </nav>
      <SiteNavigation lang={lang} page={page} homeLabels={t.nav} guides={guides}/>
      <div className="preferences"><ThemePicker lang={lang}/><div className="language">
        <select aria-label={t.language} value={lang} onChange={event => changeLanguage(event.target.value)}>
          {Object.entries(languages).map(([code,name]) => <option key={code} value={code} lang={code}>{name}</option>)}
        </select>
      </div></div>
      <a className="header-admin" href={pageUrl(lang,'admin')} aria-label={adminCopy[lang].menu} aria-current={page==='admin'?'page':undefined}>{adminCopy[lang].navAdmin}</a>
    </header>
    {publicGuide && <Breadcrumbs lang={lang} title={guides[page].title}/>}
    {['officers','builds','builder','admin','quiz','traffic','skill-analogs','official-builder'].includes(page) &&
      <noscript><p className="section">{t.requiresJs}</p></noscript>}
    {page==='404' ? <main className="section" id="guide"><h1>{t.notFound}</h1><a className="text-link" href={home}>{t.backHome}</a></main> :
      ['tanks','infantry','artillery','aircraft','naval','builds','recommendations'].includes(page)?<GuideAdminProvider><Guide lang={lang} guides={guides}/></GuideAdminProvider>:Guide ? <Guide lang={lang} guides={guides} summaries={summaries} traffic={page==='traffic'}/> : <FieldHub lang={lang} guides={guides}/>}
    {publicGuide && <GuideLinks lang={lang} page={page} guides={guides}/>}
    {publicGuide && <LanguageLinks lang={lang} page={page}/>}
    <footer>
      <a className="footer-sponsors" href={pageUrl(lang,"sitemap")}>{guides.sitemap.title}</a>
      <a className="footer-brand" href={home}>SyndiCate<span>{t.brandLine}</span></a>
      <p>{t.footer}</p>
      <a className="footer-sponsors" href={pageUrl(lang, 'sponsors')} aria-current={page === 'sponsors' ? 'page' : undefined}>{sponsors[lang].title}</a>
      <span>© {new Date().getFullYear()} SyndiCate</span>
      <AccountAction lang={lang}/>
    </footer>
  </>;
}
