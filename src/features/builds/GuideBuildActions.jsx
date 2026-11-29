import React,{createContext,useContext,useEffect,useState} from 'react';
import {copy,readBuilds,useAdmin} from './data';
import BuildActions from './BuildActions';
import rules from '../../../public/catalog/build-rules.json';

const GuideAdmin=createContext(null);

export function useDirectionBuilds(){return useContext(GuideAdmin);}

export function GuideAdminProvider({children}){
  const token=useAdmin();
  const [revision,setRevision]=useState(0);
  const [index,setIndex]=useState(null);
  const [rows,setRows]=useState([]);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{

    const controller=new AbortController();
    setFailed(false);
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
  return <GuideAdmin.Provider value={{token,index,rows,failed,refresh:()=>setRevision(n=>n+1)}}>{children}</GuideAdmin.Provider>;
}

export function GuideBuildActions({anchor,lang}){
  const admin=useContext(GuideAdmin);
  if(!admin?.token)return null;
  const t=copy[lang];
  if(admin.failed)return <button type="button" onClick={admin.refresh}>{t.failed} · {t.retry}</button>;
  return admin.index?.get(anchor)?.map(({id,data:b})=><section className="guide-admin-actions" key={id}>
    <strong>{t.manageBuild} · {t.units[b.unit]}</strong><p>{t[b.status]} · {[b.tasks.primary,...b.tasks.additional].map(k=>t[k]).join(' · ')}</p>
    <BuildActions id={id} b={b} t={t} rules={rules} token={admin.token} refresh={admin.refresh}/>
  </section>)??null;
}
