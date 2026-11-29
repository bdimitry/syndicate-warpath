import {loadLocales} from './loadLocales';
import React from 'react';
import './sponsors.css';

export const sponsors = loadLocales(import.meta.glob('./features/sponsors/locales/*.json', {eager:true, import:'default'}));

const players = ['MARCCUUSS', 'Hmkd~Astartes'];

export default function Sponsors({lang}) {
  const {title, intro} = sponsors[lang];
  return <main id="guide" className="sponsors">
    <h1>{title}</h1>
    <p>{intro}</p>
    <ul>{players.map(name => <li key={name}><bdi dir="ltr">{name}</bdi></li>)}</ul>
  </main>;
}
