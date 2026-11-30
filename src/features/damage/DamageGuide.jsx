import React from 'react';
import {pageUrl} from '../../siteRoutes';
import {damageCopy,definition,termName} from './data';

export default function DamageGuide({lang}){
  const t=damageCopy[lang];
  return <main id="guide" className="guide research-guide">
    <div className="guide-cover section"><p className="eyebrow">SYNAPSE QUIZ · WARPATH</p><h1>{t.title}</h1><p className="intro">{t.intro}</p></div>
    <div className="guide-layout section"><aside><nav aria-label={t.title}>{['rate','bonuses','hits','modifiers'].map(key=><a key={key} href={'#'+key}>{t[key]}</a>)}</nav></aside><article>
      <section id="rate"><h2>{t.rate}</h2><p>{t.formula}</p><p>{t.example}</p><p><bdi dir="ltr">DPS = 2400 ÷ 12 = 200</bdi><br/><bdi dir="ltr">DPM = 200 × 60 = 12 000</bdi></p></section>
      <section id="bonuses"><h2>{t.bonuses}</h2><p>{t.stacking}</p><p><bdi dir="ltr">100 × (1 + 0.20 + 0.10) = 130</bdi><br/><bdi dir="ltr">100 × 1.20 × 1.10 = 132</bdi></p></section>
      {[[2,0,1,3,4,5,6,7,8,9],[10,11,12,13,14,15,16,17,18,19]].map((ids,index)=>{
        const section=index?'modifiers':'hits';
        return <section key={section} id={section}><h2>{t[section]}</h2><dl className="parts-choices">{ids.map(i=><div key={i}><dt><bdi>{termName(lang,i)}</bdi></dt><dd>{definition(lang,i)}</dd></div>)}</dl></section>;
      })}
      <p className="lesson-source">Synapse Quiz — Warpath · {t.round1} / {t.round2}</p><a className="button" href={pageUrl(lang,'quiz')+'?topic=synapse'}>{t.test}</a>
    </article></div></main>;
}

