import React,{useId,useRef,useState} from 'react';

export default function ImagePicker({label,value,options,onChange,t,clearable=false,renderIcon}) {
  const dialog=useRef(null);
  const title=useId();
  const [query,setQuery]=useState('');
  const [group,setGroup]=useState('');
  const multiple=Array.isArray(value);
  const selected=options.find(option=>option.id===value);
  const groups=[...new Set(options.map(option=>option.group))];
  const filtered=options.filter(option=>(!group||option.group===group)&&
    [option.name,option.detail,option.searchText].join(' ').toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  function pick(id){onChange(id);if(!multiple)dialog.current.close();}
  return <div className="image-picker">
    <button type="button" className="picker-slot" aria-haspopup="dialog" onClick={()=>{
      setQuery('');setGroup('');dialog.current.showModal();
    }}>
      {selected?(renderIcon?renderIcon(selected):<img src={import.meta.env.BASE_URL+selected.image} alt=""/>):<span className="slot-plus" aria-hidden="true">+</span>}
      <span><small>{label}</small><strong>{multiple&&value.length?value.length:selected?.name|| (clearable?t.all:t.choose)}</strong></span>
    </button>
    <dialog ref={dialog} className="picker-dialog" aria-labelledby={title}>
      <header><h3 id={title}>{label}{multiple&&" ("+value.length+")"}</h3><button type="button" onClick={()=>dialog.current.close()}>{t.close}</button></header>
      <div className="picker-controls"><input type="search" aria-label={t.search} placeholder={t.search} value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault();}}/>
        {groups.length>1&&<select aria-label={t.tier} value={group} onChange={e=>setGroup(e.target.value)}><option value="">{t.all}</option>{groups.map(g=><option key={g}>{g}</option>)}</select>}
        {clearable&&<button type="button" onClick={()=>pick('')}>{t.all}</button>}</div>
      <div className="picker-grid">{filtered.map(o=><button type="button" key={o.id} data-choice={o.id} aria-pressed={multiple?value.includes(o.id):value===o.id} onClick={()=>pick(o.id)}>
        {renderIcon?renderIcon(o):<img loading="lazy" src={import.meta.env.BASE_URL+o.image} alt=""/>}<strong>{multiple&&value.includes(o.id)&&"✓ "}{o.name}</strong><small>{o.group}</small>{o.detail&&<span>{o.detail}</span>}
      </button>)}</div>{!filtered.length&&<p role="status">{t.noMatches}</p>}
    </dialog>
  </div>;
}
export function officerOption(o,c){
  const loc=c.names[o.id];
  const ambiguous=c.officers.some(other=>other.id!==o.id&&c.names[other.id].name===loc.name);
  const name=ambiguous&&loc.fullName ? loc.name+' · '+loc.fullName : loc.name;
  return {id:o.id,name,image:o.portrait,searchText:loc.fullName,group:o.specialBar==null?'':o.specialBar?'P2W':'F2P',detail:loc.labels.join(' · ')};
}
