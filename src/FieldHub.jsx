import React, {useState} from 'react';
import {loadLocales} from './loadLocales';
import {pageUrl} from './siteRoutes';
import {LanguageLinks} from './SiteMap';
import {content} from './content';
import {rationale} from './rationale';
import {edition, chapterCaptions} from './edition';
import Why from './Why';

const calculatorCopy = loadLocales(import.meta.glob('./features/building-calculator/locales/*.json', {eager:true, import:'default'}));
const chapters = ['research','construction','units','parts','events'];
const resources = ['vip','officers','builds','builder','combat','damage','quiz'];

export default function FieldHub({lang, guides}) {
  const t = content[lang];
  const words = edition(lang);
  const captions = chapterCaptions(lang);
  const [selected, select] = useState(0);
  const route = chapters[selected];
  const link = id => pageUrl(lang,id);
  const arrow = <span className="next" aria-hidden="true">→</span>;
  return <main className="edition">
    <section className="family-cover">
      <div className="family-art" role="img" aria-label="SyndiCate Family"/>
      <div>
        <h1>{t.title[0]} <em>{t.title[1]}</em></h1>
        <p>{words.intro}</p>
        <a href="#manual">{words.browse} ↓</a>
      </div>
    </section>
    <div className="shortcuts scene">
      <a href={link('recommendations')}>{words.pairs} {arrow}</a>
      <a href={link('construction')+'#construction-calculator'}>{calculatorCopy[lang][0]} {arrow}</a>
    </div>
    <section id="manual">
      <h2>{words.guides}</h2>
      <div className="chapter-layout">
        <div className="chapter-list">
          {chapters.map((id,i)=><button type="button" key={id} aria-pressed={selected===i}
            aria-controls="chapter-preview" onClick={()=>select(i)}>
            <span aria-hidden="true">0{i+1}</span>{words[id]}
          </button>)}
        </div>
        <div id="chapter-preview" aria-live="polite">
          <a className="preview scene" data-chapter={selected} href={link(route)}>
            <h3>{words[route]}</h3><p>{captions[selected]}</p>
            <span>{words.read} {arrow}</span>
          </a>
        </div>
      </div>
      <div className="folio">
        {chapters.map((id,i)=><a key={id} href={link(id)}>
          <span className="painting" style={{'--row':i}}/>
          <div><h3>{words[id]}</h3><p>{captions[i]}</p></div>
          <i aria-hidden="true">0{i+1}</i>
        </a>)}
      </div>
    </section>
    <nav id="tools" aria-label={words.tools}>
      {resources.map(id=><a key={id} href={link(id)}>{words[id] || guides[id].title}</a>)}
    </nav>
    <section id="alliance" className="scene">
      <div><h2>{words.about}</h2><p>{t.body}</p></div>
    </section>
    <details id="approach">
      <summary>{t.nav[1]}</summary><h3>{t.manifest}</h3>
      <Why lang={lang}>{rationale[lang].home}</Why>
    </details>
    <LanguageLinks lang={lang} page=""/>
  </main>;
}
