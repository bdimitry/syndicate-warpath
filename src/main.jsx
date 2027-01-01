import './styles';
import {loadGuide} from './pageLoaders';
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
const siteRoot = url.pathname === import.meta.env.BASE_URL;
if (route.page !== '404' && (siteRoot || legacyGermanCatalog || url.searchParams.has('page') || url.searchParams.has('lang'))) {
  if (legacyGermanCatalog) url.searchParams.delete('catalog');
  url.pathname = pageUrl(lang,route.page);
  url.searchParams.delete('page');
  url.searchParams.delete('lang');
  location.replace(url);
} else {
  const metadata = document.getElementById('guide-summaries');
  const summaries = metadata ? JSON.parse(metadata.textContent) : (await import('./pageData')).summaries;
  if (route.page==='404' && !document.querySelector('meta[name="robots"]')) {
    const meta=document.createElement('meta');
    meta.name='robots';
    meta.content='noindex,follow';
    document.head.append(meta);
  }
  const Guide = await loadGuide(route.page);
  startApi();
  if (apiOrigin && !['admin','traffic'].includes(route.page)) {
    const record = () => {
      const body = new URLSearchParams();
      try {
        const key = 'syndicate-daily-visitor';
        const today = new Date().toISOString().slice(0,10);
        const saved = JSON.parse(localStorage.getItem(key));
        const id = saved?.day === today ? saved.id : crypto.randomUUID();
        localStorage.setItem(key,JSON.stringify({day:today,id}));
        body.set('visitor',id);
      } catch { /* Count the view when browser storage is unavailable. */ }
      return fetch(apiOrigin + '/api/visits', {method:'POST', body, keepalive:true, credentials:'omit', referrerPolicy:'no-referrer'}).catch(() => {});
    };
    if (navigator.locks) navigator.locks.request('syndicate-daily-visitor',record);
    else void record();
  }
  createRoot(document.getElementById('root')).render(<App initialLanguage={lang} page={route.page} Guide={Guide} summaries={summaries}/>);
}
