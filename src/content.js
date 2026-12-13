import {loadLocales} from './loadLocales';
export {languages} from './languages';
export const content = loadLocales(import.meta.glob('./features/content/locales/*.json', {eager:true, import:'default'}));
