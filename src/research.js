import {loadLocales} from './loadLocales';
// Alliance progression policy supplied by the user. No invented node names or costs.
export const research = loadLocales(import.meta.glob('./features/research/locales/*.json', {eager:true, import:'default'}));
