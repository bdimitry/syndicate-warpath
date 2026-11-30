import {pageUrl} from './siteRoutes';
import React from 'react';
import {units} from './units';
import {tanks} from './tanks';
import Why from './Why';
import {rationale} from './rationale';
import PartScreenshot from './PartScreenshot';
import {screenshotCopy} from './partScreenshots';
import {unitScreenshots, unitScreenshotCopy} from './unitScreenshots';

function UnitScreenshot({id, lang}) {
  return <PartScreenshot
    screenshot={unitScreenshots[id]}
    copy={unitScreenshotCopy(lang, id)}
    labels={screenshotCopy[lang]}
    directory="units"
    width={1920}
    height={1080}
  />;
}

const tiers=['5.0','5.1','6.0','6.1','7.0','7.1','7.2'];
function TierExample({tier}) {
  const [rank, bars] = tier.split('.').map(Number);
  const stars = rank === 5 ? 'silver' : rank === 6 ? 'gold' : 'double-gold';
  return <span className="unit-tier-example" dir="ltr" aria-hidden="true">
    <span className={'tier-stars ' + stars}/>
    {bars > 0 && <span className={'tier-bars bars-' + bars}/>}
  </span>;
}

export default function UnitsGuide({lang}){const u=units[lang];const why=rationale[lang].units;return <main id="guide" className="guide"><div className="guide-cover section"><a className="text-link" href={pageUrl(lang)}>← {u.back}</a><p className="eyebrow">SYNDICATE / {u.tag}</p><h1>{u.title}</h1><p className="intro">{u.intro}</p></div><div className="guide-layout section"><aside><p className="eyebrow">{u.toc}</p><nav aria-label={u.toc}>{u.headings.map((h,i)=><a href={`#lesson-${i}`} key={h}><span>0{i+1}</span>{h}</a>)}</nav></aside><article><section id="lesson-0"><p className="eyebrow">01 / SYNDICATE FIELD MANUAL</p><h2>{u.headings[0]}</h2><p>{u.definition}</p><Why lang={lang}>{why.tiers}</Why><div className="tier-path" dir="ltr" aria-label={tiers.join(' → ')}>{tiers.map((t,i)=><React.Fragment key={t}><b>{t}</b>{i<6&&<span aria-hidden="true">→</span>}</React.Fragment>)}</div><div className="tier-table"><table><thead><tr>{u.columns.map(c=><th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{tiers.map((t,i)=><tr key={t}><th scope="row"><bdi>{t}</bdi></th><td><TierExample tier={t}/></td><td>{u.stars[i]}</td></tr>)}</tbody></table></div></section><section id="lesson-1"><h2>{u.headings[1]}</h2>{u.rules.map(([h,p],i)=><div key={h}><h3>{h}</h3><p>{p}</p><Why lang={lang}>{why.rules[i]}</Why>{i === 1 && <UnitScreenshot id="assembly" lang={lang}/>}</div>)}<div className="lesson-callout"><h3>{u.callout}</h3><p>{u.example}</p><div className="assembly" dir="ltr"><span>7.0</span><b>+</b><span>7.0</span><b>+</b><span>7.0</span><b>→</b><strong>7.1</strong></div><small>{u.same}</small></div><Why lang={lang}>{why.assembly}</Why></section>
<section id="lesson-2">
  <h2>{u.headings[2]}</h2>
  <div className="lesson-callout" id="avoid-prototype-research">
    <h3>{u.warning}</h3>
    <p>{why.warning}</p>
    <a className="text-link" href="https://forum-global-share.lilithgame.com/warpath/post/113543/?lang=en-US">Warpath · Developer War Room 5.00 ↗</a>
  </div>
  <UnitScreenshot id="disassembly" lang={lang}/>
  <UnitScreenshot id="prototypes" lang={lang}/>
  {u.coupons.map(([h, p], i) => (
    <div className="coupon-rule" key={h}>
      <h3>{h}</h3><p>{p}</p><Why lang={lang}>{why.coupons[i]}</Why>
      {i === 0 && <UnitScreenshot id="faction" lang={lang}/>}
      {i === 2 && <UnitScreenshot id="progress" lang={lang}/>}
    </div>
  ))}
</section>
<section id="lesson-3"><h2>{u.headings[3]}</h2><ul className="lesson-checks">{u.checks.map(c=><li key={c}>{c}</li>)}</ul><p className="lesson-end">{u.end}</p><a className="button" href={pageUrl(lang, 'tanks')}>{tanks[lang].title} ↗</a><Why lang={lang}>{why.checks}</Why></section><p className="lesson-source">{u.source}</p><a className="text-link" href={pageUrl(lang)}>← {u.back}</a></article></div></main>}
