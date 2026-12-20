import React,{useState} from 'react';
import EditBuild from './EditBuild';
import {TaskFields} from './Editor';
import {writeApi} from './data';

export default function BuildActions({id,b,t,token,refresh,rules,lang}){
  const [editing,setEditing]=useState(false),[tasks,setTasks]=useState(b.tasks);
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const [description,setDescription]=useState('');
  const [nickname,setNickname]=useState('');
  async function action(path,method,body){
    setBusy(true);setError('');
    try{await writeApi('/api/admin/builds/'+id+(path?'/'+path:''),method,body,token);setEditing(false);refresh();}
    catch(e){setError(t.failed+' · '+e.message);}
    finally{setBusy(false);}
  }
  const transitions={community:['approve','approval','PUT'],community_approved:['unapprove','approval','DELETE'],official:['retire','outdated','PUT'],official_outdated:['restore','outdated','DELETE']};
  const [label,path,method]=transitions[b.status];
  return <div className="build-tools">
      <EditBuild key={id} {...{id,b,t,token,refresh,lang}}/>
      <button disabled={busy} onClick={()=>action(path,method)}>{t[label]}</button>
      <button disabled={busy} onClick={()=>{setTasks(b.tasks);setEditing(editing==='tasks'?false:'tasks');}}>{t.editTasks}</button>
      <button disabled={busy} onClick={()=>{setDescription(b.description??'');setEditing(editing==='description'?false:'description');}}>{t.buildDescription}</button>
      <button disabled={busy} onClick={()=>{setNickname(b.nickname??'');setEditing(editing==='nickname'?false:'nickname');}}>{t.editAuthor}</button>
      <button disabled={busy} onClick={()=>{if(window.confirm(t.confirmDelete))action('','DELETE');}}>{t.deleteBuild}</button>
      {editing==='nickname'&&<form onSubmit={e=>{e.preventDefault();action('nickname','PATCH',{nickname});}}>
        <label>{t.nickname}<input dir="auto" value={nickname} onChange={e=>setNickname(e.target.value)}/></label>
        <button disabled={busy}>{t.save}</button>
      </form>}
      {editing==='tasks'&&<form onSubmit={e=>{e.preventDefault();action('tasks','PATCH',tasks);}}><TaskFields tasks={tasks} setTasks={setTasks} t={t} rules={rules}/><button disabled={busy}>{t.save}</button></form>}
      {editing==='description'&&<form onSubmit={e=>{e.preventDefault();action('description','PATCH',{description});}}>
        <label>{t.buildDescription}<textarea rows={3} dir="auto" value={description} onChange={e=>setDescription(Array.from(e.target.value).slice(0,400).join(''))}/></label>
        <small>{Array.from(description).length} / 400</small><button disabled={busy}>{t.save}</button>
      </form>}
      {error&&<p role="alert">{error}</p>}</div>;
}
