import {GuideBuildActions,VariantAction,useDirectionBuilds} from './features/builds/GuideBuildActions';
import {copy as buildCopy} from './features/builds/data';
import React,{useEffect,useState} from 'react';
import {workbookLoadouts,workbookCopy} from './workbookLoadouts';
import SkillItem from './SkillItem';
import PairCard from './features/builds/PairCard';


import WorkbookGear,{singleRowCopy} from './WorkbookGear.jsx';
import {workbookGear,workbookGearCopy} from './workbookGear';
import {cardCopy,cardContext,referenceLoadouts,noSkillsCopy} from './officerCards';
import './officerCards.css';

export function guideVariants(key,original=referenceLoadouts[key]) {
  const choices=[...(original?[original]:[]),...(workbookLoadouts[key]||[])];
  if(!choices.length)choices.push(null);
  return choices.map(option=>({
    option,
    id:option===original?'original':option?'skills:'+JSON.stringify(option.officers.map(o=>[o.skills.map(s=>s.name),o.gear?.name??''])):'pair',
  }));
}
export default function OfficerPair({ pair, officers, lang, label, reason, groupId, featured = false, extraVariants=[], archiveVariant }) {
  const t=cardCopy[lang], context=cardContext(groupId), key=`${groupId}:${pair.join('+')}`, original=referenceLoadouts[key];
  const stagedGear=workbookGear[key], gearCopy=workbookGearCopy[lang];
  const directory=useDirectionBuilds();
  const anchor='pair-'+groupId+'-'+pair.join('-');
  const published=directory?.index?.get(anchor)??[];
  const archived=published.length>0&&published.every(row=>row.data.status==='official_outdated');
  const variants=guideVariants(key,original);
  const retired=v=>v.option===original&&published.length?archived:directory?.variants?.get(anchor)?.has(v.id);
  const flags=directory?.variants?.get(anchor);
  const options=variants.filter(v=>!flags?.has('deleted:'+v.id)&&(archiveVariant?archiveVariant.includes(v.id):directory?.token||!retired(v))).concat(extraVariants);
  // Direct publication links point to the nested card, including before its data arrives.
  const [choice,setSelected]=useState(()=>typeof location!=='undefined'&&location.hash.startsWith('#build-')?location.hash.slice(7):'');
  const current=options.find(v=>v.id===choice)??options[0],loadout=current?.option;
  useEffect(()=>{
    if(!extraVariants.length)return;
    const followHash=()=>{if(location.hash.startsWith('#build-'))setSelected(location.hash.slice(7));};
    window.addEventListener('hashchange',followHash);
    return ()=>window.removeEventListener('hashchange',followHash);
  },[extraVariants.length]);
  useEffect(()=>{
    if(current?.card&&location.hash==='#build-'+current.id)document.getElementById('build-'+current.id)?.scrollIntoView();
  },[current?.id]);
  const gearDialog=React.useRef(null);
  if(!current)return null;
  const selector=options.length>1&&<label className="build-variant-select">{buildCopy[lang].skillVariant}
    <select value={current.id} onChange={e=>setSelected(e.target.value)}>{options.map((v,i)=><option key={v.id} value={v.id}>{v.id==='original'?workbookCopy[lang].original:buildCopy[lang].skillVariant+' '+(i+1)}{v.nickname?' · '+v.nickname:''}</option>)}</select>
  </label>;
  const unit={type:context.type,name:t.types[context.type]};
  if(current.card)return <div id={anchor} className="build-variant-card" data-pair={pair.join('+')}>
    {React.cloneElement(current.card,{selector,guideUnit:unit,reason})}
  </div>;

  const gearLabel=singleRowCopy[lang][0];
  const preview=stagedGear&&(stagedGear.rows?.[0]??stagedGear.options??stagedGear.target??[]);
  const gearButton=stagedGear&&<button type="button" className="build-gear-item shared-gear" aria-haspopup="dialog"
    onClick={()=>gearDialog.current.showModal()}>
    <span aria-hidden="true">{preview.slice(0,2).map(item=><img key={item} alt="" loading="lazy"
      src={import.meta.env.BASE_URL+'guides/officers/gear/workbook/'+item+'.png'}/>)}</span>
    {gearLabel}
  </button>;
  const roles=pair.map((id,index)=>{
    const role=loadout?.officers[index];
    return {
      name:officers[id][lang]??officers[id].en,portrait:'officers/'+id+'.png',
      label:loadout&&loadout.rolesAssigned!==false?(index===0?buildCopy[lang].commander:buildCopy[lang].adjutant):t.officer+' '+(index+1),
      gear:role?.gear?.name,
      level:role?.gear&&(loadout.copy?loadout.copy[lang].level:t.exampleLevel),
      pendingGear:gearButton||role&&!role.gear&&<p className="build-pending">{workbookCopy[lang].gear}</p>,
      skills:role?.noSkillsToTrain?<p className="build-no-skills">{noSkillsCopy[lang]}</p>:
        role?.skills.length?<ul className="build-item-list">{role.skills.map(item=>
          <SkillItem key={item.name} item={item} lang={lang}/>)}</ul>:
        <p className="build-pending">{role||stagedGear?gearCopy.skillsPending:t.pending}</p>
    };
  });
  const actions=directory?.token&&(!archiveVariant&&loadout===original&&published.length>0
    ?<GuideBuildActions lang={lang} anchor={anchor}/>
    :<VariantAction draft={{pair,loadout,context}} key={current.id} anchor={anchor} variant={current.id} lang={lang}/>);
  return <PairCard id={archiveVariant?undefined:anchor} pair={pair.join('+')} author="SYNDICATE"
    {...{lang,roles,selector,unit,reason,actions,featured}}
    meta={[label,context.mode&&t.modes[context.mode]].filter(Boolean).join(' · ')}
    description={<>{loadout?.title&&<p className="build-loadout-title" lang="en" dir="ltr">{loadout.title}</p>}
      {loadout===original&&published.map(row=>row.data.description&&<p key={row.id} dir="auto" className="published-description">{row.data.description}</p>)}</>}>
      {stagedGear&&<>
        {roles.every(role=>role.gear)&&gearButton}
        <dialog className="shared-gear-dialog" ref={gearDialog} aria-label={gearLabel}>
          <form method="dialog"><button>{buildCopy[lang].close}</button></form>
          <WorkbookGear gear={stagedGear} lang={lang}/>
        </dialog>
      </>}
      <p className="build-role-note">{loadout?(stagedGear&&!stagedGear.naval&&loadout.source==='syndicate-workbooks'?gearCopy.skillsNote:loadout.copy?loadout.copy[lang].note:t.referenceNote):t.rolesNote}</p>
      {loadout&&<span className="build-reference-label">{loadout.copy?loadout.copy[lang].credit:t.reference}</span>}
  </PairCard>;
}
