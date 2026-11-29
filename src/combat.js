import {loadLocales} from './loadLocales';
// Editorial adaptation of the user-supplied shared chat; hypotheses stay conditional.
export const combat = loadLocales(import.meta.glob('./features/combat/locales/*.json', {eager:true, import:'default'}));
