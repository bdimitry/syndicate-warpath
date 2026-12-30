import {loadLocales} from '../../loadLocales';

export const vip = loadLocales(import.meta.glob('./locales/*.json', {eager:true, import:'default'}));
