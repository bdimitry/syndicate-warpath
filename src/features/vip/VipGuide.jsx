import React from 'react';
import {pageUrl} from '../../siteRoutes';
import {construction} from '../../construction';
import {vip, levels, priorities} from './data';
import './vip.css';

export default function VipGuide({lang}) {
  const t = vip[lang];
  const {back,toc} = construction[lang];
  const number = new Intl.NumberFormat(lang).format;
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
        <section id="vip-levels"><h2 id="vip-heading">{t.levels}</h2>
          <p>{t.note}</p>
          <table aria-labelledby="vip-heading">
            <thead><tr><th scope="col">VIP</th><th scope="col">{t.total}</th><th scope="col">{t.gap}</th><th scope="col">{t.changes}</th></tr></thead>
            <tbody>{levels.map(([points,changes],i)=><tr key={i}>
              <th scope="row"><bdi>VIP {i}</bdi></th>
              <td>{number(points)}</td>
              <td>{levels[i+1] ? number(levels[i+1][0]-points) : '—'}</td>
              <td>{Object.entries(changes).map(([key,value])=>
                <div key={key}>{t.bonus[key]} {value && <bdi dir="ltr">{value}</bdi>}</div>)}</td>
            </tr>)}</tbody>
          </table>
        </section>
        <section id="vip-shop"><h2>{t.shop}</h2><p>{t.lead}</p>
          <ol>{t.purchases.map(([item,reason],i)=><li key={item}>
            <strong>{item}</strong> · {t.priority[priorities[i]]}
            <p>{reason}</p>
          </li>)}</ol>
          <p className="vip-warning">{t.warning}</p>
        </section>
      </article>
    </div>
  </main>;
}
