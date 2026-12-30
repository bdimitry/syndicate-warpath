import React from 'react';
import {pageUrl} from '../../siteRoutes';
import {construction} from '../../construction';
import LevelTable from './LevelTable';
import {vip} from './data';
import Shop from './Shop';
import './vip.css';

export default function VipGuide({lang}) {
  const t = vip[lang];
  const {back,toc} = construction[lang];
  return <main id="guide" className="guide vip-guide">
    <div className="guide-cover section">
      <a className="text-link" href={pageUrl(lang)}>{back}</a>
      <p className="eyebrow">SYNDICATE / VIP</p>
      <h1>{t.title}</h1><p className="intro">{t.intro}</p>
    </div>
    <div className="guide-layout section">
      <aside><p className="eyebrow">{toc}</p><nav aria-label={toc}>
        {['benefits','levels','shop'].map((key,i)=><a key={key} href={'#vip-'+key}><span>0{i+1}</span>{t[key]}</a>)}
      </nav></aside>
      <article>
        <section id="vip-benefits"><h2>{t.benefits}</h2>
          {t.why.map(text=><p key={text}>{text}</p>)}
        </section>
        <LevelTable t={t} lang={lang}/>
        <Shop t={t} lang={lang}/>
      </article>
    </div>
  </main>;
}
