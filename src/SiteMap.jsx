import React from 'react';
import {languages, direction} from './languages';
import {allPages, privatePages, pageUrl} from './siteRoutes';

export const mapLabels = {
  ru: ['Карта сайта', 'Главная', 'По теме'],
  en: ['Site map', 'Home', 'Related guides'],
  de: ['Sitemap', 'Startseite', 'Passende Anleitungen'],
  "fa":["نقشه سایت","صفحه اصلی","راهنماهای مرتبط"],
  ar: ['خريطة الموقع', 'الرئيسية', 'أدلة ذات صلة'],
  fr: ['Plan du site', 'Accueil', 'Guides associés'],
  pl: ['Mapa strony', 'Strona główna', 'Powiązane poradniki'],
  pt: ['Mapa do site', 'Início', 'Guias relacionados'],
  vi: ['Sơ đồ trang', 'Trang chủ', 'Hướng dẫn liên quan'],
};

const related = {
  vip: ['research', 'construction', 'units'],
  construction: ['research', 'units', 'vip'], research: ['construction', 'units', 'events'],
  events: ['research', 'units'], units: ['research', 'parts', 'officers'],
  parts: ['units', 'damage', 'builds'], damage: ['combat', 'parts'],
  combat: ['damage', 'recommendations'], officers: ['recommendations', 'builds', 'parts'],
  builds: ['officers', 'parts', 'builder'], builder: ['officers', 'builds'],
  recommendations: ['officers', 'builds', 'combat'],
};
const branches = ['tanks', 'aircraft', 'artillery', 'infantry', 'naval'];

export function GuideLinks({lang, page, guides}) {
  const pages = branches.includes(page) ? ['officers', 'parts', 'builds'] : related[page];
  if (!pages) return null;
  return <nav className="guide-crosslinks" aria-label={mapLabels[lang][2]}>
    <strong>{mapLabels[lang][2]}</strong>
    {pages.map(key => <a key={key} href={pageUrl(lang,key)}>{guides[key].title}</a>)}
  </nav>;
}

export function Breadcrumbs({lang, title}) {
  return <ol className="guide-trail" itemScope itemType="https://schema.org/BreadcrumbList">
    <li itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem">
      <a itemProp="item" href={pageUrl(lang)}><span itemProp="name">{mapLabels[lang][1]}</span></a>
      <meta itemProp="position" content="1"/>
    </li>
    <li itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem">
      <span itemProp="name">{title}</span><meta itemProp="position" content="2"/>
    </li>
  </ol>;
}

export function LanguageLinks({lang, page}) {
  return <div className="guide-languages">
    {Object.entries(languages).map(([code,name]) =>
      <a key={code} lang={code} hrefLang={code} dir={direction(code)} href={pageUrl(code,page)}
        aria-current={code === lang ? 'page' : undefined}>{name}</a>)}
  </div>;
}

const publicPages = allPages.filter(key => key !== 'sitemap' && !privatePages.includes(key));

export default function SiteMap({lang, summaries}) {
  const codes = [lang, ...Object.keys(languages).filter(code => code !== lang)];
  return <main id="guide" className="guide-directory">
    <h1>{mapLabels[lang][0]}</h1>
    <div>{codes.map(code => <section key={code} lang={code} dir={direction(code)}>
      <h2>{languages[code]}</h2>
      {publicPages.map(key => <a key={key} href={pageUrl(code,key)}>
        {key ? summaries[code][key].title : mapLabels[code][1]}
      </a>)}
    </section>)}</div>
  </main>;
}
