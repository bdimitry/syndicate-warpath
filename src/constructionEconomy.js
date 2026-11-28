import {loadLocales} from './loadLocales';
// Alliance priorities; numerical cutoffs are planning targets, not measured payback claims.
export const constructionEconomy = loadLocales(import.meta.glob('./features/construction-economy/locales/*.json', {eager:true, import:'default'}));
