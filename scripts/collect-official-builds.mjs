import fs from 'node:fs/promises';
import {createServer} from 'vite';

const json=async path=>JSON.parse(await fs.readFile(path,'utf8'));
const rules=await json('public/catalog/build-rules.json');
const skills=new Map((await json('public/catalog/skills.json')).map(s=>[s.id,s]));
const names=await json('src/officialLoadoutNames.json');
const officers=new Map((await json('public/catalog/officers.json')).map(o=>[o.id,o]));
const published=new Map(),pending=[];
const types={light:'light-tank',mbt:'main-battle-tank',superheavy:'super-heavy-tank',helicopter:'military-helicopter',antitank:'anti-tank-artillery',infantry:'infantry'};
const routes={light:'tanks',mbt:'tanks',superheavy:'tanks',helicopter:'tanks',antitank:'artillery',artillery:'artillery',infantry:'infantry'};
const vite=await createServer({server:{middlewareMode:true,ws:false},appType:'custom'});
try{
  const {referenceLoadouts,cardContext}=await vite.ssrLoadModule('/src/officerCards.js');
  const {workbookLoadouts}=await vite.ssrLoadModule('/src/workbookLoadouts.js');
  const {renderPage}=await vite.ssrLoadModule('/src/prerender.jsx');
  const anchors=new Set();
  for(const route of ['tanks','infantry','artillery','aircraft','naval']){
    const html=renderPage('ru',route).body;
    for(const match of html.matchAll(/id="(pair-[^"]+)"/g))anchors.add(route+'#'+match[1]);
  }
  for(const [key,source] of Object.entries(referenceLoadouts)){
    const [group,pair]=key.split(':'),ids=pair.split('+'),{type,mode}=cardContext(group);
    const sourcePage=routes[type]+'#pair-'+group+'-'+ids.join('-');
    const tasks=mode==='garrison'?['garrison']:mode==='b2b'?['siege']:mode==='field'||type==='light'?['field']:[];
    const units=type==='artillery'?['howitzer','rocket-artillery']:[types[type]];
    for(const unit of units){
      const fail=reason=>pending.push({key,unit,reason});
      if(!anchors.has(sourcePage)){fail('source_card_not_on_page');continue;}
      if(!tasks.length){fail('primary_task_unconfirmed');continue;}
      const roles=source.officers.map((r,i)=>({officer:ids[i],item:Object.keys(rules.items).find(k=>rules.items[k].name===r.gear?.name),
        skills:r.skills.map(s=>names[s.name]?.key?.split('#').at(-1))}));
      const [commander,adjutant]=roles;
      const donor=officers.get(adjutant.officer);
      const donated=[donor?.skills,donor?.enhancedSkills].some(slots=>slots&&Object.values(slots).flat().some(id=>commander.skills.includes(id)));
      const counts=[2,donated?0:2];
      if(roles.some((r,i)=>r.skills.length!==counts[i]||!r.item)){
        fail(source.officers.some(o=>o.noSkillsToTrain)?'keep_in_guide_pending_author':'slots_incomplete');continue;
      }
      if(roles.some(r=>!rules.units[unit].specializations.includes(officers.get(r.officer)?.specialization))){fail('incompatible_officer');continue;}
      if(roles.some(r=>r.skills.some(id=>!skills.get(id)?.additionalEligible))){fail('skill_unconfirmed');continue;}
      const allSkills=roles.flatMap(r=>r.skills);
      if(new Set(allSkills).size!==counts[0]+counts[1]||roles.some((r,i)=>new Set(r.skills.map(id=>skills.get(id).additionalGroup)).size!==counts[i])
        ||adjutant.skills.some(id=>skills.get(id).additionalGroup==='action')
        ||allSkills.some(id=>{const labels=skills.get(id).applicableUnits;return labels.length&&!labels.includes(rules.units[unit].clientLabel);})){
        fail('composition_conflicts_with_catalog');continue;
      }
      const signature=JSON.stringify([unit,...roles.map(r=>[r.officer,r.item,[...r.skills].sort()])]);
      const existing=published.get(signature);
      if(existing){
        if(existing.build.tasks.primary!==tasks[0]&&!existing.build.tasks.additional.includes(tasks[0]))existing.build.tasks.additional.push(tasks[0]);
        existing.sources.push(sourcePage);continue;
      }
      const nickname=source.source==='vanya-gefesto'?'Ваня Гефесто':'SyndiCate';
      published.set(signature,{sources:[sourcePage],build:{unit,commander,adjutant,nickname,tasks:{primary:tasks[0],additional:[]}}});
    }
  }
  const seeded=new Set([...published.values()].flatMap(v=>v.sources));
  const audit={sourceCards:anchors.size,linkedCards:seeded.size,workbookVariants:Object.values(workbookLoadouts).reduce((n,v)=>n+v.length,0),
    pending,remainingSourceCards:[...anchors].filter(a=>!seeded.has(a)).sort()};
  await fs.writeFile('backend/src/main/resources/db/recommendations.json',JSON.stringify([...published.values()],null,2)+'\n');
  await fs.writeFile('research/officer-captures/recommendation-migration.json',JSON.stringify(audit,null,2)+'\n');
  console.log({official:published.size,sourceCards:audit.sourceCards,linked:audit.linkedCards,pending:pending.length});
}finally{await vite.close();}
