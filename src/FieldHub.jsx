import {pageUrl} from './siteRoutes';
import React from 'react';
import {content, languages} from './content';
import {rationale} from './rationale';
import Why from './Why';
import {calculatorTitle} from './BuildingCalculator';

const labels = {
  ru: ['Полевой штаб','Офицерские сборки','Развитие и ресурсы','Инструменты','Стоимость улучшений и нехватка ресурсов','Раздел готовится'],
  en: ['Field headquarters','Officer builds','Progression and resources','Tools','Upgrade costs and resource shortages','In preparation'],
  pl: ["Sztab polowy","Zestawy oficerów","Postęp i zasoby","Narzędzia","Koszty aktualizacji i niedobory zasobów","W przygotowaniu"],
  pt: ["Quartel-general de campo","Formações de oficiais","Progressão e recursos","Ferramentas","Custos de atualização e escassez de recursos","Em preparação"],
  vi: ['Sở chỉ huy','Đội hình sĩ quan','Phát triển và tài nguyên','Công cụ','Chi phí nâng cấp và tài nguyên còn thiếu','Đang chuẩn bị'],
  ar: ['المقر الميداني','تشكيلات الضباط','التطوير والموارد','الأدوات','تكاليف الترقية والموارد الناقصة','قيد الإعداد'],
};
const guideRoutes = ['construction','units','research','parts','events','combat'];

const storyArt = {
  "construction": "guides/parts/base-workshop.jpg",
  "units": "guides/units/assembly.webp",
  "research": "guides/research/industry.webp",
  "parts": "guides/parts/perfect-ak190.webp",
  "events": "guides/events/jurisdiction.webp",
  "combat": "guides/officers/units/superheavy.png",
  "officers": "officers/liberty-blaze.png",
  "builds": "guides/officers/units/fighter.png",
  "quiz": "guides/units/prototype-research.webp"
};

export default function FieldHub({lang, setLang, guides}) {
  const t = content[lang];
  const [headquarters, , , , calculatorInfo] = labels[lang];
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
        <a className="dispatch-calc" href={calculator}><div><strong>{calculatorTitle(lang)}</strong><p>{calculatorInfo}</p></div><span aria-hidden="true">↗</span></a>
      </div>
      <section id="manual" className="dispatch-manual"><h2>{t.nav[0]}</h2>
        <div className="dispatch-stories">{guideRoutes.map(route=><a key={route} href={link(route)}>
          <div className="story-art"><img loading="lazy" alt="" src={import.meta.env.BASE_URL+storyArt[route]}/></div>
          <h3>{guides[route].title} <span aria-hidden="true">↗</span></h3><p>{guides[route].intro}</p>
        </a>)}</div>
      </section>
      <section id="approach" className="dispatch-editorial"><h2>{t.manifest}</h2><div><p>{t.body}</p><Why lang={lang}>{rationale[lang].home}</Why></div></section>
      <section id="alliance" className="dispatch-alliance"><h2>{t.about}</h2><div className="language-links">{Object.entries(languages).map(([code,name])=><button type="button" key={code} lang={code} aria-pressed={lang===code} onClick={()=>setLang(code)}>{name}</button>)}</div></section>
    </div>
  </main>;
}
