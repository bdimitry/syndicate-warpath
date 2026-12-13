import React,{useEffect,useId,useRef,useState} from 'react';
import {skillIcons} from './skillIcons';
import {copy as buildCopy,description,loadSkillCatalog,loadPairs} from './features/builds/data';
import officialNames from './officialLoadoutNames.json';
import {loadoutName} from './loadoutNames';

const copy={ru:{owner:'Офицер-источник'},fr:{owner:"Officier d’origine"}, de:{owner:"Quellenoffizier"},en:{owner:'Source officer'},
  pl: {owner:"Oficer źródłowy"},
  pt: {owner:"Oficial de origem"},vi:{owner:'Sĩ quan gốc'},ar:{owner:'الضابط صاحب المهارة'}};
const atlases={gameLand2:{file:'../skills/game-land2-atlas.png',width:1156,height:972},normal:{file:'normal-reference.jpg',width:975,height:1280},superheavy:{file:'superheavy-reference.jpg',width:1026,height:1280}};

export default function SkillItem({item,lang,id,catalog}){
  const tooltipId=useId(),root=useRef(null);
  const [open,setOpen]=useState(false),[loaded,setLoaded]=useState(null);
  const source=skillIcons[item?.name];
  const skillId=id??officialNames[item?.name]?.key?.match(/^OfficerSkillDesc#skill_name#(\d+)$/)?.[1];
  const details=catalog??(loaded?.lang===lang?loaded:null);
  const record=details?.skillById?.[skillId],loc=details?.descriptions?.[skillId];
  const title=loc?.name??(item?loadoutName(item.name,lang):id);
  const owner=record&&details.officers.find(o=>[o.skills,o.enhancedSkills].some(slots=>slots&&Object.values(slots).flat().includes(skillId)));
  const ownerName=source?.owner?.[lang]??details?.names?.[owner?.id]?.name;
  const atlas=source?.atlas&&atlases[source.atlas];
  const file=item?.workbookIcon??source?.file;
  const image=file?'guides/officers/skills/'+file:record?.icon;
  useEffect(()=>{
    if(!open||catalog||!skillId)return;
    let active=true;
    loadSkillCatalog(lang).then(data=>{if(active)setLoaded({...data,lang})})
      .catch(()=>{if(active)setLoaded({lang,error:true})});
    return ()=>{active=false};
  },[open,lang,catalog,skillId]);
  const [guidePairs,setGuidePairs]=useState(null);
  useEffect(()=>{
    if(!open||catalog)return;
    let active=true;
    loadPairs().then(pairs=>{if(active)setGuidePairs(pairs)}).catch(()=>{});
    return ()=>{active=false};
  },[open,catalog]);
  const analogs=[...((catalog?.analogs??guidePairs)?.get(skillId)??[])].filter(id=>details?.descriptions?.[id]&&details.skillById?.[id]);
  useEffect(()=>{
    if(!open)return;
    const outside=e=>{if(!root.current?.contains(e.target))setOpen(false)};
    document.addEventListener('pointerdown',outside);
    return ()=>document.removeEventListener('pointerdown',outside);
  },[open]);
  return <li ref={root} className="build-skill" data-skill={item?.name??skillId}
    onPointerEnter={e=>{if(e.pointerType==='mouse')setOpen(true)}}
    onPointerLeave={e=>{if(e.pointerType==='mouse')setOpen(false)}}
    onBlur={()=>setOpen(false)} onKeyDown={e=>{if(e.key==='Escape')setOpen(false)}}>
    <button type="button" className="skill-info-trigger" onFocus={()=>setOpen(true)} onClick={()=>setOpen(true)} aria-describedby={open?tooltipId:undefined}>
      {atlas&&!file?<span className="build-item-icon" aria-hidden="true" style={{backgroundImage:`url(${import.meta.env.BASE_URL}guides/officers/references/${atlas.file})`,backgroundSize:`${atlas.width/source.size*100}% ${atlas.height/source.size*100}%`,backgroundPosition:`${source.x/(atlas.width-source.size)*100}% ${source.y/(atlas.height-source.size)*100}%`}}/>:image?<img className="build-item-icon" src={import.meta.env.BASE_URL+image} alt="" width="42" height="42" loading="lazy"/>:null}
      <bdi>{title}</bdi>
    </button>
    {open&&<span className="build-skill-tooltip" role="tooltip" id={tooltipId}>
      {loc&&record?<><strong>{buildCopy[lang].level} 5</strong><bdi>{description(record,loc,5,lang)}</bdi></>:skillId&&<bdi>{details?buildCopy[lang].failed:buildCopy[lang].loading}</bdi>}
      {ownerName&&<><span>{copy[lang].owner}</span><bdi>{ownerName}</bdi></>}
      {analogs.length>0&&<><strong>{buildCopy[lang].analogs}</strong>{analogs.map(id=><bdi key={id}>{details.descriptions[id].name} — {description(details.skillById[id],details.descriptions[id],5,lang)}</bdi>)}</>}
      {source?.personal&&<small lang="en" dir="ltr">{source.personal}</small>}
    </span>}
  </li>;
}
