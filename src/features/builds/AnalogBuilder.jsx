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
  const [first,setFirst]=useState(''),[second,setSecond]=useState('');
  const [busy,setBusy]=useState(false),[failed,setFailed]=useState(false);
  if(c?.error||c?.analogStatus==='failed')return <p role="alert">{t.failed} <button onClick={()=>refresh(v=>v+1)}>{t.retry}</button></p>;
  if(c?.analogStatus!=='ready')return <p role="status">{t.loading}</p>;
  const options=skillOptions(c,t,lang);
  const pairs=[...c.analogs].flatMap(([a,ids])=>[...ids].filter(b=>a<b).map(b=>[a,b]));
  async function change(a,b,method){
    setBusy(true);setFailed(false);
    try{
      await writeApi('/api/admin/skill-analogs/'+a+'/'+b,method,null,token);
      setSecond('');refresh(v=>v+1);
    }catch{setFailed(true);}finally{setBusy(false);}
  }
  function skill(id){return <span><img width="36" height="36" alt="" src={import.meta.env.BASE_URL+c.skillById[id].icon}/> {c.descriptions[id].name}</span>;}
  return <><fieldset disabled={busy} className="analog-fields"><legend>{t.linkSkills}</legend>
    <ImagePicker t={t} label={t.firstSkill} options={options} value={first} onChange={id=>{setFirst(id);setSecond('');}}/>
    <ImagePicker t={t} label={t.secondSkill} options={options.filter(o=>o.id!==first&&!c.analogs.get(first)?.has(o.id))} value={second} onChange={setSecond}/>
    <button disabled={!first||!second} onClick={()=>change(first,second,'PUT')}>{t.linkSkills}</button></fieldset>
    {failed&&<p role="alert">{t.failed}</p>}
    {pairs.length?<ul className="analog-pairs">{pairs.map(([a,b])=><li key={a+'-'+b}>{skill(a)} ↔ {skill(b)}
      <button disabled={busy} onClick={()=>change(a,b,'DELETE')}>{t.removePair}</button></li>)}</ul>:<p>{t.noPairs}</p>}</>;
}
