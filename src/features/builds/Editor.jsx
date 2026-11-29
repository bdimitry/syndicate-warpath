import React,{useState} from 'react';
import {writeApi,compatibleOfficer,compatibleSkill,description} from './data';
import {pageUrl} from '../../siteRoutes';
import {loadoutName} from '../../loadoutNames';

import ImagePicker,{officerOption} from './ImagePicker';

const blankRole=()=>({officer:'',item:'',skills:[]});
export function Select({label,value,onChange,options,required=false}) {
  return <label>{label}<select aria-label={label} required={required} value={value??''} onChange={e=>onChange(e.target.value)}>
    <option value="">—</option>{options.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>;
}
export function TaskFields({tasks,setTasks,t,rules}) {
  return <><Select label={t.primary} required value={tasks.primary} onChange={primary=>setTasks({primary,additional:tasks.additional.filter(k=>k!==primary)})} options={rules.tasks.map(k=>[k,t[k]])}/>
    <fieldset><legend>{t.additional}</legend>{rules.tasks.filter(k=>k!==tasks.primary).map(k=><label key={k}>
      <input type="checkbox" checked={tasks.additional.includes(k)} onChange={e=>setTasks({...tasks,additional:e.target.checked?[...tasks.additional,k]:tasks.additional.filter(v=>v!==k)})}/>{t[k]}</label>)}</fieldset></>;
}
export default function Editor({c,t,lang,token}) {
  const [unitId,setUnit]=useState('light-tank');
  const [roles,setRoles]=useState({commander:blankRole(),adjutant:blankRole()});
  const [tasks,setTasks]=useState({primary:'field',additional:[]});
  const [nickname,setNick]=useState(''),[official,setOfficial]=useState(false);
  const [result,setResult]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const unit=c.rules.units[unitId];
  function donated(pair){
    const officer=c.officerById[pair.adjutant.officer];
    return [officer?.skills,officer?.enhancedSkills].some(slots=>slots&&Object.values(slots).flat().some(id=>pair.commander.skills.includes(id)));
  }
  const locked=donated(roles);
  function slots(name){return name==='adjutant'&&locked?0:unit.category==='naval'?1:2;}
  function update(name,patch){
    setResult(null);
    const next={...roles,[name]:{...roles[name],...patch}};
    if(donated(next))next.adjutant={...next.adjutant,skills:[]};
    setRoles(next);
  }
  async function submit(e){
    e.preventDefault();setBusy(true);setError('');setResult(null);
    try {
      const r=await writeApi(token&&official?'/api/admin/builds':'/api/builds','POST',{unit:unitId,...roles,tasks,nickname},token&&official?token:null);
      setResult(r);
    } catch(e){setError(t.failed+' · '+e.message);}
    finally {setBusy(false);}
  }
  return <form className="build-form" onSubmit={submit}>
    <Select label={t.unit} required value={unitId} options={Object.keys(c.rules.units).map(id=>[id,t.units[id]])}
      onChange={id=>{setUnit(id);setRoles({commander:blankRole(),adjutant:blankRole()});setResult(null);}}/>
    {unit && <div className="build-roles">{['commander','adjutant'].map(name=>{
      const role=roles[name],other=roles[name==='commander'?'adjutant':'commander'];
      return <fieldset key={name}><legend>{t[name]}</legend>
        <ImagePicker t={t} label={t.officer} value={role.officer} onChange={officer=>update(name,{officer})}
          options={c.officers.filter(o=>compatibleOfficer(o,unit)&&o.id!==other.officer).map(o=>officerOption(o,c))}/>
        <Select label={t.item} required value={role.item} onChange={item=>update(name,{item})}
          options={Object.entries(c.rules.items).filter(([id,g])=>g.category===unit.category&&id!==other.item).map(([id,g])=>[id,loadoutName(g.name,lang)])}/>
        {name==='adjutant'&&locked&&<p role="status">{t.donated}</p>}
        {Array.from({length:slots(name)},(_,i)=>{
          const sibling=role.skills[1-i];
          const options=c.skills.filter(s=>compatibleSkill(s,unit,c) && !other.skills.includes(s.id) &&
            s.additionalGroup!==c.skillById[sibling]?.additionalGroup && !(name==='adjutant'&&s.additionalGroup==='action'));
          const selected=c.skillById[role.skills[i]];
          return <React.Fragment key={i}><ImagePicker t={t} label={t.skills+' '+(i+1)} value={role.skills[i]} onChange={id=>{
            const skills=[...role.skills];skills[i]=id;update(name,{skills});
          }} options={options.map(s=>({id:s.id,name:c.descriptions[s.id].name,image:s.icon,group:t[s.additionalGroup],detail:description(s,c.descriptions[s.id],1,lang)}))}/>
            {selected&&<details><summary>{c.descriptions[selected.id].name} · {t[selected.additionalGroup]}</summary>
              <p>{description(selected,c.descriptions[selected.id],1,lang)}</p>
              {Object.entries(selected.levelValues).map(([k,v])=><p key={k}>{c.descriptions[selected.id].levelLabels[k]} · {v.values.map(n=>new Intl.NumberFormat(lang,{style:v.unit==='fraction'?'percent':'decimal',maximumFractionDigits:3}).format(n)).join(' / ')}</p>)}
              {c.analogs.has(selected.id)&&<p>{t.analogs} · {[...c.analogs.get(selected.id)].map(id=>c.descriptions[id].name).join(', ')}</p>}
            </details>}</React.Fragment>;
        })}
      </fieldset>;
    })}</div>}
    <section className="studio-tasks"><TaskFields tasks={tasks} setTasks={setTasks} t={t} rules={c.rules}/></section>
    <section className="studio-publish"><label>{t.nickname}<input value={nickname} onChange={e=>setNick(e.target.value)}/></label>
    {token&&<label><input type="checkbox" checked={official} onChange={e=>setOfficial(e.target.checked)}/>{t.publishOfficial}</label>}
    <p>{t.repeatNote}</p><button disabled={!unit||busy||Object.entries(roles).some(([name,r])=>!r.officer||!r.item||r.skills.filter(Boolean).length!==slots(name))}>{busy?t.loading:t.publish}</button>
    {error&&<p role="alert">{error}</p>}{result&&<div role="status"><strong>{result.code?t.duplicate:t.saved}</strong>{' '}
      <a className="build-action" href={pageUrl(lang,'builds')+'?id='+encodeURIComponent(result.id)}>{t.open}</a></div>}
    </section>
  </form>;
}
