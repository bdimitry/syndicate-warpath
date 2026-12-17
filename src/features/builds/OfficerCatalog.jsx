import React,{useEffect,useState} from 'react';
import {copy,description,metadata,plain,skillText,useCatalog} from './data';
import {Select} from './Editor';
import './builds.css';

export const catalogCopy=metadata('catalog','introCat');
const base=import.meta.env.BASE_URL;
function restoreCatalog(){
  return typeof window==='undefined'?{}:window.history.state?.officerCatalog??{};
}
function searchable(text,lang){
  // The client uses non-breaking spaces in many Vietnamese names.
  return text.trim().replace(/\s+/gu,' ').normalize('NFC').toLocaleLowerCase(lang);
}
export default function OfficerCatalog({lang}){
  const [revision,retry]=useState(0);
  const c=useCatalog(lang,revision),t=copy[lang];
  const [saved]=useState(restoreCatalog);
  const [category,cat]=useState(saved.category??''),[tier,setTier]=useState(saved.tier??'');
  const [queries,search]=useState(saved.queries??{}),[sort,setSort]=useState(saved.sort??'default');
  const [id,choose]=useState(saved.id??''),[level,setLevel]=useState(saved.level??1);
  useEffect(()=>{
    // Restore this history entry on refresh/back without changing other visits to the catalog.
    history.replaceState({...history.state,officerCatalog:{category,tier,queries,sort,id,level}},'');
  },[lang,category,tier,queries,sort,id,level]);
  const query=queries[lang]??'',needle=searchable(query,lang);
  const nameCounts=new Map();
  for(const {name} of Object.values(c?.names??{}))nameCounts.set(name,(nameCounts.get(name)??0)+1);
  const visible=(c?.officers??[]).filter(o=>{
    const {name,fullName}=c.names[o.id];
    return (!category||o.category===category)&&(!tier||o.specialBar===(tier==='P2W'))&&
      searchable(name+' '+fullName,lang).includes(needle);
  });
  if(sort==='name'){
    const collator=new Intl.Collator(lang);
    visible.sort((a,b)=>collator.compare(c.names[a.id].name,c.names[b.id].name));
  }
  const o=visible.find(candidate=>candidate.id===id);
  return <main lang={lang} className="section build-page" id="guide"><h1>{t.catalog}</h1><p>{t.introCat}</p>
    {!c||c.error?<><p role="status">{c?t.failed:t.loading}</p>
      {c?.error&&<button type="button" onClick={()=>retry(v=>v+1)}>{t.retry}</button>}</>:<>
      <div className="build-filters"><label>{t.search}<input type="search" value={query} onChange={e=>search({...queries,[lang]:e.target.value})}/></label>
        <Select label={t.tier} value={tier} onChange={setTier} options={['F2P','P2W'].map(n=>[n,n])}/>
        <Select label={t.unit} value={category} onChange={cat} options={['ground','air','naval'].map(k=>[k,t[k]])}/>
        <label>{t.sortLabel}<select aria-label={t.sortLabel} value={sort} onChange={e=>setSort(e.target.value)}>
          <option value="default">{t.sortDefault}</option><option value="name">{t.sortName}</option>
        </select></label></div>
      {!visible.length&&<p role="status">{t.noMatches}</p>}
      <div className="officer-roster">{visible.map(o=>
          <button type="button" key={o.id} aria-pressed={id===o.id} onClick={()=>{choose(o.id);setLevel(1);requestAnimationFrame(()=>document.getElementById('officer-detail')?.scrollIntoView());}}>
            <img loading="lazy" src={base+o.portrait} alt=""/>{c.names[o.id].name}
            {nameCounts.get(c.names[o.id].name)>1&&<small>{c.names[o.id].fullName}</small>}</button>)}</div>
      {o&&<article id="officer-detail"><h2>{c.names[id].name}</h2><p>{[c.names[id].fullName,o.specialBar==null?'':o.specialBar?'P2W':'F2P',...c.names[id].labels].filter(Boolean).join(' · ')}</p>
        {c.names[id].biography&&<details><summary>{t.biography}</summary><p>{plain(c.names[id].biography)}</p></details>}
        <label>{t.level} <select value={level} onChange={e=>setLevel(Number(e.target.value))}>{[1,2,3,4,5].map(n=><option key={n}>{n}</option>)}</select></label>
        {[o.skills,o.enhancedSkills].filter(Boolean).map((slots,idx)=><section key={idx}>{o.enhancedSkills&&<h3>{idx?t['generation'+o.enhancedGeneration]:t.generation1}</h3>}
          {Object.entries(slots).map(([slot,ids])=>ids.map(skillId=>{
            const s=c.skillById[skillId],loc=c.descriptions[skillId];
            return <div className="skill-detail" key={slot+skillId}><img src={base+s.icon} alt=""/><div><small>{t[s.kind]}{s.additionalGroup&&' · '+t[s.additionalGroup]}</small><h3>{loc.name}</h3>
              {s.kind==='ultimate'&&['chief-justice','rusty'].includes(id)&&<small>{t.awakeningRequirement}</small>}
              <p>{description(s,loc,level,lang)}</p>{Object.entries(s.levelValues).map(([key,v])=><p key={key}>{loc.levelLabels[key]} · <bdi>{v.values.map(n=>new Intl.NumberFormat(lang,{style:v.unit==='fraction'?'percent':'decimal',maximumFractionDigits:3}).format(n)).join(' / ')}</bdi></p>)}
              {c.analogs.has(skillId)&&<details><summary>{t.analogs}</summary>{[...c.analogs.get(skillId)].filter(other=>c.descriptions[other]&&c.skillById[other]).map(other=><section key={other}>
                <h4>{c.descriptions[other].name}</h4><p className="skill-text">{skillText(c,other,level,lang)}</p>
              </section>)}</details>}</div></div>;
          }))}</section>)}
      </article>}
    </>}
  </main>;
}
