import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {createServer} from 'vite';
import {localeCodes} from '../src/languages.js';
import {officers as guideNames} from '../src/officers.js';
import {skillIcons} from '../src/skillIcons.js';
import {gearIcons} from '../src/gearIcons.js';

const json = path => JSON.parse(readFileSync(new URL('../'+path, import.meta.url), 'utf8'));
const catalog = path => json('public/catalog/'+path+'.json');
const rules = catalog('build-rules');
const official = json('src/officialLoadoutNames.json');
const recommendations = json('backend/src/main/resources/db/recommendations.json');
const screenshots = 'research/officer-captures/';
const nonempty = (value, label) => assert(typeof value==='string' && value.trim(), label);
function index(rows, label) {
  const map = new Map();
  for (const row of rows) {
    nonempty(row.id, label+' id');
    assert(!map.has(row.id), 'Duplicate '+label+' '+row.id);
    map.set(row.id,row);
  }
  assert(map.size,label);
  return map;
}
const officers = index(catalog('officers'),'officer');
const skills = index(catalog('skills'),'skill');
const owners = new Map();
const images = new Map();
function png(path) {
  if (!images.has(path)) {
    assert.match(path,/^[\w/-]+\.png$/);
    const bytes=readFileSync(new URL('../public/'+path,import.meta.url));
    assert.equal(bytes.subarray(0,16).toString('hex'),'89504e470d0a1a0a0000000d49484452',path);
    assert(bytes.readUInt32BE(16)>0 && bytes.readUInt32BE(20)>0,path);
    images.set(path,createHash('sha256').update(bytes).digest('hex'));
  }
  return images.get(path);
}

const portraits = new Set(), clientIds = new Set(), captures = new Set();
const checksums = json(screenshots+'checksums.json');
const capturePaths = new Set();
const hasArchive = existsSync(new URL('../officer-screenshots/',import.meta.url));
if (process.argv.includes('--require-captures')) {
  assert(hasArchive,'Missing local officer-screenshots/ archive');
}
for (const category of ['ground','air','naval']) {
  for (const tier of ['free','paid']) {
    const manifest=json(screenshots+category+'-'+tier+'.json');
    assert.match(manifest.directory,/^officer-screenshots\/[\p{L}\p{N} _-]+$/u);
    for (const [id,files] of Object.entries(manifest.screenshots)) {
      assert(Array.isArray(files) && files.length && !captures.has(id),'Capture index '+id);
      for (const file of files) {
        assert.match(file,/^\d{8}-\d{6}-\d{3}(?:\.[\w-]+)?\.png$/);
        const path=manifest.directory+'/'+file;
        assert(!capturePaths.has(path),'Duplicate capture '+path);
        capturePaths.add(path);
        assert.match(checksums[path],/^[a-f0-9]{64}$/,'Missing or invalid SHA-256 for '+path);
        if (hasArchive) {
          const bytes=readFileSync(new URL('../'+path,import.meta.url));
          assert.equal(bytes.subarray(0,16).toString('hex'),'89504e470d0a1a0a0000000d49484452',path);
          assert.equal(createHash('sha256').update(bytes).digest('hex'),checksums[path],'Capture changed '+path);
        }
      }
      captures.add(id);
      assert.equal(officers.get(id)?.category,category,id);
      assert.equal(officers.get(id).specialBar,tier==='paid',id);
    }
  }
}
assert.deepEqual(new Set(Object.keys(checksums)),capturePaths,'Capture paths differ from the six manifests');
console.log(hasArchive
  ? 'Verified %d original local screenshots by SHA-256.'
  : 'Verified %d paths and SHA-256 entries only. Local officer-screenshots/ archive absent, original pixels not checked.',
  capturePaths.size);
const slots = ['active','passive1','passive2','passive3','ultimate'];
for (const o of officers.values()) {
  assert.equal(o.portrait,'catalog/heads/'+o.id+'.png',o.id);
  const hash=png(o.portrait);
  assert(!portraits.has(hash),'Duplicate portrait '+o.id);
  portraits.add(hash);
  if (o.clientId) {
    assert(captures.has(o.id) && !clientIds.has(o.clientId),o.id+' '+o.clientId);
    clientIds.add(o.clientId);
  }
  assert(Object.values(rules.units).some(unit=>unit.category===o.category && unit.specializations.includes(o.specialization)),o.id);
  for (const group of [o.skills,o.enhancedSkills].filter(Boolean)) {
    assert.deepEqual(Object.keys(group).sort(),slots,o.id);
    for (const [slot,ids] of Object.entries(group)) {
      assert(ids.length,o.id+' '+slot);
      for (const id of ids) {
        assert(!owners.has(id),'Repeated skill '+id+' on '+o.id);
        assert.equal(skills.get(id)?.kind,slot.startsWith('passive')?'passive':slot,o.id+' '+slot+' '+id);
        owners.set(id,o);
      }
    }
  }
}
assert.deepEqual(new Set(owners.keys()),new Set(skills.keys()),'Orphan skills');
const unitLabels = new Set(Object.values(rules.units).flatMap(u=>[u.clientLabel,...u.relatedClientLabels??[]]));
for (const s of skills.values()) {
  assert(s.icon,'Missing icon '+s.id);
  png(s.icon);
  if(['20220','20320','30120'].includes(s.id))
    assert.deepEqual(Object.keys(s.levelValues),['skill_preview_num_1'],'Combat effects only '+s.id);
  if (s.additionalEligible) {
    assert.equal(s.kind,'passive',s.id);
    assert(['attack','defense','action','balance'].includes(s.additionalGroup),s.id);
  } else assert.equal(s.additionalGroup,null,s.id);
  for (const label of s.applicableUnits) assert(unitLabels.has(label),s.id+' '+label);
  for (const {unit,values} of Object.values(s.levelValues)) {
    assert(['fraction','number'].includes(unit) && values.length===5 && values.every(Number.isFinite),s.id);
  }
}
for (const [a,b] of rules.analogPairs) {
  assert(a!==b && skills.get(a)?.additionalEligible && skills.get(b)?.additionalEligible,'Analog '+a+' '+b);
}
for (const dir of ['heads','skill-icons']) {
  const prefix='catalog/'+dir+'/';
  const files=readdirSync(new URL('../public/'+prefix,import.meta.url)).filter(f=>f.endsWith('.png'));
  assert.deepEqual(new Set(files.map(f=>prefix+f)),new Set([...images.keys()].filter(f=>f.startsWith(prefix))),dir);
}
const skillId = name => official[name]?.key.match(/^OfficerSkillDesc#skill_name#(\d+)$/)?.[1];
for (const lang of localeCodes) {
  const names=catalog('officers/locales/'+lang), descriptions=catalog('skills/locales/'+lang);
  const copy=json('src/features/builds/locales/'+lang+'.json');
  assert.deepEqual(new Set(Object.keys(names)),new Set(officers.keys()),lang+' officers');
  assert.deepEqual(new Set(Object.keys(descriptions)),new Set(skills.keys()),lang+' skills');
  const identities = new Set();
  for (const [id,o] of Object.entries(names)) {
    nonempty(o.name,lang+' '+id);
    assert(o.labels.length && o.labels.every(v=>v.trim()),lang+' '+id+' labels');
    // Different officers can have the same localized call sign.
    const identity=JSON.stringify([o.name,o.fullName]);
    assert(!identities.has(identity),lang+' '+identity);
    identities.add(identity);
  }
  for (const [id,o] of Object.entries(guideNames)) assert.equal(o[lang],names[id]?.name,lang+' '+id);
  for (const [id,s] of skills) {
    const loc=descriptions[id], label=lang+' skill '+id;
    nonempty(loc.name,label+' name');
    nonempty(loc.description,label+' description');
    assert.deepEqual(Object.keys(loc.levelLabels).sort(),Object.keys(s.levelValues).sort(),label);
    for (const text of Object.values(loc.levelLabels)) nonempty(text,label);
    const remaining=loc.description.replace(/\$\{(skill_(display|preview)_num_(\d+))\}/g,(_,key,type,n)=>{
      assert(type==='display'?s.constants[n-1]!=null:s.levelValues[key],label+' '+key);
      return '';
    });
    assert(!remaining.includes('$'+'{'),label+' unresolved placeholder');
  }
  for (const [name,entry] of Object.entries(official)) {
    nonempty(entry.labels[lang],lang+' '+name);
    if (entry.key.startsWith('OfficerSkillDesc#')) {
      assert.equal(entry.labels[lang],descriptions[skillId(name)]?.name,lang+' '+name);
    }
  }
  for (const [name,source] of Object.entries(skillIcons)) {
    const owner=owners.get(skillId(name));
    assert(owner && source.owner[lang]===names[owner.id].name,lang+' skill owner '+name);
    if (source.file) png('guides/officers/skills/'+source.file);
    if (source.atlas==='gameLand2') png('guides/officers/skills/game-land2-atlas.png');
  }
  for (const id of Object.keys(rules.units)) nonempty(copy.units[id],lang+' '+id);
  for (const task of rules.tasks) nonempty(copy[task],lang+' '+task);
}
for (const {name} of Object.values(rules.items)) assert(official[name]?.key.startsWith('OfficerEquitment#'),name);
for (const item of Object.values(gearIcons)) png('guides/officers/gear/'+(item.file??'game-gear-atlas.png'));
const provenance=json('public/officers/SOURCES.json').assets;
assert.deepEqual(new Set(provenance.map(a=>a.file)),new Set(Object.keys(guideNames).map(id=>id+'.png')));
for (const asset of provenance) {
  assert.equal(guideNames[asset.file.slice(0,-4)].en,asset.officer,asset.file);
  png('officers/'+asset.file);
}

// Only publications must fill every slot. Historical guide variants may have unassigned roles.
const signatures = new Set();
function checkBuild({unit:unitId,commander,adjutant,tasks}) {
  const unit=rules.units[unitId], pair=[commander,adjutant];
  assert(unit,unitId);
  assert.notEqual(commander.officer,adjutant.officer);
  assert.notEqual(commander.item,adjutant.item);
  const taskList=[tasks.primary,...tasks.additional];
  assert(taskList.every(t=>rules.tasks.includes(t)) && new Set(taskList).size===taskList.length,unitId+' tasks');
  const allSkills=pair.flatMap(r=>r.skills);
  assert.equal(new Set(allSkills).size,allSkills.length,unitId+' repeated skill');
  const donated=commander.skills.some(id=>owners.get(id)?.id===adjutant.officer);
  for (const role of pair) {
    const o=officers.get(role.officer);
    const label=unitId+' '+role.officer;
    assert(o?.category===unit.category && unit.specializations.includes(o.specialization),label);
    assert.equal(rules.items[role.item]?.category,unit.category,label+' '+role.item);
    assert.equal(role.skills.length,role===adjutant&&donated?0:unit.category==='naval'?1:2,label+' slots');
    const groups=new Set();
    for (const id of role.skills) {
      const skill=skills.get(id);
      assert(skill?.additionalEligible && owners.get(id).category===unit.category,label+' '+id);
      assert(!skill.applicableUnits.length || [unit.clientLabel,...unit.relatedClientLabels??[]].some(k=>skill.applicableUnits.includes(k)),label+' '+id);
      assert(role!==adjutant || skill.additionalGroup!=='action',label+' action');
      assert(!groups.has(skill.additionalGroup),label+' '+skill.additionalGroup);
      groups.add(skill.additionalGroup);
    }
  }
  const key=JSON.stringify([unitId,...pair.map(r=>[r.officer,r.item,r.skills.toSorted()])]);
  assert(!signatures.has(key),'Duplicate build '+key);
  signatures.add(key);
}

const vite=await createServer({configFile:false,server:{middlewareMode:true,watch:null,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true}});
try {
  const {referenceLoadouts}=await vite.ssrLoadModule('/src/officerCards.js');
  const {workbookLoadouts}=await vite.ssrLoadModule('/src/workbookLoadouts.js');
  const {workbookGear}=await vite.ssrLoadModule('/src/workbookGear.js');
  const {renderPage}=await vite.ssrLoadModule('/src/prerender.jsx');
  const anchors=new Map();
  for (const lang of localeCodes) {
    const seen=new Set();
    for (const route of ['tanks','infantry','artillery','aircraft','naval']) {
      const cards=(await renderPage(lang,route)).body.split('<div id="pair-').slice(1);
      assert(cards.length,lang+' '+route);
      for (const card of cards) {
        const [,slug,pair]=card.match(/^([^"]+)"[^>]+data-pair="([^"]+)"/)??[];
        const anchor=route+'#pair-'+slug;
        assert(pair && !seen.has(anchor),lang+' '+anchor);
        seen.add(anchor);
        const ids=pair.split('+');
        assert(ids.length===2 && ids[0]!==ids[1] && ids.every(id=>guideNames[id]),anchor);
        for (const id of ids) assert(card.includes('officers/'+id+'.png'),anchor+' portrait '+id);
        const reason=card.match(/class="why-box"><summary>[^<]+<\/summary><p>([^<]+)<\/p>/)?.[1];
        nonempty(reason,lang+' '+anchor+' rationale');
        const key=slug.slice(0,-pair.length-1)+':'+pair;
        if (lang===localeCodes[0]) anchors.set(anchor,key);
        else assert.equal(anchors.get(anchor),key,lang+' '+anchor);
      }
    }
    assert.equal(seen.size,anchors.size,lang+' guide count');
  }
  const keys=new Set(anchors.values());
  for (const key of Object.keys(workbookGear)) assert(keys.has(key),'Orphan gear '+key);
  const loadouts=[...Object.entries(referenceLoadouts),...Object.entries(workbookLoadouts).flatMap(([key,rows])=>rows.map(r=>[key,r]))];
  for (const [key,variant] of loadouts) {
    assert(keys.has(key) && variant.officers.length===2,key);
    for (const role of variant.officers) {
      if (role.gear) assert(gearIcons[role.gear.name] && official[role.gear.name],key+' '+role.gear.name);
      for (const skill of role.skills) {
        assert(owners.has(skillId(skill.name)),key+' '+skill.name);
        if (skill.workbookIcon) png('guides/officers/skills/'+skill.workbookIcon);
        else assert(skillIcons[skill.name],key+' '+skill.name);
      }
    }
  }
  const linked=new Set();
  for (const {build,sources} of recommendations) {
    checkBuild(build);
    assert(sources.length && new Set(sources).size===sources.length,build.unit+' sources');
    for (const source of sources) {
      const key=anchors.get(source), original=referenceLoadouts[key];
      assert(original,source);
      linked.add(source);
      const roles=[build.commander,build.adjutant];
      assert.equal(roles.map(r=>r.officer).join('+'),key.split(':')[1],source);
      roles.forEach((r,i)=>{
        const authored=original.officers[i];
        assert.equal(rules.items[r.item].name,authored.gear.name,source+' '+r.item);
        assert.deepEqual(r.skills.toSorted(),authored.skills.map(s=>skillId(s.name)).sort(),source+' '+r.officer);
      });
    }
  }
  const migration=json(screenshots+'recommendation-migration.json');
  assert.equal(anchors.size,migration.sourceCards,'Review guide migration inventory');
  assert.equal(linked.size,migration.linkedCards,'Review linked guide inventory');
  assert.deepEqual([...anchors.keys()].filter(k=>!linked.has(k)).sort(),migration.remainingSourceCards.toSorted());
  const variants=loadouts.length-Object.keys(referenceLoadouts).length;
  assert.equal(variants,migration.workbookVariants);
  console.log('Validated %d locales, %d officers (%d capture records), %d skills, %d PNGs, %d guide pairs, %d workbook variants and %d publications linked to %d pairs.',
    localeCodes.length,officers.size,captures.size,skills.size,images.size,anchors.size,variants,recommendations.length,linked.size);
} finally {
  await vite.close();
}
