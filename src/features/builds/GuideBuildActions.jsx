import React,{createContext,useContext,useEffect,useState} from 'react';
import {copy,readBuilds,useAdmin,readArchivedVariants,writeApi} from './data';
import EditBuild from './EditBuild';
import BuildActions from './BuildActions';
import rules from '../../../public/catalog/build-rules.json';

const GuideAdmin=createContext(null);

export function useDirectionBuilds(){return useContext(GuideAdmin);}

export function GuideAdminProvider({children}){
  const token=useAdmin();
  const [revision,setRevision]=useState(0);
  const [index,setIndex]=useState(null);
  const [variants,setVariants]=useState(null),[variantFailed,setVariantFailed]=useState(false);
  const [rows,setRows]=useState([]);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{

    const controller=new AbortController();
    setFailed(false);setVariantFailed(false);
    readArchivedVariants(controller.signal).then(v=>{if(!controller.signal.aborted)setVariants(v)}).catch(()=>{if(!controller.signal.aborted)setVariantFailed(true)});

    readBuilds({sourceBuilds:true,signal:controller.signal}).then(rows=>{
      const byAnchor=new Map();
      for(const row of rows)for(const source of row.data.sourcePages??[]){
        const anchor=source.split('#')[1];
        if(!byAnchor.has(anchor))byAnchor.set(anchor,[]);
        byAnchor.get(anchor).push(row);
      }
      if(!controller.signal.aborted){setIndex(byAnchor);setRows(rows);}
    }).catch(()=>{if(!controller.signal.aborted)setFailed(true)});
    return ()=>controller.abort();
  },[token,revision]);
  return <GuideAdmin.Provider value={{variants,variantFailed,token,index,rows,failed,revision,refresh:()=>setRevision(n=>n+1)}}>{children}</GuideAdmin.Provider>;
}

export function GuideBuildActions({anchor,lang}){
  const admin=useContext(GuideAdmin);
  if(!admin?.token)return null;
  const t=copy[lang];
  if(admin.failed)return <button type="button" onClick={admin.refresh}>{t.failed} · {t.retry}</button>;
  return admin.index?.get(anchor)?.map(({id,data:b})=><section className="guide-admin-actions" key={id}>
    <strong>{t.manageBuild} · {t.units[b.unit]}</strong><p>{t[b.status]} · {[b.tasks.primary,...b.tasks.additional].map(k=>t[k]).join(' · ')}</p>
    <BuildActions lang={lang} id={id} b={b} t={t} rules={rules} token={admin.token} refresh={admin.refresh}/>
  </section>)??null;
}

export function VariantAction({anchor,variant,lang,draft}){
  const admin=useDirectionBuilds(),t=copy[lang];
  const [busy,setBusy]=useState(false),[error,setError]=useState(false);
  if(!admin?.token)return null;
  if(admin.variantFailed||admin.failed)return <button onClick={admin.refresh}>{t.failed} · {t.retry}</button>;
  if(!admin.variants||!admin.index)return null;
  const retired=admin.variants.get(anchor)?.has(variant);
  async function change(remove=false){
    if(remove&&!window.confirm(t.confirmDelete))return;
    setBusy(true);setError(false);
    try{await writeApi('/api/admin/guide-variants/'+(remove?'deleted':'outdated'),remove||!retired?'PUT':'DELETE',{anchor,variant},admin.token);admin.refresh()}
    catch{setError(true)}finally{setBusy(false)}
  }
  return <section className="guide-admin-actions"><EditBuild lang={lang} t={t} draft={draft} source={{anchor,variant}} token={admin.token} refresh={admin.refresh}/>
    <strong>{t[retired?'official_outdated':'official']}</strong>
    <button type="button" disabled={busy} onClick={()=>change()}>{t[retired?'restore':'retire']}</button>
    <button type="button" disabled={busy} onClick={()=>change(true)}>{t.deleteBuild}</button>
    {error&&<p role="alert">{t.failed}</p>}</section>;
}
