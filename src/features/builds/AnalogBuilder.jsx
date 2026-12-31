import React,{useState} from 'react';
import {copy,metadata,useAdmin,useCatalog,writeApi} from './data';
import {skillOptions} from './Editor';
import ImagePicker from './ImagePicker';
import {pageUrl} from '../../siteRoutes';

export const analogCopy=metadata('analogBuilder','analogBuilder');

export default function AnalogBuilder({lang}){
  const token=useAdmin(),t=copy[lang];
  return <main id="guide" className="section build-page build-studio"><h1>{t.analogBuilder}</h1>
    {token?<Pairs lang={lang} t={t} token={token}/>:<a href={pageUrl(lang,'admin')}>{t.adminLogin}</a>}</main>;
}

function Pairs({lang,t,token}){
  const [revision,refresh]=useState(0),c=useCatalog(lang,revision);
  const [first,setFirst]=useState(''),[pending,setPending]=useState([]);
  const [busy,setBusy]=useState(false),[failed,setFailed]=useState(false);
  if(c?.error||c?.analogStatus==='failed')return <p role="alert">{t.failed} <button onClick={()=>refresh(v=>v+1)}>{t.retry}</button></p>;
  if(c?.analogStatus!=='ready')return <p role="status">{t.loading}</p>;
  const options=skillOptions(c,t,lang);
  const available=options.filter(o=>o.id!==first&&!c.analogs.get(first)?.has(o.id));
  const selected=pending.filter(id=>available.some(o=>o.id===id));
  function toggle(id){
    setPending(selected.includes(id)?selected.filter(other=>other!==id):[...selected,id]);
  }
  // Show each link once, prioritizing the selected skill and then larger groups.
  const seen=new Set();
  const groups=[...c.analogs].sort(([a,x],[b,y])=>
    Number(b===first)-Number(a===first)||y.size-x.size||a.localeCompare(b)
  ).flatMap(([a,ids])=>{
    seen.add(a);
    const links=[...ids].filter(b=>!seen.has(b));
    return links.length?[[a,links]]:[];
  });
  async function change(a,ids,method){
    setBusy(true);setFailed(false);
    const remaining=[...ids];
    try{
      for(const b of ids){
        await writeApi('/api/admin/skill-analogs/'+a+'/'+b,method,null,token);
        remaining.shift();
      }
    }catch{setFailed(true);}
    finally{
      if(method==='PUT')setPending(remaining);
      refresh(v=>v+1);
      setBusy(false);
    }
  }
  function skill(id){return <span><img width="36" height="36" alt="" src={import.meta.env.BASE_URL+c.skillById[id].icon}/> {c.descriptions[id].name}</span>;}
  return <><fieldset disabled={busy} className="analog-fields"><legend>{t.linkSkills}</legend>
    <ImagePicker t={t} label={t.firstSkill} options={options} value={first} onChange={id=>{setFirst(id);setPending([]);}}/>
    {first&&<ImagePicker t={t} label={t.analogs} options={available} value={selected} onChange={toggle}/>}
    <button disabled={!first||!selected.length} onClick={()=>change(first,selected,'PUT')}>{t.linkSkills}</button>
    {selected.length>0&&<div className="analog-selected">{selected.map(id=>
      <button key={id} type="button" onClick={()=>toggle(id)}>{skill(id)} ×</button>)}</div>}
    </fieldset>
    {failed&&<p role="alert">{t.failed}</p>}
    {groups.length?<ul className="analog-pairs">{groups.map(([a,links])=>
      <li key={a}>{skill(a)} ↔ <div className="analog-links">{links.map(b=>
        <div key={b}>{skill(b)}
          <button disabled={busy} onClick={()=>change(a,[b],'DELETE')}>{t.removePair}</button>
        </div>)}</div></li>)}</ul>:<p>{t.noPairs}</p>}</>;
}
