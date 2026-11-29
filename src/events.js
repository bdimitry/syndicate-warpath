import {loadLocales} from './loadLocales';
export const eventSources = [
  ['Weekly tasks', 'https://warpath.afuns.cc/en/daily'],
  ['Jurisdiction rules', 'https://www.warpath.guide/events/jurisdiction/'],
  ['Battle Honors rewards', 'https://warpath.afuns.cc/en/article/70'],
  ['Community update · 2026', 'https://www.reddit.com/r/PlayWarpath/comments/1szc70w/daily_arms_racebattle_honors_guide/'],
];

export const events = loadLocales(import.meta.glob('./features/events/locales/*.json', {eager:true, import:'default'}));
