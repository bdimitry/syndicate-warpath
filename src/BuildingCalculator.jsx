import {loadLocales} from './loadLocales';
import React, {useState} from 'react';
import buildingCosts from './buildingCosts.json';
import {buildingName} from './buildingNames';
import Why from './Why';
import './buildingCalculator.css';

// Preserve existing saved plans for the first building using each cost ID.
const seenCostIds = new Set();
export const buildings = buildingCosts.map(building => {
  if (seenCostIds.has(building.id)) return {...building, id: `${building.id}:${building.name}`};
  seenCostIds.add(building.id);
  return building;
});

const source = 'https://i.dmzgame.com/warpath/wiki/json/db-building-en.json';
const key = 'iron-atlas-build-plan-v1';
const copy = loadLocales(import.meta.glob('./features/building-calculator/locales/*.json', {eager:true, import:'default'}));
export const calculatorTitle = lang => copy[lang][0];

function readPlan() {
  try { return JSON.parse(localStorage.getItem(key)) || {}; }
  catch { return {}; }
}

function level(value, max) {
  return Math.max(0, Math.min(max, Math.trunc(Number(value)) || 0));
}

function range(building, plan) {
  const saved = plan[building.id] || {};
  const current = level(saved.current, building.max);
  return {current, target: Math.max(current, level(saved.target, building.max))};
}

export default function BuildingCalculator({lang}) {
  const [title, buildingLabel, currentLabel, targetLabel, all, totalLabel, costLabel, stockLabel, shortageLabel, empty, missing, sourceLabel, why, resourceNames] = copy[lang];
  const [plan, setPlan] = useState(readPlan);
  const [stock, setStock] = useState({});
  const [focus, setFocus] = useState('');
  const [selection, setSelection] = useState(buildings[0].id);
  const names = resourceNames.split('|');
  const format = new Intl.NumberFormat(lang);
  const totals = names.map(() => 0);
  let incomplete = false;
  let hasUpgrades = false;
  function update(building, field, value) {
    const next = range(building, plan);
    next[field] = level(value, building.max);
    next.target = Math.max(next.current, next.target);
    const updated = {...plan, [building.id]: next};
    setPlan(updated);
    try { localStorage.setItem(key, JSON.stringify(updated)); } catch {}
  }
  for (const building of buildings) {
    if (focus && focus !== building.id) continue;
    const {current, target} = range(building, plan);
    if (target > current) hasUpgrades = true;
    for (let n = current + 1; n <= target; n++) {
      const row = building.levels[n];
      if (!row) { incomplete = true; continue; }
      row.forEach((value, i) => { totals[i] += value; });
    }
  }
  const visible = buildings.filter(building => building.id === selection || range(building, plan).target > range(building, plan).current);
  return <section id="construction-calculator" className="building-calculator">
    <h2>{title}</h2>
    <label>{buildingLabel}<select value={selection} onChange={event => setSelection(event.target.value)}>
      {buildings.map(building => <option key={building.id} value={building.id}>{buildingName(building, lang)}</option>)}
    </select></label>
    <div className="building-plan">{visible.map(building => {
      const {current, target} = range(building, plan);
      return <fieldset key={building.id}><legend><bdi>{buildingName(building, lang)}</bdi></legend>
        <label>{currentLabel}<input type="number" min="0" max={building.max} value={current} onChange={event => update(building, 'current', event.target.value)}/></label>
        <label>{targetLabel}<input type="number" min={current} max={building.max} value={target} onChange={event => update(building, 'target', event.target.value)}/></label>
      </fieldset>;
    })}</div>
    <label>{totalLabel}<select value={focus} onChange={event => setFocus(event.target.value)}>
      <option value="">{all}</option>
      {buildings.map(building => <option key={building.id} value={building.id}>{buildingName(building, lang)}</option>)}
    </select></label>
    {!hasUpgrades && <p>{empty}</p>}
    {incomplete && <p role="status">{missing}</p>}
    {hasUpgrades && !incomplete && <ul className="building-resources">{totals.map((cost, i) => cost > 0 && <li key={names[i]}>
      <strong>{names[i]}</strong>
      <span>{costLabel} · {format.format(cost)}</span>
      <label>{stockLabel}<input aria-label={`${names[i]} · ${stockLabel}`} type="number" min="0" value={stock[i] ?? ''} onChange={event => setStock({...stock, [i]: event.target.value})}/></label>
      {stock[i] !== undefined && stock[i] !== '' && <span>{shortageLabel} · {format.format(Math.max(0, cost - Math.max(0, Number(stock[i]) || 0)))}</span>}
    </li>)}</ul>}
    <Why lang={lang}>{why}</Why>
    <a className="text-link" href={source}>{sourceLabel} ↗</a>
  </section>;
}
