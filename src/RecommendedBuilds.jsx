import React from 'react';
import OfficerBuildLinks from './OfficerBuildLinks';

export const recommendedCopy = {
  "ru": {
    "title": "Рекомендуемые сборки офицеров",
    "intro": "Одобренные и официальные составы SyndiCate."
  },
  "en": {
    "title": "Recommended officer builds",
    "intro": "Approved and official SyndiCate builds."
  },
  "vi": {
    "title": "Đội hình được đề xuất",
    "intro": "Đội hình chính thức và được SyndiCate duyệt."
  },
  "ar": {
    "title": "تشكيلات الضباط الموصى بها",
    "intro": "التشكيلات الرسمية والمعتمدة من SyndiCate."
  },
  "pl": {
    "title": "Polecane zestawy oficerów",
    "intro": "Oficjalne i zatwierdzone zestawy SyndiCate."
  },
  "pt": {
    "title": "Formações recomendadas",
    "intro": "Formações oficiais e aprovadas pelo SyndiCate."
  }
};

export default function RecommendedBuilds({lang, guides}) {
  return <main id="guide" className="section">
    <h1>{recommendedCopy[lang].title}</h1>
    <OfficerBuildLinks lang={lang} guides={guides}/>
  </main>;
}
