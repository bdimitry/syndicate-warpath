import React from 'react';
import OfficerPair from '../../OfficerPair';
import {officers} from '../../officers';
import {tanks,tankGroups} from '../../tanks';
import {infantry,infantryGroups} from '../../infantry';
import {artillery,artilleryGroups} from '../../artillery';
import {aircraft,aircraftGroups,naval,navalGroups} from '../../airNaval';
import {cardContext} from '../../officerCards';
import {copy} from './data';
import catalog from '../../../public/catalog/officers.json';

const sections=[[tanks,tankGroups],[infantry,infantryGroups],[artillery,artilleryGroups],[aircraft,aircraftGroups],[naval,navalGroups]];
const unitIds={light:['light-tank'],mbt:['main-battle-tank'],superheavy:['super-heavy-tank'],helicopter:['military-helicopter'],artillery:['howitzer','rocket-artillery'],howitzer:['howitzer'],rocket:['rocket-artillery'],antitank:['anti-tank-artillery'],fighter:['fighter-aircraft'],'bomber-liberty':['strategic-bomber'],'bomber-precision':['strategic-bomber'],armored:['armored-destroyer'],submarine:['submarine'],missile:['missile-destroyer'],carrier:['aircraft-carrier'],antiair:['anti-aircraft-destroyer'],antisub:['anti-submarine-frigate'],infantry:['infantry']};
const paid=new Set(catalog.filter(o=>o.specialBar).map(o=>o.id));
export function archivedCards(index,{unit,officer,tier,task,approved},lang){
  if(!index?.size||approved)return [];
  const cards=[];
  for(const [guide,groups] of sections)groups.forEach((group,i)=>{
    const {type,mode}=cardContext(group.id);
    const primary=mode==='garrison'?'garrison':mode==='b2b'?'siege':'field';
    if(unit&&!unitIds[type]?.includes(unit)||task&&task!==primary)return;
    group.pairs.forEach((pair,j)=>{
      if(officer&&!pair.includes(officer)||tier&&tier!==(pair.some(id=>paid.has(id))?'P2W':'F2P'))return;
      const anchor='pair-'+group.id+'-'+pair.join('-');
      const archived=[...(index.get(anchor)??[])].filter(id=>!id.startsWith('deleted:')&&!index.get(anchor).has('deleted:'+id));
      if(archived.length)cards.push(<OfficerPair key={anchor} archiveVariant={archived}
        lang={lang} groupId={group.id} pair={pair} officers={officers} label={copy[lang].official_outdated}
        reason={guide[lang].reasons[i][j]}/>);
    });
  });
  return cards;
}
