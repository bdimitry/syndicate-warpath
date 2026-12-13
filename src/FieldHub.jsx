import {loadLocales} from './loadLocales';
import {pageUrl} from './siteRoutes';
import React from 'react';
import {content, languages} from './content';
import {rationale} from './rationale';
import Why from './Why';
const calculatorCopy = loadLocales(import.meta.glob('./features/building-calculator/locales/*.json', {eager:true, import:'default'}));

const labels = loadLocales(import.meta.glob('./features/field-hub/locales/*.json', {eager:true, import:'default'}));
const categories=[
  ['officers','recommendations','builds','builder'],
  ['construction','research','units','parts'],
  ['events','combat','damage','quiz']
];

export default function FieldHub({lang, setLang, guides}) {
  const t = content[lang];
  const [headquarters, builds, development, tools, calculatorInfo] = labels[lang];
  const link = route => pageUrl(lang, route);
  const calculator = `${link('construction')}#construction-calculator`;
  return <main className="dispatch">
    <section className="dispatch-cover">
      <img src={import.meta.env.BASE_URL + 'alliance-cover.jpg'} width="1827" height="861" alt="" fetchPriority="high"/>
      <div className="dispatch-copy"><p className="imprint">WARPATH / {headquarters}</p>
        <h1>{t.title[0]} <em>{t.title[1]}</em></h1>
        <p>{t.intro}</p><a href="#manual">{t.nav[0]} ↓</a>
      </div>
    </section>
    <div className="dispatch-inner">
      <div className="dispatch-actions">
        <a className="dispatch-feature" href={link('recommendations')}>
          <div className="dispatch-faces" aria-hidden="true">{['liberty-blaze','madame-vindicta','steel-commodore'].map(name=><img key={name} alt="" src={import.meta.env.BASE_URL+'officers/'+name+'.png'}/>)}</div>
          <strong>{guides.recommendations.title}</strong><span aria-hidden="true">↗</span>
        </a>
        <a className="dispatch-calc" href={calculator}><div><strong>{calculatorCopy[lang][0]}</strong><p>{calculatorInfo}</p></div><span aria-hidden="true">↗</span></a>
      </div>
      <section id="manual" className="dispatch-manual"><h2>{t.nav[0]}</h2>
        <div className="manual-directory">{categories.map((routes,i)=><div key={routes[0]}>
          <h3><span aria-hidden="true">0{i+1}</span>{[builds,development,tools][i]}</h3>
          {routes.map(route=><a key={route} href={link(route)}>{guides[route].title}<span aria-hidden="true">↗</span></a>)}
        </div>)}</div>
      </section>
      <section id="approach" className="dispatch-editorial"><h2>{t.manifest}</h2><div><p>{t.body}</p><Why lang={lang}>{rationale[lang].home}</Why></div></section>
      <section id="alliance" className="dispatch-alliance"><h2>{t.about}</h2><div className="language-links">{Object.entries(languages).map(([code,name])=><button type="button" key={code} lang={code} aria-pressed={lang===code} onClick={()=>setLang(code)}>{name}</button>)}</div></section>
    </div>
  </main>;
}
