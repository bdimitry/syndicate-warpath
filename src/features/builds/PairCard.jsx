import React from 'react';
import {unitExamples} from '../../officerCards';
import Why from '../../Why';
import GearIcon from '../../GearIcon';
import {loadoutName} from '../../loadoutNames';
import {copy} from './data';

const base=import.meta.env.BASE_URL;

function Unit({type,name,href}){
  const Heading=href?'h2':'h3';
  const combined=type==='artillery';
  return <div className={'build-unit'+(combined?' build-unit-combined':'')}>
    {(combined?['howitzer','rocket']:[type]).filter(Boolean).map(key=>
      <img key={key} src={base+'guides/officers/units/'+key+'.png'} alt="" width="300" height="300" loading="lazy"/>)}
    <div className="build-unit-label">
      <Heading className="build-pair-title">{href?<a href={href}>{name}</a>:name}</Heading>
      <span lang="en" dir="ltr">{unitExamples[type]}</span>
    </div>
    <span className="build-unit-rank" role="img" aria-label={name+' · 9.2'}
      style={{backgroundImage:'url('+base+'guides/officers/references/skill-reference.jpg)'}}/>
  </div>;
}

export default function PairCard({lang,id,pair,featured,unit,meta,selector,author,roles,description,children,reason,actions}){
  const t=copy[lang];
  return <div id={id} data-pair={pair} className={'published-build tank-pair officer-build-card pair-card'+(featured?' tank-pair-featured':'')}>
    <div className="build-body">
      <header className="pair-heading">
        <div className="pair-meta">{meta}</div>
        <Unit {...unit}/>
        {selector||<bdi className="pair-author">{author}</bdi>}
      </header>
      {description}
      <div className="build-role-grid">{roles.map((role,i)=>
        <section className={'build-role-panel build-role-'+i} key={i}>
          <div className="build-portrait">{role.portrait&&<img src={base+role.portrait} alt={role.name} loading="lazy"/>}</div>
          <div className="role-loadout">
            <p className="build-role-label">{role.label}</p>
            <strong className="build-role-name"><bdi>{role.name}</bdi></strong>
            {(role.gear||role.pendingGear)&&<p className="build-field-label">{t.item}</p>}
            {role.gear?<div className="build-gear-item" data-gear={role.gear}>
              <GearIcon name={role.gear}/><span><bdi>{loadoutName(role.gear,lang)}</bdi></span>
            </div>:role.pendingGear}
            {role.level&&<small className="build-example-level">{role.level}</small>}
            <p className="build-field-label">{t.skills}</p>
            {role.skills}
          </div>
        </section>)}</div>
      {children}
      <Why lang={lang}>{reason}</Why>
      {actions&&<details className="pair-management"><summary>{t.manageBuild}</summary>{actions}</details>}
    </div>
  </div>;
}
