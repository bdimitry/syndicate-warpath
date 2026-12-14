import {localeCodes} from './languages';
import {damageCopy as damage} from './features/damage/data';
import {construction} from './construction';
import {aircraft,naval} from './airNaval';
import {artillery} from './artillery';
import {infantry} from './infantry';
import {tanks} from './tanks';
import {research} from './research';
import {parts} from './parts';
import {events} from './events';
import {units} from './units';
import {combat} from './combat';
import {sponsors} from './Sponsors';
import {quizCopy as quiz} from './features/quiz/Quiz';
import {catalogCopy as officers} from './features/builds/OfficerCatalog';
import {analogCopy} from './features/builds/AnalogBuilder';
import {officialBuilderCopy,builderCopy,communityCopy,recommendedCopy} from './features/builds/BuildPages';
import {adminCopy as admin} from './features/admin/Admin';

import {mapLabels} from './SiteMap';
const sitemap = Object.fromEntries(localeCodes.map(code => [code,{title:mapLabels[code][0],intro:mapLabels[code][0]+' · SyndiCate Warpath'}]));
import {loadLocales} from './loadLocales';
const topics = loadLocales(import.meta.glob('./features/quick-guides/locales/*.json', {eager:true, import:'default'}));
const quickGuides = Object.fromEntries(Object.keys(topics.en).map(key =>
  [key, Object.fromEntries(localeCodes.map(lang => [lang, topics[lang][key]]))]
));
const data = {...quickGuides, sitemap, construction, units, research, parts, events, combat, damage, tanks, infantry, artillery,
  aircraft, naval, sponsors, quiz, admin, officers,
  traffic:Object.fromEntries(localeCodes.map(lang=>[lang,{title:admin[lang].visits}])),
  'skill-analogs':analogCopy, 'official-builder':officialBuilderCopy,
  builder:builderCopy, builds:communityCopy, recommendations:recommendedCopy};

// Only headings and summaries are needed outside their own guide.
export const summaries = Object.fromEntries(localeCodes.map(lang=>[lang,
  Object.fromEntries(Object.entries(data).map(([page,translations])=>{
    const {title,intro} = translations[lang];
    if(!title) throw Error('Missing page title '+page+'/'+lang);
    return [page,{title,intro}];
  }))
]));
