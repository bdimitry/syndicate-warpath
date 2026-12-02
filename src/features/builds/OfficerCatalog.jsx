import React,{useEffect,useState} from 'react';
import {copy,description,metadata,plain,useCatalog} from './data';
import {Select} from './Editor';
import './builds.css';

export const catalogCopy=metadata('catalog','introCat');
const base=import.meta.env.BASE_URL;
const germanCopy = {
  catalog:'Offizierskatalog', introCat:'Wähle einen Offizier, um seine Spezialisierungen und Fähigkeiten auf jeder Stufe anzusehen.',
  search:'Offizier suchen', tier:'Kategorie', unit:'Truppentyp', ground:'Bodentruppen', air:'Luftwaffe', naval:'Marine',
  biography:'Biografie', level:'Stufe', enhanced:'Verbesserte Fähigkeiten', active:'Aktive Fähigkeit',
  passive:'Passive Fähigkeit', ultimate:'Ultimative Fähigkeit', loading:'Wird geladen …', failed:'Der Katalog konnte nicht geladen werden.'
};
export default function OfficerCatalog({lang:pageLang}){
  const [german,setGerman]=useState(false);
  useEffect(()=>setGerman(new URLSearchParams(window.location.search).get('catalog')==='de'),[]);
  const lang=german?'de':pageLang;
  const c=useCatalog(lang),t=german?germanCopy:copy[lang];
  const [category,cat]=useState(''),[tier,setTier]=useState(''),[query,search]=useState('');
  const [id,choose]=useState(''),[level,setLevel]=useState(1);
  const o=c?.officerById?.[id];
  return <main lang={lang} dir={german?"ltr":undefined} className="section build-page" id="guide"><h1>{t.catalog}</h1><p>{t.introCat}</p><a href={german?"?":"?catalog=de"} lang={german?pageLang:"de"}>{german?copy[pageLang].catalog:"Deutsch"}</a>
    {!c||c.error?<p role="status">{c?t.failed:t.loading}</p>:<>
      <div className="build-filters"><label>{t.search}<input type="search" value={query} onChange={e=>search(e.target.value)}/></label>
        <Select label={t.tier} value={tier} onChange={setTier} options={['F2P','P2W'].map(n=>[n,n])}/>
        <Select label={t.unit} value={category} onChange={cat} options={['ground','air','naval'].map(k=>[k,t[k]])}/></div>
      <div className="officer-roster">{c.officers.filter(o=>(!category||o.category===category)&&(!tier||o.specialBar===(tier==='P2W'))&&
        (c.names[o.id].name+' '+c.names[o.id].fullName).toLocaleLowerCase(lang).includes(query.trim().toLocaleLowerCase(lang))).map(o=>
          <button type="button" key={o.id} aria-pressed={id===o.id} onClick={()=>{choose(o.id);setLevel(1);requestAnimationFrame(()=>document.getElementById('officer-detail')?.scrollIntoView());}}>
            <img loading="lazy" src={base+o.portrait} alt=""/>{c.names[o.id].name}</button>)}</div>
      {o&&<article id="officer-detail"><h2>{c.names[id].name}</h2><p>{c.names[id].fullName} · {o.specialBar?'P2W':'F2P'} · {c.names[id].labels.join(' · ')}</p>
        <details><summary>{t.biography}</summary><p>{plain(c.names[id].biography)}</p></details>
        <label>{t.level} <select value={level} onChange={e=>setLevel(Number(e.target.value))}>{[1,2,3,4,5].map(n=><option key={n}>{n}</option>)}</select></label>
        {[o.skills,o.enhancedSkills].filter(Boolean).map((slots,idx)=><section key={idx}>{idx===1&&<h3>{t.enhanced}</h3>}
          {Object.entries(slots).map(([slot,ids])=>ids.map(skillId=>{
            const s=c.skillById[skillId],loc=c.descriptions[skillId];
            return <div className="skill-detail" key={slot+skillId}><img src={base+s.icon} alt=""/><div><small>{t[s.kind]}</small><h3>{loc.name}</h3>
              <p>{description(s,loc,level,lang)}</p>{Object.entries(s.levelValues).map(([key,v])=><p key={key}>{loc.levelLabels[key]} · <bdi>{v.values.map(n=>new Intl.NumberFormat(lang,{style:v.unit==='fraction'?'percent':'decimal',maximumFractionDigits:3}).format(n)).join(' / ')}</bdi></p>)}
              {c.analogs.has(skillId)&&<details><summary>{t.analogs}</summary>{[...c.analogs.get(skillId)].map(other=><section key={other}>
                <h4>{c.descriptions[other].name}</h4><p>{description(c.skillById[other],c.descriptions[other],level,lang)}</p>
              </section>)}</details>}</div></div>;
          }))}</section>)}
      </article>}
    </>}
  </main>;
}
