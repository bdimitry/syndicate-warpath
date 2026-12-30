import React from 'react';
import {pageUrl} from './siteRoutes';

import {officerRoutes,unitPath} from './zoyaSources';

export default function OfficerBuildLinks({lang, guides}) {
  return <div className="hub-builds">{officerRoutes.map(([route, art]) => <a className="hub-build" key={route} href={pageUrl(lang, route)}>
          <img src={import.meta.env.BASE_URL+unitPath(art)} width="300" height="300" alt="" loading="lazy"/>
          <div><h2>{guides[route].title}</h2><span aria-hidden="true">↗</span></div>
        </a>)}</div>;
}
