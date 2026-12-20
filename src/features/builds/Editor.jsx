import React,{useMemo,useState} from 'react';
import {artilleryUnits,writeApi,compatibleOfficer,compatibleSkill,skillText,skillGenerations} from './data';
import {pageUrl} from '../../siteRoutes';
import {loadoutName} from '../../loadoutNames';

import ImagePicker,{officerOption} from './ImagePicker';

import GearIcon from '../../GearIcon';

function gearArt(option){
  if(option.category==='ground')return <GearIcon name={option.gameName}/>;
  return <img loading="lazy" src={import.meta.env.BASE_URL+'guides/officers/gear/workbook/'+option.id+'.png'} alt=""/>;
}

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
export default function Editor({c,t,lang,token,official=false,initial,onSave}) {
  const [unitId,setUnit]=useState(initial?.unit==='artillery'?'howitzer':initial?.unit??'light-tank');
  const [roles,setRoles]=useState({commander:initial?.commander??blankRole(),adjutant:initial?.adjutant??blankRole()});
  const [tasks,setTasks]=useState(initial?.tasks??{primary:'field',additional:[]});
  const [buildDescription,setBuildDescription]=useState(initial?.description??'');
  const [nickname,setNick]=useState(initial?.nickname??'');
  const [result,setResult]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [both,setBoth]=useState(initial?.unit==='artillery');
  const unit=c.rules.units[unitId];
  const shared=both&&artilleryUnits.includes(unitId);
  const pickerSkills=useMemo(()=>{
    const options=skillOptions(c,t,lang,unit,initial);
    return shared ? options.filter(s=>artilleryUnits.every(id=>compatibleSkill(s,c.rules.units[id],c))) : options;
  },[unit,c,t,lang,shared,initial]);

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
      const build={unit:shared?'artillery':unitId,...roles,tasks,nickname,description:buildDescription};
      if(onSave)return await onSave(build);
      if(!build.description.trim())delete build.description;
      const r=await writeApi(official?'/api/admin/builds':'/api/builds','POST',build,token&&official?token:null);
      setResult(r);
    } catch(e){
      const field = e.message.split('.').map(key=>Object.hasOwn(t,key)&&typeof t[key]==='string'?t[key]:'').filter(Boolean);
      setError([t.failed,...field].join(' · '));
    }
    finally {setBusy(false);}
  }
  return <form className="build-form" onSubmit={submit}>
    <Select label={t.unit} required value={unitId} options={Object.keys(c.rules.units).map(id=>[id,t.units[id]])}
      onChange={id=>{setUnit(id);setBoth(false);if(!artilleryUnits.includes(id)||!artilleryUnits.includes(unitId))setRoles({commander:blankRole(),adjutant:blankRole()});setResult(null);}}/>
    {artilleryUnits.includes(unitId)&&<label className="both-artillery">
      <input type="checkbox" checked={both} onChange={e=>{setBoth(e.target.checked);setResult(null);}}
        disabled={Object.values(roles).some(role=>role.skills.some(id=>id&&
          !artilleryUnits.every(key=>compatibleSkill(c.skillById[id],c.rules.units[key],c))))}/>
      {t.bothArtillery}
    </label>}
    {unit && <div className="build-roles">{['commander','adjutant'].map(name=>{
      const role=roles[name],other=roles[name==='commander'?'adjutant':'commander'];
      return <fieldset key={name}><legend>{t[name]}</legend>
        <ImagePicker t={t} label={t.officer} value={role.officer} onChange={officer=>update(name,{officer})}
          options={c.officers.filter(o=>compatibleOfficer(o,unit)&&o.id!==other.officer).map(o=>officerOption(o,c))}/>
        <ImagePicker label={t.item} t={t} renderIcon={gearArt} value={role.item} onChange={item=>update(name,{item})}
          options={Object.entries(c.rules.items).filter(([id,g])=>g.category===unit.category&&id!==other.item).map(([id,g])=>({id,category:g.category,gameName:g.name,name:loadoutName(g.name,lang)}))}/>
        {name==='adjutant'&&locked&&<p role="status">{t.donated}</p>}
        {Array.from({length:slots(name)},(_,i)=>{
          const sibling=role.skills[1-i];
          const options=pickerSkills.filter(s=>!other.skills.includes(s.id) &&
            s.additionalGroup!==c.skillById[sibling]?.additionalGroup && !(name==='adjutant'&&s.additionalGroup==='action'));
          const selected=c.skillById[role.skills[i]];
          return <React.Fragment key={i}><ImagePicker t={t} label={t.skills+' '+(i+1)} value={role.skills[i]} onChange={id=>{
            const skills=[...role.skills];skills[i]=id;update(name,{skills});
          }} options={options}/>
            {selected&&<details><summary>{c.descriptions[selected.id].name} · {t[selected.additionalGroup]}</summary>
              <p className="skill-text">{t.level} 5 · {skillText(c,selected.id,5,lang)}</p>
              {skillGenerations(c,selected.id).length===1&&Object.entries(selected.levelValues).map(([k,v])=><p key={k}>{c.descriptions[selected.id].levelLabels[k]} · {new Intl.NumberFormat(lang,{style:v.unit==='fraction'?'percent':'decimal',maximumFractionDigits:3}).format(v.values[4]??v.values.at(-1))}</p>)}
              {c.analogs.has(selected.id)&&<p>{t.analogs} · {[...c.analogs.get(selected.id)].map(id=>c.descriptions[id].name).join(', ')}</p>}
            </details>}</React.Fragment>;
        })}
      </fieldset>;
    })}</div>}
    <section className="studio-tasks"><TaskFields tasks={tasks} setTasks={setTasks} t={t} rules={c.rules}/></section>
    <section className="studio-publish"><label>{t.nickname}<input value={nickname} onChange={e=>setNick(e.target.value)}/></label>
    <label className="build-description-field">{t.buildDescription}
      <textarea rows={3} dir="auto" value={buildDescription} onChange={e=>setBuildDescription(Array.from(e.target.value).slice(0,400).join(''))}/>
      <small><bdi>{Array.from(buildDescription).length} / 400</bdi></small>
    </label>
    {!onSave&&<p>{t.repeatNote}</p>}<button disabled={!unit||busy||Object.entries(roles).some(([name,r])=>!r.officer||!r.item||r.skills.filter(Boolean).length!==slots(name))}>{busy?t.loading:onSave?t.save:t.publish}</button>
    {error&&<p role="alert">{error}</p>}{result&&<div role="status"><strong>{result.code?t.duplicate:t.saved}</strong>{' '}
      <a className="build-action" href={pageUrl(lang,'builds')+'?id='+encodeURIComponent(result.id)}>{t.open}</a></div>}
    </section>
  </form>;
}

export function skillOptions(c,t,lang,unit,initial){
    const existing=new Set([...(initial?.commander.skills??[]),...(initial?.adjutant.skills??[])]);
    const skillOwners=new Map(),enhancedVariants=new Set();
    for(const o of c.officers){
      for(const [slot,ids] of Object.entries(o.skills)){
        for(const id of ids)skillOwners.set(id,o.id);
        for(const id of o.enhancedSkills?.[slot]??[]){
          if(!ids.includes(id)&&ids.some(base=>c.skillById[base]?.icon===c.skillById[id]?.icon))enhancedVariants.add(id);
        }
      }
    }
    const skills=c.skills.filter(s=>s.additionalEligible&&(!unit||compatibleSkill(s,unit,c))&&(!enhancedVariants.has(s.id)||existing.has(s.id)));
    const counts=new Map();
    for(const s of skills){const n=c.descriptions[s.id].name;counts.set(n,(counts.get(n)??0)+1);}
    return skills.map(s=>{
      const owner=c.names[skillOwners.get(s.id)];
      const name=c.descriptions[s.id].name;
      const title=counts.get(name)>1&&owner ? name+' · '+owner.name : name;
      const source=owner&&counts.get(name)===1 ? owner.name+' · ' : '';
      return {...s,name:title,image:s.icon,group:t[s.additionalGroup],searchText:owner?.fullName,
        detail:source+t.level+' 5 · '+skillText(c,s.id,5,lang)};
    });
}
