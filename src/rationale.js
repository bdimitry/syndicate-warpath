import {loadLocales} from './loadLocales';
export const rationale = loadLocales(import.meta.glob('./features/rationale/locales/*.json', {eager:true, import:'default'}));
