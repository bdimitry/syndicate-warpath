import React from 'react';
import OfficerPair from '../../OfficerPair';
import {officers} from '../../officers';
import {tanks,tankGroups} from '../../tanks';
import {infantry,infantryGroups} from '../../infantry';
import {artillery,artilleryGroups} from '../../artillery';
import {aircraft,aircraftGroups,naval,navalGroups} from '../../airNaval';
import {pageUrl} from '../../siteRoutes';

const directions=[
  ['tanks',tanks,tankGroups],['infantry',infantry,infantryGroups],
  ['artillery',artillery,artilleryGroups],['aircraft',aircraft,aircraftGroups],['naval',naval,navalGroups]
];
const awaitingAuthor='pair-artillery-b2b-f2p-futurus-venturer-eye-of-providence';

export default function GuideBuilds({lang,t}){
  return <section id="guide-builds" className="guide-builds"><h2>{t.guideBuilds}</h2>
    {directions.map(([route,guide,groups])=>{
      const text=guide[lang];
      return <details key={route}><summary>{text.title}</summary>
        {groups.map((group,i)=><section key={group.id}><h3>{text.headings[i+1]}</h3>
          {group.pairs.map((pair,j)=>{
            const anchor='pair-'+group.id+'-'+pair.join('-');
            const link=<a href={pageUrl(lang,route)+'#'+anchor}>{t.original}</a>;
            if(anchor===awaitingAuthor)return <p key={anchor}>{pair.map(id=>officers[id][lang]??officers[id].en).join(' + ')} · {link}</p>;
            return <div key={anchor}><OfficerPair pair={pair} officers={officers} lang={lang} groupId={group.id}
              label={group.badge?.[lang]||group.category?.toUpperCase()||text.garrison} reason={text.reasons[i][j]}/>{link}</div>;
          })}
        </section>)}
      </details>;
    })}
  </section>;
}
