import {isLanguage} from './languages.js';
import {loaders} from './pageLoaders.js';
export {isLanguage};

export const guidePages = Object.keys(loaders);
export const privatePages = ['admin','traffic','official-builder','skill-analogs'];
export const allPages = ['', ...guidePages];

export function pageUrl(lang, page = '') {
  return `${import.meta.env.BASE_URL}${lang}/${page ? page + '/' : ''}`;
}

export function readRoute(url) {
  const base = import.meta.env.BASE_URL;
  const path = url.pathname.startsWith(base) ? url.pathname.slice(base.length) : '';
  const [pathLanguage, pathPage = '', ...rest] = path.split('/');
  const language = url.searchParams.get('lang');
  const page = url.searchParams.get('page') ?? pathPage;
  return {
    lang: isLanguage(language) ? language : isLanguage(pathLanguage) ? pathLanguage : null,
    page: ((!pathLanguage || isLanguage(pathLanguage)) && !rest.some(Boolean) && allPages.includes(page))
      ? page : '404',
  };
}
