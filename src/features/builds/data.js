import {useEffect,useState} from 'react';
import {apiOrigin,publish} from '../../publication';
import {loadLocales} from '../../loadLocales';
import {adminId,authClient,configured,hasStoredSession} from '../admin/session';

export const copy=loadLocales(import.meta.glob('./locales/*.json',{eager:true,import:'default'}));
export function metadata(key,intro) {
  return Object.fromEntries(Object.entries(copy).map(([lang,t])=>[lang,{title:t[key],intro:t[intro]}]));
}
const cache=new Map();
// A stalled catalog read must not keep the shared promise pending forever.
// Preserve cancellation on page changes. Publication retries are handled separately.
function readSignal(signal) {
  if (!AbortSignal.timeout || (signal && !AbortSignal.any)) return signal;
  const timeout=AbortSignal.timeout(30000);
  return signal ? AbortSignal.any([signal,timeout]) : timeout;
}
async function resource(path) {
  if (!cache.has(path)) cache.set(path,fetch(import.meta.env.BASE_URL+'catalog/'+path+'.json',{signal:readSignal()}).then(r=>{
    if (!r.ok) throw Error(String(r.status));
    return r.json();
  }).catch(e=>{cache.delete(path);throw e;}));
  return cache.get(path);
}
export async function loadPairs(){
  const root=restRoot();
  if(!root)throw Error('REST');
  const pairs=new Map();
  const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  for(let offset=0;;offset+=200){
    const r=await fetch(root+'/skill_analogs?select=first_id,second_id&order=first_id,second_id&limit=200&offset='+offset,{headers:key?{apikey:key}:{},signal:readSignal()});
    if(!r.ok)throw Error(String(r.status));
    const rows=await r.json();
    for(const {first_id:a,second_id:b} of rows){
      for(const [from,to] of [[a,b],[b,a]]){
        if(!pairs.has(from))pairs.set(from,new Set());
        pairs.get(from).add(to);
      }
    }
    if(rows.length<200)break;
  }
  return pairs;
}

export async function loadSkillCatalog(lang){
  const [skills,descriptions,officers,names]=await Promise.all(['skills','skills/locales/'+lang,'officers','officers/locales/'+lang].map(resource));
  return {skillById:Object.fromEntries(skills.map(s=>[s.id,s])),descriptions,officers,names};
}
export function useCatalog(lang,revision=0) {
  const [state,set]=useState(null);
  useEffect(()=>{
    if (!lang) return;
    set(previous=>previous?.error ? null : previous);
    let active=true;
    Promise.all(['build-rules','officers','skills','officers/locales/'+lang,'skills/locales/'+lang].map(resource))
      .then(([rules,officers,skills,names,descriptions])=>{
        const owners=new Map();
        for (const officer of officers) {
          for (const slots of [officer.skills,officer.enhancedSkills].filter(Boolean))
            for(const id of Object.values(slots).flat()){
              if(!owners.has(id)) owners.set(id,new Set());
              owners.get(id).add(officer.category);
            }
        }
        const analogs=new Map();
        for(const [a,b] of rules.analogPairs){
          for(const [from,to] of [[a,b],[b,a]]){
            if(!analogs.has(from))analogs.set(from,new Set());
            analogs.get(from).add(to);
          }
        }
        const base={lang,rules,officers,skills,names,descriptions,owners,analogs,
          officerById:Object.fromEntries(officers.map(o=>[o.id,o])),skillById:Object.fromEntries(skills.map(s=>[s.id,s]))};
        if(active)set(base);
        const root=restRoot();
        if(!root){if(active)set({...base,analogStatus:'failed'});return;}
        loadPairs().then(pairs=>{if(active)set({...base,analogs:pairs,analogStatus:'ready'});}).catch(()=>{if(active)set({...base,analogStatus:'failed'});});
      }).catch(()=>{if(active)set({lang,error:true});});
    return ()=>{active=false;};
  },[lang,revision]);
  return state?.lang===lang?state:null;
}
export function useAdmin() {
  const [token,set]=useState(null);
  useEffect(()=>{
    if(!configured || !hasStoredSession())return;
    let active=true,sub;
    authClient().then(auth=>{
      if(active) sub=auth.onAuthStateChange((_,s)=>{
        set(adminId && s?.user.id===adminId?s.access_token:null);
      }).data.subscription;
    }).catch(()=>{});
    return ()=>{active=false;sub?.unsubscribe();};
  },[]);
  return token;
}
function local() {return ['localhost','127.0.0.1'].includes(location.hostname);}
export async function writeApi(path,method,body,token) {
  const endpoint=apiOrigin;
  if(!endpoint) throw Error('API');
  if(path==='/api/builds'&&method==='POST')return publish(body);
  const headers={'Content-Type':'application/json'};
  if(token)headers.Authorization='Bearer '+token;
  const response=await fetch(endpoint+path,{method,headers,keepalive:method==='POST',body:body==null?undefined:JSON.stringify(body)});
  const value=response.status===204?{}:await response.json();
  if(!response.ok && value.code!=='DUPLICATE_BUILD')throw Error(value.field || String(response.status));
  return value;
}
function restRoot(){
  const url=import.meta.env.VITE_SUPABASE_URL;
  return import.meta.env.VITE_PUBLIC_REST_URL || (url?url+'/rest/v1':local()?'http://127.0.0.1:4787':'');
}
export async function readArchivedVariants(signal){
  const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,index=new Map();
  const root=restRoot();
  if (!root) return index;
  for(let offset=0;;offset+=200){
    const url=root+'/archived_guide_variants?select=anchor,variant&order=anchor,variant&limit=200&offset='+offset;
    const r=await fetch(url,{headers:key?{apikey:key}:{},signal:readSignal(signal)});
    if(!r.ok)throw Error(String(r.status));
    const rows=await r.json();
    for(const {anchor,variant} of rows){
      if(!index.has(anchor))index.set(anchor,new Set());
      index.get(anchor).add(variant);
    }
    if(rows.length<200)return index;
  }
}
export async function readBuilds({id,recommended,sourceBuilds=false,signal}) {
  const root=restRoot(),key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if(!root)throw Error('REST');
  const endpoint=new URL(root+'/builds');
  endpoint.searchParams.set('select','id,data');
  if(id)endpoint.searchParams.set('id','eq.'+id);
  else if(sourceBuilds)endpoint.searchParams.set('data->>status','in.(official,official_outdated)');
  else endpoint.searchParams.set('data->>status',recommended?'in.(community_approved,official)':'in.(community,community_approved,official_outdated)');
  endpoint.searchParams.set('order','id');
  const rows=[];
  endpoint.searchParams.set('limit','200');
  for(;;) {
    const r=await fetch(endpoint,{headers:key?{apikey:key}:{},signal:readSignal(signal)});
    if(!r.ok)throw Error(String(r.status));
    const page=await r.json();rows.push(...page);
    if(page.length<200 || id) return rows;
    endpoint.searchParams.set('id','gt.'+page.at(-1).id);
  }
}
export const artilleryUnits=['howitzer','rocket-artillery'];
export function compatibleOfficer(o,unit){return o.category===unit.category && unit.specializations.includes(o.specialization);}
export function compatibleSkill(s,unit,catalog) {
  return s.additionalEligible && catalog.owners.get(s.id)?.has(unit.category) &&
    (!s.applicableUnits.length || [unit.clientLabel,...(unit.relatedClientLabels??[])].some(label=>s.applicableUnits.includes(label)));
}
export function plain(text='') {
  return text.replace(/<(?:wiki|style|color)(?:[|=][^>]*)?>|<\/(?:wiki|style|color)>/gi,'');
}
// A learned skill keeps one selection across the server's generation change.
export function skillGenerations(c,id) {
  for(const officer of c.officers){
    if(!officer.enhancedSkills)continue;
    for(const [slot,base] of Object.entries(officer.skills)){
      const enhanced=officer.enhancedSkills[slot];
      if(!enhanced||(!base.includes(id)&&!enhanced.includes(id)))continue;
      return [[1,base[0]],[officer.enhancedGeneration,enhanced[0]]];
    }
  }
  return [[null,id]];
}
export function skillText(c,id,level,lang) {
  return skillGenerations(c,id).map(([generation,key])=>{
    const text=description(c.skillById[key],c.descriptions[key],level,lang);
    return generation?copy[lang]['generation'+generation]+'\n'+text:text;
  }).join('\n');
}
export function description(s,loc,level,lang) {
  return plain(loc.description).replace(/\$\{(skill_(?:display|preview)_num_(\d+))\}/g,(_,key,n)=>{
    const series=s.levelValues[key];
    if(!series)return s.constants[Number(n)-1];
    const formatter=new Intl.NumberFormat(lang,{style:series.unit==='fraction'?'percent':'decimal',maximumFractionDigits:3});
    return formatter.format(series.values[level-1]??series.values[0]);
  });
}
