import {loadLocales} from '../../loadLocales';
import {construction} from '../../construction';
import {constructionEconomy} from '../../constructionEconomy';
import costs from '../../buildingCosts.json';
import {buildingName} from '../../buildingNames';
import {research} from '../../research';
import {researchScreenshots,researchVisuals} from '../../researchScreenshots';
import {units} from '../../units';
import {unitScreenshots,unitScreenshotCopy} from '../../unitScreenshots';
import {parts} from '../../parts';
import {partScreenshots,screenshotCopy} from '../../partScreenshots';
import {events} from '../../events';
import {rewindScreenshots,missionRewind} from '../../missionRewind';
import {combat} from '../../combat';
import {rationale} from '../../rationale';
import {loadoutName} from '../../loadoutNames';
import {officers} from '../../officers';
import {tanks,tankGroups} from '../../tanks';
import {infantry,infantryGroups} from '../../infantry';
import {artillery,artilleryGroups} from '../../artillery';
import {aircraft,aircraftGroups,naval,navalGroups} from '../../airNaval';
import records from '../../../public/catalog/officers.json';
import rules from '../../../public/catalog/build-rules.json';

export const practiceCopy=loadLocales(import.meta.glob('./practice-locales/*.json',{eager:true,import:'default'}));
const buildCopy=loadLocales(import.meta.glob('../builds/locales/*.json',{eager:true,import:'default'}));
const calculator=loadLocales(import.meta.glob('../building-calculator/locales/*.json',{eager:true,import:'default'}));
export const topics=['construction','units','research','parts','events','combat','officers','builds'];
export function topicTitle(topic,lang){
  if(topic==='officers'||topic==='builds')return buildCopy[lang][topic==='officers'?'catalog':'builds'];
  return {construction,units,research,parts,events,combat}[topic][lang].title;
}
function screenshots(add,topic,shots,points,t){
  const all=shots.flatMap((shot,i)=>points(i,shot));
  shots.forEach((shot,i)=>points(i,shot).forEach((answer,j)=>{
    add(t.marker,answer,all,answer,{file:shot.file,mark:shot.marks[j],topic});
  }));
}
function constructionBank({lang,t,add,num}){
  const c=construction[lang],e=constructionEconomy[lang];
  const rows=[...c.stages,...e.freeze,...e.speed];
  for(const r of rows)add(t.act+' '+r.title,r.text,rows.map(x=>x.text),r.why);
  for(const r of [...e.freeze,...e.speed])add(e.exceptionLabel+' · '+r.title,r.exception,[...e.freeze,...e.speed].map(x=>x.exception),r.why);
  for(const r of c.stages)add(t.check+' '+r.title,r.check,c.stages.map(x=>x.check),r.why);
  const resources=calculator[lang][13].split('|');
  for(let i=0;i<18;i++){
    const building=costs[(i*3)%costs.length],level=2+i%Math.min(10,building.max-1),resource=i%3;
    const need=building.levels[level][resource],stock=Math.floor(need/3);
    const name=buildingName(building,lang)+' · '+(level-1)+' → '+level+' · '+resources[resource];
    if(i%2)add(t.missing+' '+name+' · '+need+' · '+t.stock+' '+stock,String(need-stock),num(need-stock),need+' − '+stock+' = '+(need-stock));
    else {
      const prev=building.levels[level-1][resource];
      add(t.total+' '+buildingName(building,lang)+' · '+(level-2)+' → '+level+' · '+resources[resource]+' ('+prev+' + '+need+')',String(need+prev),num(need+prev),prev+' + '+need+' = '+(need+prev));
    }
  }
}
function unitBank({lang,t,add,num}){
  const u=units[lang],r=rationale[lang].units,tiers=['5.0','5.1','6.0','6.1','7.0','7.1','7.2'];
  tiers.forEach((tier,i)=>{
    add(t.readTier+' '+u.stars[i],tier,tiers,u.definition);
    add(t.seeTier+' '+tier,u.stars[i],u.stars,u.definition);
  });
  const shots=Object.entries(unitScreenshots).map(([id,shot])=>({...shot,id}));
  screenshots(add,'units',shots,(_,s)=>unitScreenshotCopy(lang,s.id).points,t);
  const scenarios=[...u.rules,...u.coupons],why=[...r.rules,...r.coupons];
  scenarios.forEach(([label,action],i)=>{
    add(t.act+' '+label,action,scenarios.map(x=>x[1]),why[i]);
    add(t.why+' '+action,why[i],why,why[i]);
  });
  for(const copies of [4,8])add(t.assembly+' · '+copies,String(Math.floor(copies/3)),num(Math.floor(copies/3)),u.example);
  for(const spent of [38,76])add(t.coupons+' · '+spent+'/100',String(100-spent),num(100-spent),u.coupons[2][1]);
}
function researchBank({lang,t,add}){
  const stages=research[lang].stages,names=stages.map(s=>s.title),why=rationale[lang].research;
  stages.forEach((s,i)=>{
    add(t.stage+' '+s.gate,s.title,names,s.text);
    add(t.check+' '+s.title,s.gate,stages.map(s=>s.gate),s.text);
    add(t.why+' '+s.title,why[i],why,s.text);
    if(i<4)add(t.next+' '+s.title,names[i+1],names,stages[i+1].text);
    if(i>0)add(t.before+' '+s.title,names[i-1],names,stages[i-1].gate);
  });
  const tracks=stages[0].tracks;
  tracks.forEach(([name,action],i)=>{
    add(t.track+' '+action,name,tracks.map(x=>x[0]),rationale[lang].researchTracks[i]);
    add(t.act+' '+name,action,tracks.map(x=>x[1]),rationale[lang].researchTracks[i]);
  });
  const shots=Object.entries(researchScreenshots).map(([id,s])=>({...s,id}));
  screenshots(add,'research',shots,(_,s)=>researchVisuals[lang][s.id].slice(2),t);
  for(const [a,b] of [[0,2],[1,3],[2,4],[0,4]])add(t.earlier+' '+names[b]+' / '+names[a],names[a],[names[b]],stages[a].gate);
}
function partsBank({lang,t,add}){
  const sections=parts[lang].sections;
  screenshots(add,'parts',partScreenshots,(_,s)=>screenshotCopy[lang].items[s.id].points,t);
  for(const s of sections.filter(s=>s.rows)){
    for(const [name,action] of s.rows)add(t.choose+' '+name,action,s.rows.map(x=>x[1]),rationale[lang].parts[s.id]);
  }
  const steps=sections.find(s=>s.id==='blueprints').bullets;
  add(t.next+' '+steps[0],steps[1],steps,steps.slice(0,2).join(' '));
}
function eventBank({lang,t,add,num}){
  const e=events[lang],r=rationale[lang].events;
  for(const [i,[day,action,stage]] of e.days.entries()){
    add(t.act+' '+day,action,e.days.map(x=>x[1]),r.days[i]);
    add(t.day+' '+action,day,e.days.map(x=>x[0]),r.days[i]);
    add(t.condition+' '+day,stage,e.days.map(x=>x[2]),r.days[i]);
  }
  screenshots(add,'events',rewindScreenshots,i=>missionRewind[lang].steps[i].slice(2),t);
  e.steps.forEach(([name,action],i)=>add(t.act+' '+name,action,e.steps.map(x=>x[1]),r.steps[i]));
  for(const [target,points] of [[10000,7600],[600000,119000],[10000,8400],[20000,14500],[30000,18400],[100000,72500]]){
    add(t.missing+' '+points+' / '+target,String(target-points),num(target-points),target+' − '+points+' = '+(target-points));
  }
}
function combatBank({lang,t,add,num}){
  const sections=combat[lang].sections;
  for(const [title,text,why,check] of sections){
    add(t.check+' '+title,check,sections.map(s=>s[3]),why);
    add(t.why+' '+text[0],why,sections.map(s=>s[2]),check);
    add(t.act+' '+title,text[0],sections.map(s=>s[1][0]),why);
  }
  t.combatCases.forEach((situation,i)=>{
    const section=sections[Math.floor(i/3)],column=[1,3,2][i%3];
    const answerFor=s=>column===1?s[1][0]:s[column];
    add(situation+' '+[t.act,t.check,t.why][i%3],answerFor(section),sections.map(answerFor),section[3]);
  });
  for(let i=0;i<4;i++){
    const kind=i%4,start=kind===2?870+i*19:3+i*2,delta=kind===2?44+i:2+i%11,end=kind===2?start-delta:start+delta;
    const answer=end-start,label=[t.first,t.interval,t.reserve,t.withdraw][kind];
    add(label+' · '+start+' → '+end,String(answer),num(answer),end+' − '+start+' = '+answer+'. '+sections[[0,2,4,1][kind]][3]);
  }
}
const available=records.filter(o=>officers[o.id]);
function officerBank({lang,t,add}){
  const b=buildCopy[lang],names=available.map(o=>officers[o.id][lang]);
  const units=Object.entries(rules.units);
  for(let i=0;i<20;i++){
    const o=available[Math.floor(i*available.length/20)],name=officers[o.id][lang];
    if(i%2===0)add(t.portrait,name,names,name+' · '+b[o.category],{image:o.portrait});
    else {
      const compatible=units.filter(([,unit])=>unit.category===o.category&&unit.specializations.includes(o.specialization));
      const eligibleIds=new Set(compatible.map(([id])=>id));
      const selected=compatible[i%compatible.length][0],label=b.units[selected];
      add(name+' · '+b.unit+'?',label,units.filter(([id])=>!eligibleIds.has(id)).map(([id])=>b.units[id]),name+' · '+b[o.category]+' · '+label,{image:o.portrait});
    }
    const [id,unit]=units[i%units.length];
    const fits=o=>o.category===unit.category&&unit.specializations.includes(o.specialization);
    const eligible=available.filter(fits),pick=eligible[i%eligible.length];
    add(t.compatible+' '+b.units[id],officers[pick.id][lang],available.filter(o=>!fits(o)).map(o=>officers[o.id][lang]),b.units[id]+' · '+officers[pick.id][lang]);
  }
}
function buildsBank({lang,t,add}){
  const sources=[[tanks,tankGroups],[infantry,infantryGroups],[artillery,artilleryGroups],[aircraft,aircraftGroups],[naval,navalGroups]];
  for(const [copy,groups] of sources){
    const guide=copy[lang],names=Object.values(officers).map(o=>o[lang]);
    for(let i=0;i<4;i++){
      const g=i%groups.length,group=groups[g],p=Math.floor(i/groups.length)%group.pairs.length;
      const pair=group.pairs[p],role=i%2,other=1-role;
      const excluded=new Set(group.pairs.filter(v=>v[other]===pair[other]).map(v=>officers[v[role]][lang]));
      const context=[guide.title,guide.headings[g+1],officers[pair[other]][lang]].join(' · ');
      add((role?t.deputy:t.commander)+' '+context,officers[pair[role]][lang],names.filter(n=>!excluded.has(n)&&n!==officers[pair[other]][lang]),guide.reasons[g][p]);
    }
  }
  const b=buildCopy[lang],items=Object.values(rules.items);
  Object.entries(rules.units).slice(0,12).forEach(([id,unit],i)=>{
    const gear=items.filter(g=>g.category===unit.category);
    const selected=gear[i%gear.length],other=gear[(i+1)%gear.length];
    const name=g=>loadoutName(g.name,lang);
    const prompt=b.units[id]+' · '+b.commander+' — '+name(selected)+'. '+b.adjutant+' · '+b.item+'?';
    add(prompt,name(other),[name(selected),...items.filter(g=>g.category!==unit.category).map(name)],b[unit.category]+' · '+name(selected)+' / '+name(other));
  });
  const named=o=>officers[o.id][lang];
  for(let i=0;i<8;i++){
    const first=available[i],same=available.filter(o=>o.category===first.category&&o.id!==first.id&&o.specialBar===Boolean(i%2));
    const second=same[i%same.length],tier=first.specialBar||second.specialBar?'P2W':'F2P';
    add(b.tier+'? '+named(first)+' + '+named(second),tier,['P2W','F2P'],named(first)+' ('+(first.specialBar?'P2W':'F2P')+') · '+named(second)+' ('+(second.specialBar?'P2W':'F2P')+')');
  }
}

export function practicalBank(topic,lang){
  const rows=[],t=practiceCopy[lang];
  function add(prompt,answer,others,reason,media={}){
    const id=topic+'/'+rows.length;
    const wrong=[...new Set(others)].filter(x=>x!==answer);
    const alternatives=Array.from({length:Math.min(3,wrong.length)},(_,i)=>wrong[(rows.length+i)%wrong.length]);
    const options=[answer,...alternatives].map((label,i)=>({id:i?id+'-'+i:id,explanation:()=>label}));
    rows.push({question:{id,topic,prompt,...media,explanation:()=>answer+(reason&&answer!==reason?' — '+reason:'')},options});
  }
  const num=n=>[n+1,n-1,n+Math.max(3,Math.round(Math.abs(n)/2))].map(String);
  const generate={construction:constructionBank,units:unitBank,research:researchBank,parts:partsBank,events:eventBank,combat:combatBank,officers:officerBank,builds:buildsBank}[topic];
  generate({lang,t,add,num});
  return rows;
}
