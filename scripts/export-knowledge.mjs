import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {localeCodes,direction} from '../src/languages.js';
import {siteUrl} from '../site.config.js';
import {extensions} from './zoya-export.mjs';
const zoya=extensions();

const root='dist/knowledge/v1/';
const url=path=>new URL(path,siteUrl).href;
const hash=text=>createHash('sha256').update(text).digest('hex');
const read=async path=>JSON.parse(await readFile(path+'.json','utf8'));
const catalog=async name=>read('public/catalog/'+name);
const pages={buildings:'construction',skills:'officers',rules:'builder',pairs:'recommendations'};
const languages={};
const vite=await createServer({base:siteUrl.pathname,server:{middlewareMode:true,ws:false,watch:null},appType:'custom'});
try {
  const {datasets,skillLevels}=await vite.ssrLoadModule('/scripts/knowledge-data.js');
  const rules=await catalog('build-rules');
  const lookup={skills:new Set((await catalog('skills')).map(s=>s.id)),
    items:new Map(Object.entries(rules.items).map(([key,item])=>[item.name,key]))};
  for(const lang of localeCodes) {
    const files={},copy={};
    await mkdir(root+lang,{recursive:true});
    for(const section of ['builds','construction','construction-economy','building-calculator','units','parts',
      'events','research','combat','damage','rationale','vip']) {
      copy[section]=await read('src/features/'+section+'/locales/'+lang);
    }
    const data=datasets(lang,k=>copy[k],url,lookup);
    for(const name of ['officers','skills']) {
      const labels=await catalog(name+'/locales/'+lang);
      data[name]=(await catalog(name)).map(row=>({...row,labels:labels[row.id],
        ...(name==='skills'?{descriptions:skillLevels(row,labels[row.id],lang)}:{}),
        imageUrl:row.portrait||row.icon?url(row.portrait||row.icon):null}));
    }
    data.rules={...rules,labels:{units:copy.builds.units,tasks:Object.fromEntries(rules.tasks.map(k=>[k,copy.builds[k]]))}};
    await zoya.locale(lang,data,copy);
    for(const [name,records] of Object.entries(data)) {
      const path=lang+'/'+name+'.json';
      const text=JSON.stringify({schemaVersion:1,lang,name,sourceUrl:url(lang+'/'+(pages[name]??name)+'/'),records},
        (key,value)=>{
          if(typeof value==='function')throw Error('Unresolved function '+key);
          return value;
        });
      await writeFile(root+path,text);
      files[name]={path,sha256:hash(text),bytes:Buffer.byteLength(text),...(Array.isArray(records)?{count:records.length}:{})};
    }
    languages[lang]={direction:direction(lang),files};
  }
  const api=process.env.VITE_API_URL?new URL(process.env.VITE_API_URL):null;
  if(api&&(api.username||api.password||api.search||api.hash))throw Error('Expected public API base URL');
  const snapshotUrl=api?.protocol==='https:'?api.href.replace(/\/$/,'')+'/api/v1/knowledge':null;
  const manifest={schemaVersion:1,siteUrl:siteUrl.href,snapshotUrl,languages,extensions:await zoya.finish()};
  await writeFile(root+'manifest.json',JSON.stringify({...manifest,revision:hash(JSON.stringify(manifest))},null,2));
  console.log('Knowledge v1:',Object.keys(languages).join(', '));
} finally {await vite.close();}
