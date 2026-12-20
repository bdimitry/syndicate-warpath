import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import Editor from './Editor';
import {useCatalog,writeApi} from './data';
import names from '../../officialLoadoutNames.json';
import {unitIds} from './guideUnits';

function guideBuild({pair,loadout,context},c){
  const {type,mode}=context;
  const unit=type==='artillery'?'artillery':unitIds[type]?.[0];
  const primary=mode==='garrison'?'garrison':mode==='b2b'?'siege':'field';
  function role(index){
    const row=loadout?.officers[index];
    const item=Object.keys(c.rules.items).find(key=>c.rules.items[key].name===row?.gear?.name);
    const skills=(row?.skills??[]).map(skill=>{
      const id=names[skill.name]?.key?.split('#').at(-1);
      return c.skillById[id]?.additionalEligible?id:'';
    });
    return {officer:pair[index],item:item??'',skills};
  }
  return {unit,commander:role(0),adjutant:role(1),tasks:{primary,additional:[]},nickname:'SYNDICATE'};
}

function EditDialog({id,b,draft,source,t,lang,token,refresh,close}){
  const dialog=useRef(null);
  const c=useCatalog(lang);
  const [saving,setSaving]=useState(false);
  const initial=React.useMemo(()=>b??(c&&!c.error?guideBuild(draft,c):null),[b,c,draft]);
  useEffect(()=>{
    const node=dialog.current;
    node.showModal();
    return ()=>node.close();
  },[]);
  async function save(build){
    setSaving(true);
    try{
      const path=id?'/api/admin/builds/'+id:'/api/admin/guide-variants/build';
      await writeApi(path,'PUT',{build,updatedAt:b?.updatedAt,source},token);
      close();
      refresh();
    }finally{setSaving(false)}
  }
  return createPortal(<dialog className="build-page build-studio edit-build-dialog" ref={dialog}
    aria-label={t.editBuild} onCancel={e=>{e.preventDefault();if(!saving)close();}}>
    <header><h2>{t.editBuild}</h2><button type="button" disabled={saving} onClick={close}>{t.close}</button></header>
    {!c||c.error?<p role="status">{c?t.failed:t.loading}</p>:
      <Editor {...{c,t,lang,token}} initial={initial} onSave={save}/>}
  </dialog>,document.body);
}

export default function EditBuild(props){
  const [open,setOpen]=useState(false);
  return <>
    <button type="button" className="edit-build" onClick={()=>setOpen(true)}>{props.t.editBuild}</button>
    {open&&<EditDialog {...props} close={()=>setOpen(false)}/>}
  </>;
}
