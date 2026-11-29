import {loadLocales} from './loadLocales';
export const languages = {ru:'Русский',fr:"Français", en:'English',ar:'العربية',vi:'Tiếng Việt',pl:'Polski',pt:'Português'};
export const content = loadLocales(import.meta.glob('./features/content/locales/*.json', {eager:true, import:'default'}));
