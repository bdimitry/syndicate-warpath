import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {localeCodes,direction} from '../src/languages.js';

const read=path=>readFileSync('dist/knowledge/v1/'+path);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const {revision,...manifest}=JSON.parse(read('manifest.json'));
assert.equal(manifest.schemaVersion,1);
assert.equal(revision,hash(JSON.stringify(manifest)));
assert.deepEqual(Object.keys(manifest.languages),localeCodes);
const images=new Set(),pages=new Map();
const imports=JSON.parse(readFileSync('backend/src/main/resources/db/recommendations.json','utf8'));
function checkLinks(record) {
  if(!record||typeof record!=='object')return;
  for(const [key,value] of Object.entries(record)){
    if(value&&['sourceUrl','imageUrl','calculatorUrl'].includes(key)){
      assert.ok(value.startsWith(manifest.siteUrl),value);
      const [path,anchor]=value.slice(manifest.siteUrl.length).split('#');
      if(key!=='imageUrl'){
        if(!pages.has(path))pages.set(path,readFileSync('dist/'+path+'index.html','utf8'));
        if(anchor)assert.ok(pages.get(path).includes('id="'+anchor+'"'),value);
      }else if(!images.has(path)){
        const bytes=readFileSync('dist/'+path);
        assert.ok((path.endsWith('.png')&&bytes.readUInt32BE()===0x89504e47)||
          (path.endsWith('.webp')&&bytes.toString('ascii',8,12)==='WEBP')||
          (/\.jpe?g$/i.test(path)&&bytes.readUInt16BE()===0xffd8),path);
        images.add(path);
      }
    }else checkLinks(value);
  }
}
function ids(rows,key='id'){
  const values=new Set(rows.map(row=>row[key]));
  assert.ok(rows.length&&values.size===rows.length&&!values.has(undefined),key);
  return values;
}
for(const lang of localeCodes){
  const data={},local=manifest.languages[lang];
  assert.equal(local.direction,direction(lang));
  for(const name of 'officers skills rules pairs quiz buildings construction vip research units parts events combat damage'.split(' ')){
    const meta=local.files[name];
    assert.equal(meta.path,lang+'/'+name+'.json');
    const bytes=read(meta.path);
    assert.equal(meta.sha256,hash(bytes));
    assert.equal(meta.bytes,bytes.length);
    const doc=JSON.parse(bytes);
    assert.deepEqual([doc.schemaVersion,doc.name,doc.lang],[1,name,lang]);
    if(Array.isArray(doc.records))assert.equal(meta.count,doc.records.length);
    checkLinks(doc);
    data[name]=doc.records;
  }
  const skills=ids(data.skills),officers=ids(data.officers);
  for(const o of data.officers){
    assert.ok(o.labels.name&&o.imageUrl);
    for(const slots of [o.skills,o.enhancedSkills])for(const id of Object.values(slots??{}).flat())assert.ok(skills.has(id),id);
  }
  for(const s of data.skills)assert.ok(s.labels.name&&s.descriptions.length===5&&s.descriptions.every(Boolean),s.id);
  ids(data.pairs,'anchor');
  // A source-linked publication replaces the original variant in the bot.
  // Fail before release if Java and Pages would identify different loadouts.
  for(const {sources,build} of imports)for(const source of sources){
    const [page,anchor]=source.split('#');
    const pair=data.pairs.find(p=>p.anchor===anchor);
    assert.equal(pair?.sourceUrl,manifest.siteUrl+lang+'/'+page+'/#'+anchor,source);
    assert.ok(pair.units.includes(build.unit),source);
    const original=pair.variants.find(v=>v.id==='original');
    assert.ok(original?.rolesAssigned,source);
    for(const member of original.members){
      const role=build[member.role];
      assert.equal(member.officer,role.officer,source);
      assert.equal(member.item?.id,role.item,source);
      assert.deepEqual(member.skills.map(skill=>skill.id),role.skills,source);
    }
  }
  for(const pair of data.pairs){
    assert.ok(pair.why&&pair.units.every(u=>data.rules.units[u]));
    ids(pair.variants);
    for(const v of pair.variants){
      assert.deepEqual(v.members.map(m=>m.officer),pair.pair);
      for(const m of v.members){
        assert.ok(officers.has(m.officer)&&(!m.item?.id||data.rules.items[m.item.id]));
        assert.ok(m.skills.every(s=>s.name&&(!s.id||skills.has(s.id))));
        if(!v.rolesAssigned)assert.equal(m.role,null);
      }
    }
  }
  ids(data.quiz);
  for(const q of data.quiz){
    assert.ok(q.prompt&&q.explanation&&ids(q.options).has(q.id)&&q.options.every(o=>o.text),q.id);
    if(q.mark)assert.ok(q.imageUrl&&q.mark.length===2&&q.mark.every(n=>n>=0&&n<=100));
  }
  ids(data.buildings);
  for(const b of data.buildings)for(const row of Object.values(b.levels))assert.equal(row.length,data.construction.resources.length);
  ids(data.vip.offers);
  for(const x of [...data.vip.offers,...data.parts.sections,...data.events.days,...data.events.steps,
    ...data.research.stages,...data.research.stages.flatMap(s=>s.tracks)])assert.ok(x.why,lang);
}
function extension(meta){
  const bytes=read(meta.path);
  assert.equal(meta.sha256,hash(bytes));
  assert.equal(meta.bytes,bytes.length);
  const doc=JSON.parse(bytes);
  assert.equal(doc.schemaVersion,1);
  return doc;
}
const {assets,links:bindings}=extension(manifest.extensions.media).records;
const known=ids(assets,'assetId');
const originals=new Set(assets.map(a=>decodeURI(a.originalUrl.slice(manifest.siteUrl.length))));
for(const name of readdirSync('public',{recursive:true})){
  if(/\.(png|jpe?g|webp)$/i.test(name))assert.ok(originals.has(name.replaceAll('\\','/')),'Missing media: '+name);
}
const linked=new Set(bindings.flatMap(b=>b.assetIds));
assert.deepEqual(linked,known);
const artRefs=new Set(bindings.filter(b=>b.entityType==='variantSkill').map(b=>b.entityId));
for(const a of assets){
  assert.ok(a.width>0&&a.height>0&&a.width*a.height<=40000000&&a.bytes<=8000000&&['image/jpeg','image/png','image/webp'].includes(a.mime),a.originalUrl);
  assert.ok(a.url.startsWith(manifest.siteUrl+'knowledge/v1/assets/'+a.sha256+'.'));
  const bytes=readFileSync('dist/'+a.url.slice(manifest.siteUrl.length));
  assert.equal(bytes.length,a.bytes);
  assert.equal(hash(bytes),a.sha256);
  assert.equal(hash(readFileSync('dist/'+decodeURI(a.originalUrl.slice(manifest.siteUrl.length)))),a.sha256);
}
for(const b of bindings){
  for(const id of [b.entityType,b.entityId,b.role])assert.match(id,/^[A-Za-z0-9._:-]{1,160}$/);
  assert.ok(b.assetIds.every(id=>known.has(id)));
  if(['item','unitGroup'].includes(b.entityType))assert.ok(b.assetIds.length,b.entityId);
  if(b.crop){
    const a=assets.find(a=>a.assetId===b.assetIds[0]);
    assert.ok(b.crop.x>=0&&b.crop.y>=0&&b.crop.x+b.crop.width<=a.width&&b.crop.y+b.crop.height<=a.height);
  }
}
for(const lang of localeCodes){
  const local=manifest.extensions;
  for(const pair of JSON.parse(read(lang+'/pairs.json')).records)
    for(const variant of pair.variants)for(const member of variant.members)for(const skill of member.skills)
      if(skill.artRef)assert.ok(artRefs.has(skill.artRef),skill.artRef);
  const {records:content,lang:contentLang}=extension(local.botContent[lang]);
  const {records:schedule,lang:scheduleLang}=extension(local.schedule[lang]);
  assert.equal(contentLang,lang);
  assert.equal(scheduleLang,lang);
  assert.deepEqual(schedule.stageHoursUtc,[0,4,8,12,16,20]);
  assert.equal(schedule.days.length,7);
  assert.equal(content.archive.length,6);
  checkLinks(content);
  const art=id=>content.groups.find(g=>g.id===id).assetIds;
  assert.deepEqual(art('artillery'),[...art('howitzer'),...art('rocket')]);
  for(const row of [...content.units,...content.groups])assert.ok(row.assetIds.every(id=>known.has(id)));
}
console.log('Knowledge OK',localeCodes.length,'languages,',pages.size,'pages,',images.size,'images,',assets.length,'media');
