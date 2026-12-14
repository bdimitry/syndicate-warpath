import React from 'react';
import {pageUrl} from './siteRoutes';
import {tanks,tankGroups,tankOfficers} from './tanks';
import {infantry,infantryGroups,infantryOfficers} from './infantry';
import {aircraft,aircraftGroups,aircraftOfficers} from './airNaval';
import {research} from './research';
import {units} from './units';
import {rationale} from './rationale';
import Why from './Why';

const branches = {
  tanks:[tanks,tankGroups,tankOfficers],
  infantry:[infantry,infantryGroups,infantryOfficers],
  aircraft:[aircraft,aircraftGroups,aircraftOfficers]
};

function sections(page,lang) {
  const why = rationale[lang], stages = research[lang].stages;
  const stage = i => ({title:stages[i].title,text:stages[i].text,reason:why.research[i],route:'research',anchor:'research-'+i});
  if(page==='first-research') return [
    ...stages[0].tracks.map(([title,text],i)=>({title,text,reason:why.researchTracks[i],route:'research',anchor:'research-0'})),
    stage(1)
  ];
  if(page==='fast-progress') return [
    stage(0),
    ...units[lang].rules.map(([title,text],i)=>({title,text,reason:why.units.rules[i],route:'units',anchor:'lesson-1'}))
  ];

  function role(route,index,choices=[0]) {
    const [copy,groups,names] = branches[route], t = copy[lang];
    const pairs = choices.map(choice=>{
      const ids = groups[index].pairs[choice];
      const label = ids.map(id=>names[id][lang] || names[id].en).join(' + ');
      return <div key={label}>
        <div aria-hidden="true">{ids.map(id=><img key={id} alt="" width="64" height="64" style={{objectFit:'contain'}} src={import.meta.env.BASE_URL+'officers/'+id+'.png'}/>)}</div>
        <h3>{label}</h3>
        <p>{t.reasons[index][choice]}</p>
      </div>;
    });
    return {title:t.headings[index+1],text:t.groupIntros[index],reason:t.groupWhys[index],pairs,route,anchor:route+'-'+(index+1)};
  }
  if(page==='officer-pairs') return Object.keys(branches).flatMap(route=>[role(route,0),role(route,1)]);
  if(page==='tank-builds') return [2,3,4,5,6].map(i=>role('tanks',i));
  return [role('tanks',0,[0,1,2]),role('tanks',2,[0,1]),role('tanks',6)];
}

export default function QuickGuide({page,lang,guides}) {
  const copy = guides[page], {back,toc} = units[lang];
  const items = sections(page,lang);
  return <main id="guide" className="guide">
    <div className="guide-cover section">
      <a className="text-link" href={pageUrl(lang)}>{back}</a>
      <p className="eyebrow">SYNDICATE / WARPATH</p>
      <h1>{copy.title}</h1><p className="intro">{copy.intro}</p>
    </div>
    <div className="guide-layout section">
      <aside><p className="eyebrow">{toc}</p><nav aria-label={toc}>
        {items.map(({title},i)=><a key={i} href={'#topic-'+i}><span>0{i+1}</span>{title}</a>)}
      </nav></aside>
      <article>{items.map(({title,text,reason,pairs,route,anchor},i)=>
        <section id={'topic-'+i} key={i}>
          <h2>{title}</h2><p>{text}</p><Why lang={lang}>{reason}</Why>
          {pairs}
          <a className="text-link" href={pageUrl(lang,route)+'#'+anchor}>{guides[route].title}</a>
        </section>
      )}</article>
    </div>
  </main>;
}
