import React from 'react';
import {pageUrl} from './siteRoutes';

const officerRoutes = [
  ['tanks','mbt'], ['infantry','infantry'], ['artillery','howitzer'], ['aircraft','fighter'], ['naval','carrier'],
];

export default function OfficerBuildLinks({lang, guides}) {
  return <div className="hub-builds">{officerRoutes.map(([route, art]) => <a className="hub-build" key={route} href={pageUrl(lang, route)}>
          <img src={`${import.meta.env.BASE_URL}guides/officers/units/${art}.png`} width="300" height="300" alt="" loading="lazy"/>
          <div><h3>{guides[route].title}</h3><span aria-hidden="true">↗</span></div>
        </a>)}</div>;
}
