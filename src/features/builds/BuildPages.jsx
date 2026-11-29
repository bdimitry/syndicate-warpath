import OfficerBuildLinks from '../../OfficerBuildLinks';
import React,{useEffect,useState} from 'react';
import GuideBuilds from './GuideBuilds';
import ImagePicker,{officerOption} from './ImagePicker';
import Editor,{Select,TaskFields} from './Editor';
import {copy,metadata,readBuilds,useAdmin,useCatalog,writeApi} from './data';
import {pageUrl} from '../../siteRoutes';
import {loadoutName} from '../../loadoutNames';
import {tanks} from '../../tanks';
import {infantry} from '../../infantry';
import {artillery} from '../../artillery';
import {aircraft,naval} from '../../airNaval';
import './builds.css';

export const communityCopy=metadata('builds','introBuild'),recommendedCopy=metadata('recommendations','introRec');
const base=import.meta.env.BASE_URL;
function Card({row,c,t,lang,token,refresh}){
  const {id,data:b}=row;
  const [editing,setEditing]=useState(false),[tasks,setTasks]=useState(b.tasks);
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  async function action(path,method,body){
    setBusy(true);setError('');
    try{await writeApi('/api/admin/builds/'+id+'/'+path,method,body,token);setEditing(false);refresh();}
    catch(e){setError(t.failed+' · '+e.message);}
    finally{setBusy(false);}
  }
  const transitions={community:['approve','approval','PUT'],community_approved:['unapprove','approval','DELETE'],official:['retire','outdated','PUT'],official_outdated:['restore','outdated','DELETE']};
  const [label,path,method]=transitions[b.status];
  return <article className="published-build"><header><h2><a href={pageUrl(lang,'builds')+'?id='+id}>{t.units[b.unit]}</a></h2>
    <p>{t[b.status]} · {b.tier}{b.nickname?' · '+b.nickname:''}</p></header>
    <p>{[b.tasks.primary,...b.tasks.additional].map(k=>t[k]).join(' · ')}</p>
    <div className="build-roles">{['commander','adjutant'].map(role=>{
      const r=b[role],o=c.officerById[r.officer];return <section key={role}><small>{t[role]}</small>
        <h3>{c.names[r.officer]?.name??r.officer}</h3>{o&&<img loading="lazy" className="build-portrait" src={base+o.portrait} alt=""/>}
        <p>{loadoutName(c.rules.items[r.item]?.name??r.item,lang)}</p>
        {role==='adjutant'&&!r.skills.length&&<p>{t.donated}</p>}<ul>{r.skills.map(s=><li key={s}>{c.descriptions[s]?.name??s}</li>)}</ul></section>;
    })}</div>
    {(b.sourcePages??[]).map((source,index)=>{
      const [route,anchor]=source.split('#');
      return <a key={source} href={pageUrl(lang,route)+'#'+anchor}>{t.original}{b.sourcePages.length>1?' '+(index+1):''}</a>;
    })}
    {token&&<div className="build-tools"><button disabled={busy} onClick={()=>action(path,method)}>{t[label]}</button>
      <button onClick={()=>{setTasks(b.tasks);setEditing(!editing);}}>{t.editTasks}</button>
      {editing&&<form onSubmit={e=>{e.preventDefault();action('tasks','PATCH',tasks);}}><TaskFields tasks={tasks} setTasks={setTasks} t={t} rules={c.rules}/><button disabled={busy}>{t.save}</button></form>}
      {error&&<p role="alert">{error}</p>}</div>}
  </article>;
}

function Builds({lang,guides: routeGuides,recommended=false}){
  const t=copy[lang],c=useCatalog(lang),token=useAdmin();
  const [editor,setEditor]=useState(!recommended),[unit,setUnit]=useState(''),[officer,setOfficer]=useState(''),[tier,setTier]=useState(''),[task,setTask]=useState(''),[approved,setApproved]=useState(false);
  const [rows,setRows]=useState([]),[state,setState]=useState('loading'),[revision,refresh]=useState(0);
  const [id,setId]=useState(null);
  useEffect(()=>{const target=new URLSearchParams(location.search).get('id')||'';setId(target);if(target)setEditor(false);},[]);
  useEffect(()=>{
    if(id===null)return;
    const controller=new AbortController();setState('loading');
    readBuilds({id,recommended,signal:controller.signal}).then(list=>{
      const status=list[0]?.data.status;
      if(id && ((!recommended&&status==='official')||(recommended&&['community','official_outdated'].includes(status)))){
        location.replace(pageUrl(lang,recommended?'builds':'recommendations')+'?id='+encodeURIComponent(id));return;
      }
      setRows(list);setState('');
    })
      .catch(()=>{if(!controller.signal.aborted)setState('failed');});
    return ()=>controller.abort();
  },[id,recommended,revision,lang]);
  const filtered=rows.filter(({data:b})=>(!unit||b.unit===unit)&&(!officer||[b.commander.officer,b.adjutant.officer].includes(officer))&&
    (!tier||b.tier===tier)&&(!task||[b.tasks.primary,...b.tasks.additional].includes(task))&&(!approved||b.status==='community_approved'));
  const guides={tanks,infantry,artillery,aircraft,naval};
  return <main className="section build-page" id="guide"><h1>{recommended?t.recommendations:t.builds}</h1><p>{recommended?t.introRec:t.introBuild}</p>
    {recommended && <OfficerBuildLinks lang={lang} guides={routeGuides}/>}
    <nav className="build-tools"><a href={pageUrl(lang,recommended?'builds':'recommendations')}>{recommended?t.builds:t.recommendations}</a>
      <a href={pageUrl(lang,'officers')}>{t.catalog}</a>
      {id&&<a href={pageUrl(lang,'builds')}>{t.all}</a>}</nav>
    {recommended&&<nav className="build-tools">{!id&&<a href="#guide-builds">{t.guideBuilds}</a>}{Object.entries(guides).map(([k,g])=><a key={k} href={pageUrl(lang,k)}>{g[lang].title}</a>)}</nav>}
    {c&&!c.error?<><button aria-expanded={editor} onClick={()=>setEditor(!editor)}>{editor?t.close:t.newBuild}</button>
      {editor&&<Editor c={c} t={t} lang={lang} token={token} onSaved={()=>refresh(n=>n+1)}/>}
      {!id&&<h2>{t.filterBuilds}</h2>}{!id&&<div className="build-filters"><Select label={t.unit} value={unit} onChange={setUnit} options={Object.keys(c.rules.units).map(k=>[k,t.units[k]])}/>
        <ImagePicker clearable label={t.officer} t={t} value={officer} onChange={setOfficer} options={c.officers.map(o=>officerOption(o,c))}/>
        <Select label={t.tier} value={tier} onChange={setTier} options={['F2P','P2W'].map(k=>[k,k])}/>
        <Select label={t.taskFilter} value={task} onChange={setTask} options={c.rules.tasks.map(k=>[k,t[k]])}/>
        {!recommended&&<label><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/>{t.approved}</label>}</div>}
      {state?<p role="status">{t[state]}</p>:filtered.length?filtered.map(row=><Card key={row.id} {...{row,c,t,lang,token}} refresh={()=>refresh(n=>n+1)}/>):<p>{t.empty}</p>}</>:<p role="status">{c?t.failed:t.loading}</p>}
    {recommended&&id===''&&<GuideBuilds lang={lang} t={t}/>}
  </main>;
}
export const Community=({lang})=><Builds lang={lang}/>;
export const Recommendations=({lang,guides})=><Builds lang={lang} guides={guides} recommended/>;
