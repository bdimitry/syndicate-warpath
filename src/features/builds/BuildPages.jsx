import {pairGroups} from './pairGroups';
import GuideBuilds,{directions} from './GuideBuilds';
import {archivedCards} from './ArchivedCards';
import buildRules from '../../../public/catalog/build-rules.json';
import BuildActions from './BuildActions';
import {cardContext} from '../../officerCards';
import OfficerBuildLinks from '../../OfficerBuildLinks';
import React,{useEffect,useState} from 'react';
import SkillItem from '../../SkillItem';
import GearIcon from '../../GearIcon';
import {useDirectionBuilds} from './GuideBuildActions';
import ImagePicker,{officerOption} from './ImagePicker';
import Editor,{Select} from './Editor';
import {copy,metadata,readBuilds,useAdmin,useCatalog} from './data';
import {pageUrl} from '../../siteRoutes';
import {loadoutName} from '../../loadoutNames';
import './builds.css';

export const communityCopy=metadata('builds','introBuild'),recommendedCopy=metadata('recommendations','introRec');
const base=import.meta.env.BASE_URL;
const unitArt = {
  'light-tank':'light', 'super-heavy-tank':'superheavy', 'main-battle-tank':'mbt',
  'military-helicopter':'helicopter', infantry:'infantry', 'rocket-artillery':'rocket',
  howitzer:'howitzer', 'anti-tank-artillery':'antitank', 'fighter-aircraft':'fighter',
  'strategic-bomber':'bomber-liberty', 'missile-destroyer':'missile', 'aircraft-carrier':'carrier',
  submarine:'submarine', 'anti-submarine-frigate':'antisub', 'anti-aircraft-destroyer':'antiair',
  'armored-destroyer':'armored'
};
function Card({row,c,t,lang,token,refresh,expanded=false}){
  const {id,data:b}=row;
  const roles=['commander','adjutant'];
  const officerName=role=>c.names[b[role].officer]?.name??b[role].officer;
  const portrait=role=>{
    const path=c.officerById[b[role].officer]?.portrait;
    return <div className="build-portrait">{path&&<img src={base+path} alt={officerName(role)} loading="lazy"/>}</div>;
  };
  return <article id={'build-'+id} className="published-build tank-pair officer-build-card">
    <div className="build-visual">
      <div className="build-classification"><span>{t[b.status]}</span><span>{b.tier}</span></div>
      <div className="build-portrait-stage">{portrait('commander')}
        <div className="build-unit">{unitArt[b.unit]&&<img src={base+'guides/officers/units/'+unitArt[b.unit]+'.png'} alt="" loading="lazy"/>}
          <div className="build-unit-label"><strong>{t.units[b.unit]}</strong></div>
        </div>{portrait('adjutant')}
      </div>
    </div>
    <div className="build-body">
      <div className="build-tags">{[b.tasks.primary,...b.tasks.additional].map(task=><span key={task}>{t[task]}</span>)}</div>
      <h2 className="build-pair-title"><a href={pageUrl(lang,b.status==='official'?'recommendations':'builds')+'?id='+id}><bdi>{officerName('commander')}</bdi> + <bdi>{officerName('adjutant')}</bdi></a></h2>
      {b.nickname&&<p><bdi>{b.nickname}</bdi></p>}
      {b.description&&<p className="published-description" dir="auto">{b.description}</p>}
      <details className="build-fold" open={expanded}><summary>{t.item} · {t.skills}</summary><div className="build-role-grid">{roles.map((role,i)=>{
        const r=b[role],gear=c.rules.items[r.item]?.name??r.item;
        return <section className={'build-role-panel build-role-'+i} key={role}>
          <p className="build-role-label">{t[role]}</p><strong className="build-role-name">{officerName(role)}</strong>
          <p className="build-field-label">{t.item}</p><div className="build-gear-item"><GearIcon name={gear}/>{loadoutName(gear,lang)}</div>
          <p className="build-field-label">{t.skills}</p>
          {role==='adjutant'&&!r.skills.length&&<p>{t.donated}</p>}
          <ul className="build-item-list">{r.skills.map(id=><SkillItem key={id} id={id} catalog={c} lang={lang}/>)}</ul>
        </section>;
      })}</div></details>
    {(b.sourcePages??[]).map((source,index)=>{
      const [route,anchor]=source.split('#');
      return <a key={source} href={pageUrl(lang,route)+'#'+anchor}>{t.original}{b.sourcePages.length>1?' '+(index+1):''}</a>;
    })}
    {token&&<BuildActions {...{id,b,t,token,refresh}} rules={c.rules}/>}
    </div>
  </article>;
}

function PublishedPair({rows,...props}){
  const [selected,select]=useState('');
  useEffect(()=>{
    const follow=()=>{
      if(location.hash.startsWith('#build-'))select(location.hash.slice(7));
    };
    follow();
    window.addEventListener('hashchange',follow);
    return ()=>window.removeEventListener('hashchange',follow);
  },[]);
  const row=rows.find(v=>v.id===selected)??rows[0];
  useEffect(()=>{
    if(location.hash==='#build-'+row.id)document.getElementById('build-'+row.id)?.scrollIntoView();
  },[row.id]);
  return <div className="build-variant-card">
    {rows.length>1&&<label className="build-variant-select">{props.t.skillVariant}
      <select value={row.id} onChange={e=>select(e.target.value)}>
        {rows.map(({id,data},i)=><option key={id} value={id}>{i+1} · {data.tier}{data.nickname?' · '+data.nickname:''}</option>)}
      </select>
    </label>}
    <Card key={row.id} row={row} expanded={rows.length>1} {...props}/>
  </div>;
}

function publishedPairs(rows,props){
  return Array.from(pairGroups(rows),([key,variants])=><PublishedPair key={key} rows={variants} {...props}/>);
}

function Builds({lang,guides: routeGuides,recommended=false}){
  const [id,setId]=useState(null);
  const [revision,refresh]=useState(0);
  const t=copy[lang],c=useCatalog(lang,revision),token=useAdmin();
  const directory=useDirectionBuilds();
  const guideRevision=recommended?directory?.revision:0;
  const updateRows=()=>recommended&&directory?directory.refresh():refresh(n=>n+1);
  const [filtersOpen,setFiltersOpen]=useState(false),[unit,setUnit]=useState(''),[officer,setOfficer]=useState(''),[tier,setTier]=useState(''),[task,setTask]=useState(''),[approved,setApproved]=useState(false);
  const [rows,setRows]=useState([]),[state,setState]=useState('loading');
  useEffect(()=>{const target=new URLSearchParams(location.search).get('id')||'';setId(target);},[]);
  useEffect(()=>{
    if(id===null)return;
    const controller=new AbortController();setState('loading');
    readBuilds({id,recommended,signal:controller.signal}).then(list=>{
      const record=list[0]?.data,status=record?.status;
      if(id&&status==='official'){
        const source=record.sourcePages?.[0];
        const route=source?.split('#')[0]||unitDirection(record.unit);
        location.replace(pageUrl(lang,route)+'#'+(source?.split('#')[1]||'build-'+id));return;
      }
      if(id&&recommended&&['community','official_outdated'].includes(status)){
        location.replace(pageUrl(lang,'builds')+'?id='+encodeURIComponent(id));return;
      }
      setRows(list);setState('');
    })
      .catch(()=>{if(!controller.signal.aborted)setState('failed');});
    return ()=>controller.abort();
  },[id,recommended,revision,guideRevision,lang]);
  const archived=!recommended&&!id?archivedCards(directory?.variants,{unit,officer,tier,task,approved},lang):[];
  const filtered=rows.filter(({data:b})=>(!unit||b.unit===unit)&&(!officer||[b.commander.officer,b.adjutant.officer].includes(officer))&&
    (!tier||b.tier===tier)&&(!task||[b.tasks.primary,...b.tasks.additional].includes(task))&&(!approved||b.status==='community_approved'));
  const pairVariants=new Map();
  const showGuides=recommended&&id===''&&!unit&&!officer&&!tier&&!task;
  const visibleRows=filtered.filter(row=>{
    if(!showGuides||!c||c.error||row.data.status!=='official')return true;
    const groups=directions.find(([route])=>route===unitDirection(row.data.unit))?.[2];
    if(!groups)return true;
    const card=<Card key={row.id} {...{row,c,t,lang,token}} refresh={updateRows}/>;
    return !addPairVariant(pairVariants,groups,groupForBuild(row.data,groups),row,card);
  });
  useEffect(()=>{
    const header=document.querySelector('.header');
    const main=document.querySelector('.build-library');
    if(!header||!main)return;
    const update=()=>main.style.setProperty('--header-height',header.getBoundingClientRect().height+'px');
    update();
    const observer=new ResizeObserver(update);
    observer.observe(header);
    return ()=>observer.disconnect();
  },[]);
  return <main className={recommended?'build-page build-library recommendations-index':'section build-page build-library'} id="guide">
    {recommended?<><header className="recommendations-heading"><h1>{t.recommendations}</h1>
      {token&&<a className="studio-link" href={pageUrl(lang,'official-builder')}>{t.officialBuilder}</a>}</header>
      <OfficerBuildLinks lang={lang} guides={routeGuides}/><p>{t.introRec}</p></>:
      <header className="library-heading"><div><h1>{t.builds}</h1><p>{t.introBuild}</p></div><a className="studio-link" href={pageUrl(lang,'builder')}>{t.newBuild}</a></header>}
    <nav className="build-tools"><a href={pageUrl(lang,recommended?'builds':'recommendations')}>{recommended?t.builds:t.recommendations}</a>
      <a href={pageUrl(lang,'officers')}>{t.catalog}</a>
      {recommended&&<a href={pageUrl(lang,'builder')}>{t.newBuild}</a>}
      {showGuides&&<a href="#guide-builds">{t.guideBuilds}</a>}
      {id&&<a href={pageUrl(lang,'builds')}>{t.all}</a>}</nav>
    {c&&!c.error?<>
      {!id&&<section className="catalog-controls"><h2>{t.filterBuilds}</h2><button type="button" className="filters-toggle" aria-expanded={filtersOpen} aria-controls="catalog-filters" onClick={()=>setFiltersOpen(!filtersOpen)}>{t.filterBuilds} {filtersOpen?"−":"+"}</button><div id="catalog-filters" className="build-filters" data-open={filtersOpen}><Select label={t.unit} value={unit} onChange={setUnit} options={Object.keys(c.rules.units).map(k=>[k,t.units[k]])}/>
        <ImagePicker clearable label={t.officer} t={t} value={officer} onChange={setOfficer} options={c.officers.map(o=>officerOption(o,c))}/>
        <Select label={t.tier} value={tier} onChange={setTier} options={['F2P','P2W'].map(k=>[k,k])}/>
        <Select label={t.taskFilter} value={task} onChange={setTask} options={c.rules.tasks.map(k=>[k,t[k]])}/>
        {!recommended&&<label><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/>{t.approved}</label>}</div></section>}
      {directory?.variantFailed&&<button onClick={directory.refresh}>{t.failed} · {t.retry}</button>}
      {state?<p role="status">{t[state]}</p>:visibleRows.length||archived.length?<div className={id?"single-result":"build-results"}>{publishedPairs(visibleRows,{c,t,lang,token,refresh:updateRows})}{archived}</div>:pairVariants.size?null:<p>{t.empty}</p>}</>:<p role="status">{c?t.failed:t.loading}</p>}

    {(c?.error||state==='failed')&&<button type="button" onClick={()=>refresh(v=>v+1)}>{t.retry}</button>}
    {showGuides&&<GuideBuilds lang={lang} t={t} pairVariants={pairVariants}/>}
  </main>;
}
export const Community=({lang})=><Builds lang={lang}/>;
export const Recommendations=({lang,guides})=><Builds lang={lang} guides={guides} recommended/>;

export const builderCopy=metadata('builder','introBuild');
export function Builder({lang}){
  const t=copy[lang], c=useCatalog(lang), token=useAdmin();
  return <main id="guide" className="section build-page build-studio">
    <a className="studio-back" href={pageUrl(lang,'builds')}>{t.builds}</a>
    <h1>{t.builder}</h1>
    {c&&!c.error?<Editor c={c} t={t} lang={lang} token={token}/>:<p role="status">{c?t.failed:t.loading}</p>}
  </main>;
}

export const officialBuilderCopy=metadata('officialBuilder','introRec');
export function OfficialBuilder({lang}){
  const t=copy[lang],token=useAdmin(),c=useCatalog(lang);
  return <main id="guide" className="section build-page build-studio"><h1>{t.officialBuilder}</h1>{token&&<a className="studio-link" href={pageUrl(lang,'skill-analogs')}>{t.analogBuilder}</a>}
    {token?(c&&!c.error?<Editor c={c} t={t} lang={lang} token={token} official/>:<p>{c?t.failed:t.loading}</p>):<a href={pageUrl(lang,'admin')}>{t.adminLogin}</a>}</main>;
}
function unitDirection(unit){
  const category=buildRules.units[unit]?.category;
  if(category==='naval')return 'naval';
  if(category==='air')return 'aircraft';
  if(unit==='infantry')return 'infantry';
  return ['howitzer','rocket-artillery','anti-tank-artillery'].includes(unit)?'artillery':'tanks';
}
function groupForBuild(b,groups) {
  const type=unitArt[b.unit], mode=b.tasks.primary==='siege'?'b2b':b.tasks.primary;
  const candidates=groups.filter(group=>{
    const context=cardContext(group.id);
    const unitMatches=context.type===type || (context.type==='artillery'&&['howitzer','rocket'].includes(type));
    return unitMatches && (!group.category||group.category===b.tier.toLowerCase()) &&
      (!['garrison','b2b','field'].includes(context.mode)||context.mode===mode);
  });
  if(candidates.length===1)return candidates[0].id;
  return candidates.find(group=>group.pairs.some(pair=>pair.includes(b.commander.officer)&&pair.includes(b.adjutant.officer)))?.id;
}

function addPairVariant(index,groups,groupId,row,card){
  const b=row.data;
  const pair=groups.find(g=>g.id===groupId)?.pairs.find(p=>p.includes(b.commander.officer)&&p.includes(b.adjutant.officer));
  if(!pair)return false;
  const key=groupId+':'+pair.join('+');
  if(!index.has(key))index.set(key,[]);
  index.get(key).push({id:row.id,card,nickname:b.nickname});
  return true;
}

export function useGuidePublications(lang,page,groups){
  const t=copy[lang],c=useCatalog(lang),state=useDirectionBuilds();
  const buckets=new Map(),pairVariants=new Map();
  if(c&&!c.error)for(const row of state.rows){
    const b=row.data;
    if(unitDirection(b.unit)!==page||b.sourcePages?.some(source=>source.startsWith(page+'#'))||
      !(b.status==='official'||(b.status==='official_outdated'&&state.token)))continue;
    const group=groupForBuild(b,groups);
    const card=<Card key={row.id} {...{row,c,t,lang}} token={state.token} refresh={state.refresh}/>;
    if(addPairVariant(pairVariants,groups,group,row,card))continue;
    if(!buckets.has(group))buckets.set(group,[]);
    buckets.get(group).push(row);
  }
  for(const [group,rows] of buckets)buckets.set(group,publishedPairs(rows,{c,t,lang,token:state.token,refresh:state.refresh}));
  useEffect(()=>{
    if(c&&!c.error&&state.index&&location.hash.startsWith('#build-'))document.getElementById(location.hash.slice(1))?.scrollIntoView();
  },[c,state.index]);
  return {buckets,pairVariants,remaining:buckets.has(undefined)&&<section><h2>{t.recommendations}</h2><div className="tank-pair-grid">{buckets.get(undefined)}</div></section>,
    retry:state.failed&&<button onClick={state.refresh}>{t.failed} · {t.retry}</button>};
}
