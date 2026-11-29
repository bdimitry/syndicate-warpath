import {loadLocales} from './loadLocales';
import React,{useState} from 'react';
import LivingBanner from './LivingBanner';

const labels=loadLocales(import.meta.glob('./features/banner/locales/*.json', {eager:true, import:'default'}));
export default function HeroAtmosphere({lang}){
  const [paused,setPaused]=useState(false);
  return <>
    <LivingBanner paused={paused}/>
    <button className="motion-toggle" aria-pressed={paused} onClick={()=>{
      const next=!paused;
      document.querySelector('.hero')?.classList.toggle('hero-paused',next);
      setPaused(next);
    }}><span aria-hidden="true">{paused?'▶':'Ⅱ'}</span>{labels[lang][paused?1:0]}</button>
  </>;
}
