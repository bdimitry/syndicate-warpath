import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import {apiOrigin, startApi} from './publication';
import {isLanguage, pageUrl, readRoute} from './siteRoutes';

function preferredLanguage() {
  try {
    const saved = localStorage.getItem('syndicate-language');
    if (isLanguage(saved)) return saved;
  } catch {}
  const browser = navigator.language.split('-')[0];
  return isLanguage(browser) ? browser : 'en';
}

const url = new URL(location.href);
const route = readRoute(url);
const legacyGermanCatalog = route.page === "officers" && url.searchParams.get("catalog") === "de";
const lang = (legacyGermanCatalog ? "de" : route.lang) ?? preferredLanguage();
if (legacyGermanCatalog || url.searchParams.has('page') || url.searchParams.has('lang')) {
  if (legacyGermanCatalog) url.searchParams.delete('catalog');
  url.pathname = pageUrl(lang,route.page);
  url.searchParams.delete('page');
  url.searchParams.delete('lang');
  location.replace(url);
} else {
  startApi();
  if (apiOrigin && route.page !== 'admin') {
    fetch(apiOrigin + '/api/visits', {method:'POST', keepalive:true, credentials:'omit', referrerPolicy:'no-referrer'}).catch(() => {});
  }
  createRoot(document.getElementById('root')).render(<App initialLanguage={lang} page={route.page}/>);
}
