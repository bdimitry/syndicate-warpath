import React,{useState} from 'react';
import {TaskFields} from './Editor';
import {writeApi} from './data';

export default function BuildActions({id,b,t,token,refresh,rules}){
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
  return <div className="build-tools"><button disabled={busy} onClick={()=>action(path,method)}>{t[label]}</button>
      <button onClick={()=>{setTasks(b.tasks);setEditing(!editing);}}>{t.editTasks}</button>
      {editing&&<form onSubmit={e=>{e.preventDefault();action('tasks','PATCH',tasks);}}><TaskFields tasks={tasks} setTasks={setTasks} t={t} rules={rules}/><button disabled={busy}>{t.save}</button></form>}
      {error&&<p role="alert">{error}</p>}</div>;
}
