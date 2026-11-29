import {loadLocales} from './loadLocales';
export const rewindScreenshots = [
  {file: 'jurisdiction.webp', marks: [[8, 20.5], [54.5, 19], [89.1, 60]]},
  {file: 'mission-rewind.webp', marks: [[25.5, 75.7], [32.9, 75.8], [50.3, 29.1], [28.1, 95.6]]},
  {file: 'battle-honors.webp', marks: [[14.5, 11.8], [56.8, 67.9]]},
];

export const missionRewind = loadLocales(import.meta.glob('./features/mission-rewind/locales/*.json', {eager:true, import:'default'}));
