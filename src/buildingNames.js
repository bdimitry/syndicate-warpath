import {loadLocales} from './loadLocales';
// BaseBuilding names from the Warpath client, indexed by cost-table name.
const names = loadLocales(import.meta.glob('./features/buildings/locales/*.json', {eager:true, import:'default'}));

export function buildingName(building, lang) {
  const base = building.name.replace(/\s*[ⅡⅢⅣ]$/u, '');
  const label = names[lang]?.[base];
  if (!label) return building.name;
  // The cost table distinguishes these instances with Roman numerals.
  const suffix = building.name.slice(base.length).trim().normalize('NFKC');
  return suffix ? label + ' ' + suffix : label;
}
