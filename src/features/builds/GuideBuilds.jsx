import React,{useState} from 'react';
import OfficerPair from '../../OfficerPair';
import {officers} from '../../officers';
import {tanks,tankGroups} from '../../tanks';
import {infantry,infantryGroups} from '../../infantry';
import {artillery,artilleryGroups} from '../../artillery';
import {aircraft,aircraftGroups,naval,navalGroups} from '../../airNaval';
import {pageUrl} from '../../siteRoutes';

export const directions=[
  ['tanks',tanks,tankGroups],['infantry',infantry,infantryGroups],
  ['artillery',artillery,artilleryGroups],['aircraft',aircraft,aircraftGroups],['naval',naval,navalGroups]
];

export default function GuideBuilds({lang,t,pairVariants}){
  const [opened,setOpened]=useState({});
  return <section id="guide-builds" className="guide-builds"><h2>{t.guideBuilds}</h2>
    {directions.map(([route,guide,groups])=>{
      const text=guide[lang];
      return <details key={route} onToggle={event=>{
        if(event.currentTarget.open&&!opened[route])setOpened(previous=>({...previous,[route]:true}));
      }}><summary>{text.title}</summary>
        {opened[route]&&groups.map((group,i)=><section key={group.id}><h3>{text.headings[i+1]}</h3>
          <div className="build-results">
          {group.pairs.map((pair,j)=>{
            const anchor='pair-'+group.id+'-'+pair.join('-');
            const link=<a href={pageUrl(lang,route)+'#'+anchor}>{t.original}</a>;
            return <div key={anchor}><OfficerPair extraVariants={pairVariants.get(group.id+':'+pair.join('+'))} pair={pair} officers={officers} lang={lang} groupId={group.id}
              label={group.badge?.[lang]||group.category?.toUpperCase()||text.garrison} reason={text.reasons[i][j]}/>{link}</div>;
          })}</div>
        </section>)}
      </details>;
    })}
  </section>;
}
