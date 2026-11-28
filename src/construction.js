import {loadLocales} from './loadLocales';
export const construction = loadLocales(import.meta.glob('./features/construction/locales/*.json', {eager:true, import:'default'}));
