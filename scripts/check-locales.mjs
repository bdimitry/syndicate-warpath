import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {runnerImport} from 'vite';
import {localeCodes} from '../src/languages.js';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const root = 'src/features';
const localeDirs = readdirSync(root, {recursive:true, withFileTypes:true})
  .filter(entry => entry.isDirectory() && /(^|-)locales$/.test(entry.name));
const damage = read(join(root,'damage','source.ru.json'));
const copies = {};
let texts = 0;

function checkText(text, path) {
  assert.equal(typeof text, 'string', path);
  assert(text.trim(), path + ' is empty');
  assert(!/\uFFFD|\b(?:undefined|null)\b|\{\{[^}]*\}\}/.test(text), path + ' has unresolved text');
}

function compare(reference, value, path, lang) {
  if (typeof reference === 'string') {
    checkText(value, path);
    if (lang !== 'en' && reference.split(/\s+/).length >= 7) {
      assert.notEqual(value, reference, path + ' still contains the full English text');
    }
    texts++;
    return;
  }
  assert(value && typeof value === 'object', path + ' expected an object or list');
  assert.equal(Array.isArray(value), Array.isArray(reference), path);
  assert.deepEqual(Object.keys(value).sort(), Object.keys(reference).sort(), path + ' keys or length');
  for (const [key, item] of Object.entries(reference)) compare(item, value[key], path+'.'+key, lang);
}

for (const entry of localeDirs) {
  const folder = join(entry.parentPath, entry.name);
  const feature = entry.name === 'locales' ? entry.parentPath.split(/[\\/]/).at(-1) : entry.name;
  const files = readdirSync(folder).filter(file => file.endsWith('.json'));
  assert.deepEqual(files.sort(), localeCodes.map(code => code+'.json').sort(), folder);
  const translations = copies[feature] = Object.fromEntries(localeCodes.map(lang => [lang, read(join(folder,lang+'.json'))]));
  if (feature === 'damage') {
    // The original Russian questions supply their own definitions, just as in damage/data.js.
    translations.ru.definitions = damage.map(row => row.options[0]);
  }
  for (const lang of localeCodes) compare(translations.en, translations[lang], folder+'/'+lang, lang);
}

for (const lang of localeCodes) {
  const t = Object.fromEntries(Object.entries(copies).map(([key,values]) => [key,values[lang]]));
  const why = t.rationale;
  const match = (actions, reasons, label) => {
    assert.equal(actions.length, reasons.length, lang + ' ' + label + ' explanation count');
    for (const [i, action] of actions.entries()) {
      const reason = reasons[i];
      checkText(reason, lang + ' ' + label + ' ' + i);
      assert(![action.title, action.text, ...Array.isArray(action) ? action : []].includes(reason),
        lang + ' ' + label + ' ' + i + ' repeats its instruction');
    }
  };
  match(t.research.stages, why.research, 'research');
  match(t.research.stages[0].tracks, why.researchTracks, 'research tracks');
  for (const key of ['rules','coupons']) match(t.units[key], why.units[key], key);
  for (const key of ['days','steps']) match(t.events[key], why.events[key], key);
  for (const {id} of t.parts.sections) checkText(why.parts[id], lang + ' parts.' + id);
  const economy = t['construction-economy'];
  const stages = [...t.construction.stages, ...economy.freeze, ...economy.speed];
  match(stages, stages.map(item => item.why), 'construction');
  assert.equal(new Set(stages.map(stage => stage.title)).size, stages.length, lang + ' duplicate construction prompt');
  for (const item of [...economy.freeze, ...economy.speed]) checkText(item.exception, lang + ' ' + item.title);
  for (const [title,,reason] of t.combat.sections) checkText(reason,lang + ' ' + title);
  const resources = t['building-calculator'][13].split('|');
  assert.equal(resources.length, copies['building-calculator'].en[13].split('|').length, lang+' calculator');
  for (const resource of resources) checkText(resource, lang + ' calculator');
}

const config = {configFile:false, envFile:false};
const {module:practice} = await runnerImport('./src/features/quiz/practice.js', config);
const {module:quiz} = await runnerImport('./src/features/quiz/bank.js', config);
let questions = 0;
const referenceIds = new Map();
for (const lang of localeCodes) {
  for (const topic of [...practice.topics, 'synapse']) {
    const rows = topic === 'synapse' ? quiz.createAttempt(topic,lang) : practice.practicalBank(topic,lang);
    const ids = rows.map(row => row.question.id);
    assert.equal(new Set(ids).size, rows.length, lang + ' duplicate quiz IDs in ' + topic);
    assert.equal(rows.length, topic === 'synapse' ? damage.length : 40, lang + ' ' + topic);
    if (!referenceIds.has(topic)) referenceIds.set(topic,ids);
    assert.deepEqual(ids,referenceIds.get(topic), lang + ' quiz IDs in ' + topic);
    for (const {question:q, options} of rows) {
      const path = lang + ' ' + q.id;
      checkText(q.prompt, path);
      checkText(q.explanation(), path + ' explanation');
      if (q.file) assert.equal(q.mark?.length, 2, path + ' missing screenshot marker');
      assert.equal(options.filter(o => o.id === q.id).length, 1, path + ' correct answer count');
      const labels = options.map(o => o.explanation());
      assert(labels.length > 1 && labels.length === new Set(labels).size, path + ' answer options');
      for (const label of labels) checkText(label, path + ' option');
      questions++;
    }
  }
}
console.log('Checked '+localeDirs.length+' translation groups in '+localeCodes.length+' languages, '+texts+' text entries and '+questions+' localized questions.');
