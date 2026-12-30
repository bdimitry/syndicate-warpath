import {directions} from '../src/features/builds/GuideBuilds.jsx';
import {unitIds} from '../src/features/builds/guideUnits';
import {guideVariants} from '../src/OfficerPair.jsx';
import {cardContext} from '../src/officerCards';
import {workbookGear} from '../src/workbookGear';
import {officers} from '../src/officers';
import {buildings} from '../src/BuildingCalculator.jsx';
import {buildingName} from '../src/buildingNames';
import {levels} from '../src/features/vip/LevelTable.jsx';
import offers from '../src/features/vip/offers.json';
import {practicalBank,topics} from '../src/features/quiz/practice';
import {terms,definition,termName,damageQuestion} from '../src/features/damage/data';
import {researchScreenshots,researchVisuals} from '../src/researchScreenshots';
import {unitScreenshots,unitScreenshotCopy} from '../src/unitScreenshots';
import {partScreenshots,screenshotCopy} from '../src/partScreenshots';
import {rewindScreenshots,missionRewind} from '../src/missionRewind';
import {eventSources} from '../src/events';
import {partSources} from '../src/parts';
import names from '../src/officialLoadoutNames.json';
import {skillIcons} from '../src/skillIcons';
import {loadoutName} from '../src/loadoutNames';
import {description} from '../src/features/builds/data';

export function skillLevels(skill,labels,lang) {
  return Array.from({length:5},(_,i)=>description(skill,labels,i+1,lang));
}

function variant({id,option},pair,lang,catalog) {
  const assigned=!!option&&option.rolesAssigned!==false;
  const members=pair.map((officer,i)=>{
    const row=option?.officers[i];
    const skills=(row?.skills??[]).map(({name,workbookIcon})=>{
      const key=names[name]?.key?.match(/^OfficerSkillDesc#skill_name#(\d+)$/)?.[1];
      const icon=skillIcons[name];
      const file=workbookIcon??icon?.file;
      const atlas={gameLand2:'skills/game-land2-atlas.png',normal:'references/normal-reference.jpg',superheavy:'references/superheavy-reference.jpg'};
      return {id:catalog.skills.has(key)?key:null,name:loadoutName(name,lang),
        ...(file?{art:'skills/'+file}:icon?.atlas?{art:atlas[icon.atlas],crop:{x:icon.x,y:icon.y,width:icon.size,height:icon.size}}:{})};
    });
    const gear=row?.gear?.name;
    return {officer,role:assigned?(i?'adjutant':'commander'):null,skills,
      noSkillsToTrain:row?.noSkillsToTrain??false,
      item:gear?{id:catalog.items.get(gear)??null,name:loadoutName(gear,lang)}:null};
  });
  return {id,members,note:option?.copy?.[lang]??null,rolesAssigned:assigned};
}

export function datasets(lang,copy,url,catalog) {
  const why=copy('rationale');
  const link=(page,fragment='')=>url(lang+'/'+page+'/'+fragment);
  const shots=(page,rows,labels)=>Object.entries(rows).map(([id,shot])=>({
    id,...shot,imageUrl:url('guides/'+page+'/'+shot.file),labels:labels(id,shot)
  }));
  const pairs=directions.flatMap(([page,guide,groups])=>groups.flatMap((group,i)=>
    group.pairs.map((pair,j)=>{
      const anchor='pair-'+group.id+'-'+pair.join('-'),key=group.id+':'+pair.join('+');
      const context=cardContext(group.id);
      return {anchor,group:group.id,heading:guide[lang].headings[i+1],pair,
        names:pair.map(id=>officers[id][lang]),units:unitIds[context.type],mode:context.mode??null,
        category:group.category??null,why:guide[lang].reasons[i][j],sourceUrl:link(page,'#'+anchor),
        variants:guideVariants(key).map(v=>variant(v,pair,lang,catalog)),gear:workbookGear[key]??null};
    })));
  const quiz=[...topics.flatMap(topic=>practicalBank(topic,lang)),...terms.map((_,i)=>damageQuestion(lang,i))]
    .map(({question:q,options})=>({
      ...q,topic:q.topic??'synapse',explanation:q.explanation(lang),
      imageUrl:q.image?url(q.image):q.file?url('guides/'+q.topic+'/'+q.file):null,
      options:options.map(o=>({id:o.id,text:o.explanation(lang)}))
    }));
  const research=copy('research'),parts=copy('parts'),events=copy('events'),vip=copy('vip');
  const explained=(rows,reasons,fragment)=>rows.map((row,i)=>({row,why:reasons[i],sourceUrl:link('events',fragment)}));
  return {
    pairs,quiz,
    buildings:buildings.map(b=>({...b,label:buildingName(b,lang)})),
    construction:{...copy('construction'),economy:copy('construction-economy'),
      resources:copy('building-calculator')[13].split('|'),calculatorUrl:link('construction','#construction-calculator')},
    vip:{copy:vip,levels,offers:offers.map(o=>{
      const [name,why]=vip.purchases[o.id-1];
      return {...o,name,why,priority:vip.priority[o.advice],imageUrl:url('vip-shop/'+o.icon+'.png')};
    })},
    research:{...research,stages:research.stages.map((stage,i)=>({...stage,why:why.research[i],
      sourceUrl:link('research','#research-'+i),
      tracks:stage.tracks?.map(([title,text],j)=>({title,text,why:why.researchTracks[j]}))??[]})),
      screenshots:shots('research',researchScreenshots,id=>researchVisuals[lang][id])},
    units:{...copy('units'),why:why.units,screenshots:shots('units',unitScreenshots,id=>unitScreenshotCopy(lang,id))},
    parts:{...parts,sources:partSources,sections:parts.sections.map(s=>({...s,why:why.parts[s.id],
      sourceUrl:link('parts','#parts-'+s.id)})),
      screenshots:shots('parts',partScreenshots,(_,s)=>screenshotCopy[lang].items[s.id])},
    events:{...events,links:eventSources,whyBySection:why.events,days:explained(events.days,why.events.days,'#event-0'),
      steps:explained(events.steps,why.events.steps,'#event-1'),rewind:missionRewind[lang],
      screenshots:shots('events',rewindScreenshots,i=>missionRewind[lang].steps[i])},
    combat:copy('combat'),
    damage:{...copy('damage'),terms:terms.map((term,i)=>({term,name:termName(lang,i),definition:definition(lang,i)}))}
  };
}
