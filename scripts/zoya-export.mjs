import {readFile, writeFile, mkdir, readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {stageHoursUtc, unitArt, unitPath, officerRoutes} from '../src/zoyaSources.js';
import {unitIds} from '../src/features/builds/guideUnits.js';
import {gearIcons} from '../src/gearIcons.js';
import {siteUrl} from '../site.config.js';

const digest = b => createHash('sha256').update(b).digest('hex');
const root = 'dist/knowledge/v1/';
const absolute = path => new URL(path,siteUrl).href;
const mime = {png:'image/png',jpeg:'image/jpeg',webp:'image/webp'};
const stars = Array.from({length:9},(_,i)=>(7+Math.floor(i/3))+'.'+i%3);
async function publish(path,name,lang,records){
  const bytes=Buffer.from(JSON.stringify({schemaVersion:1,name,lang,records}));
  if(bytes.length>8000000)throw Error('Oversized extension '+path);
  await writeFile(root+path,bytes);
  return {schemaVersion:1,path,bytes:bytes.length,sha256:digest(bytes)};
}

export function extensions(){
  const sources=new Map(), bindings=new Map(), botContent={}, schedule={};
  function register(path){
    if(!path||path.includes('..')||!/^[-a-zA-Z0-9_./ ]+\.(png|jpe?g|webp)$/i.test(path))throw Error('Unexpected media path '+path);
    const assetId='img-'+digest(path).slice(0,24);
    sources.set(assetId,path);
    return assetId;
  }
  function bind(entityType,entityId,role,assetIds,extra={}){
    const key=JSON.stringify([entityType,String(entityId),role]);
    const entry={entityType,entityId:String(entityId),role,assetIds,...extra};
    if(bindings.has(key)&&JSON.stringify(bindings.get(key))!==JSON.stringify(entry))throw Error('Conflicting image '+key);
    bindings.set(key,entry);
    return assetIds;
  }
  async function locale(lang,d,copy){
    const link=page=>absolute(lang+'/'+page+'/');
    const labels=d.rules.labels.units;
    const art=type=>unitArt(type).map(k=>register(unitPath(k)));
    const groups=Object.entries(unitIds).map(([id,units])=>({id,units,
      assetIds:bind('unitGroup',id,'illustration',art(id))}));
    const units=Object.entries(d.rules.units).map(([id,rule])=>({
      id,label:labels[id],category:rule.category,clientLabel:rule.clientLabel,
      assetIds:bind('unit',id,'illustration',[...new Set(groups.filter(g=>g.units.includes(id)&&g.id!=='artillery').flatMap(g=>g.assetIds))])
    }));
    for(const [id,item] of Object.entries(d.rules.items)){
      const icon=gearIcons[item.name];
      const path=item.category==='ground'?icon&&'guides/officers/gear/'+(icon.file||'game-gear-atlas.png'):
        'guides/officers/gear/workbook/'+id+'.png';
      bind('item',id,'gear',path?[register(path)]:[],icon?.atlas?{crop:{x:icon.x,y:icon.y,width:icon.size,height:icon.size}}:{});
    }
    for(const [type,rows,role] of [['officer',d.officers,'portrait'],['skill',d.skills,'icon'],['vip',d.vip.offers,'product'],['quiz',d.quiz,'question'],
      ...['events','research','units','parts'].map(k=>[k,d[k].screenshots,'screenshot'])]){
      for(const row of rows){
        const path=row.imageUrl&&decodeURI(row.imageUrl.slice(siteUrl.href.length));
        if(type==='quiz')row.mediaId=row.id.replaceAll('/',':');
        bind(type,row.mediaId??row.id,role,path?[register(path)]:[]);
      }
    }
    for(const [route,key] of officerRoutes)bind('page',route,'cover',art(key));
    for(const pair of d.pairs)for(const variant of pair.variants)for(const member of variant.members){
      for(const [position,skill] of member.skills.entries()){
        if(!skill.art)continue;
        const id='skill-'+digest(JSON.stringify([pair.anchor,variant.id,member.officer,position]));
        bind('variantSkill',id,'icon',[register('guides/officers/'+skill.art)],skill.crop?{crop:skill.crop}:{});
        skill.artRef=id;
        delete skill.art;
        delete skill.crop;
      }
    }
    for(const name of (await readdir('dist')).sort()){
      if(/\.(png|jpg|webp)$/.test(name)&&name!=='zoya-avatar.jpg')bind('site',name,'branding',[register(name)]);
    }
    for(const [folder,type,role] of [['guides/officers/gear/workbook','workbook','gear'],['officers','officer','guidePortrait'],['catalog/portraits','officer','fullPortrait']]){
      for(const name of (await readdir('dist/'+folder)).sort()){
        if(name.endsWith('.png'))bind(type,name.slice(0,-4),role,[register(folder+'/'+name)]);
      }
    }
    bind('page','officers','skillReference',[register('guides/officers/references/skill-reference.jpg')]);
    const title=async page=>{
      const html=await readFile('dist/'+lang+'/'+page+'/index.html','utf8');
      return html.match(/<title>([^<]+)<\/title>/)?.[1]?.split(' | ')[0]||page;
    };
    const menu=await Promise.all(['officers','recommendations','units','research','parts','events','construction','combat','damage','vip','quiz'].map(async id=>({
      id,kind:'page',title:copy[id]?.title||await title(id),sourceUrl:link(id),published:true
    })));
    const archive=['combat','artillery','officers','tanks','artillery','infantry'].map((page,i)=>({
      id:String(i+1).padStart(2,'0'),published:false,sourceUrl:link(page)
    }));
    const events=d.events;
    schedule[lang]=await publish(lang+'/schedule.json','schedule',lang,{timezone:'UTC',stageHoursUtc,
      validFrom:null,validUntil:null,exceptions:[],days:events.days,steps:events.steps,sourceUrl:link('events')});
    botContent[lang]=await publish(lang+'/bot-content.json','botContent',lang,{menu,archive,units,groups,
      avatar:bind('bot','zoya','avatar',[register('zoya-avatar.jpg')]),
      factions:['liberty','vanguard','martyrs'],stars,maxUnitsPerBranch:12,styles:['field','base','garrison','turtle_land','turtle_water'],
      limits:{vip:[1,25],stars:[1,20],starStep:0.1},
      rating:{minLettersOrDigits:8,intervalSeconds:30,dailyLimit:100,timezone:'UTC'},
      aliases:{'мб':'main-battle-tank','мбшка':'main-battle-tank','обт':'main-battle-tank','b2b':'siege','флак':'anti-tank-artillery'},
      tiers:['F2P','P2W'],
      calculations:[{id:'dpm.v1',inputs:['damage','reloadSeconds'],unit:'damage/min',rounding:'none',
        formula:'damage / reloadSeconds * 60',constraints:{damageMin:0,reloadSecondsExclusiveMin:0,finite:true},sourceUrl:link('damage')},
        {id:'building.v1',records:'buildings',range:'(from,to]',sourceUrl:link('construction')},
        {id:'vip.v1',records:'vip',sourceUrl:link('vip')}]
    });
  }
  async function finish(){
    await mkdir(root+'assets',{recursive:true});
    // Carry unused originals separately. They must never become the default art of an offer.
    for(const [folder,type] of [['vip-shop','vipResource'],['guides/officers/references','reference']]){
      for(const file of (await readdir('dist/'+folder)).sort()){
        if(/\.(png|jpe?g|webp)$/.test(file))bind(type,file,'original',[register(folder+'/'+file)]);
      }
    }
    const assets=[];
    for(const [assetId,path] of sources){
      const b=await readFile('dist/'+path);
      const img=sharp(b,{failOn:'warning'});
      const {width,height,format}=await img.metadata();
      if(!mime[format]||!path.toLowerCase().replace(/\.jpg$/,'.jpeg').endsWith('.'+format))throw Error(path);
      await img.raw().toBuffer();
      const sha256=digest(b), file='assets/'+sha256+'.'+(format==='jpeg'?'jpg':format);
      await writeFile(root+file,b);
      assets.push({assetId,sha256,url:absolute('knowledge/v1/'+file),originalUrl:absolute(path),mime:mime[format],width,height,bytes:b.length});
    }
    const media=await publish('media.json','media','und',{assets,links:[...bindings.values()]});
    return {media,botContent,schedule};
  }
  return {locale,finish};
}
