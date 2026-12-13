import React from 'react';
import {renderToString} from 'react-dom/server';
import App, {pageMetadata} from './App';
import {loadGuide} from './pageLoaders';
import {summaries} from './pageData';
export {summaries};
export {guidePages} from './siteRoutes';

export async function renderPage(lang, page) {
  const Guide = await loadGuide(page);
  return {
    ...pageMetadata(lang, page, summaries),
    body: renderToString(<App initialLanguage={lang} page={page} Guide={Guide} summaries={summaries}/>),
  };
}
