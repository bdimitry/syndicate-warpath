import {loadLocales} from './loadLocales';
export const units = loadLocales(import.meta.glob('./features/units/locales/*.json', {eager:true, import:'default'}));
