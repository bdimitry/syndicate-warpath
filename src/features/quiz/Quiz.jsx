import {damageCopy} from '../damage/data';
import {pageUrl} from '../../siteRoutes';
import React, {useEffect,useMemo,useState} from 'react';
import {practiceCopy,topics,topicTitle} from './practice';

import {createAttempt,localizeAttempt} from './bank';
import './quiz.css';

import {loadLocales} from '../../loadLocales';
export const quizCopy = loadLocales(import.meta.glob('./locales/*.json', {eager:true, import:'default'}));

export default function Quiz({lang}) {
  const t = quizCopy[lang],practice=practiceCopy[lang];
  const [length,setLength]=useState(10);
  const [topic, setTopic] = useState('synapse');
  useEffect(()=>{
    const selected=new URLSearchParams(location.search).get('topic');
    if(topics.includes(selected)||selected==='general')setTopic(selected);
  },[]);
  const [original, setAttempt] = useState(null);
  const attempt = useMemo(()=>original && (original.lang===lang
    ? original.rows : localizeAttempt(original.rows,lang)),[original,lang]);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const answered = Object.keys(answers).length;
  const correct = Object.entries(answers).filter(([id, answer]) => id === answer).length;
  function restart() {
    setAttempt(null);
    setAnswers({});
    setSubmitted(false);
    window.scrollTo(0, 0);
  }
  return <main id="guide" className="section quiz">
    <h1>{t.title}</h1><p>{topic==='synapse'?damageCopy[lang].quizIntro:practice.intro}</p>{topic!=='general'&&<a className="text-link" href={pageUrl(lang,topic==='synapse'?'damage':topic)}>{topic==='synapse'?damageCopy[lang].title:topicTitle(topic,lang)} ↗</a>}
    {!attempt ? <div className="quiz-controls"><label>{t.topic} <select value={topic} onChange={e => setTopic(e.target.value)}>
      <option value="synapse">Synapse Quiz · Warpath (20)</option>
      <option value="general">{t.general} (25)</option>
      {topics.map(key=><option key={key} value={key}>{topicTitle(key,lang)} (40)</option>)}
    </select></label>
      {topics.includes(topic)&&<fieldset><legend>{practice.practice}</legend>
        {[[10,practice.short],[40,practice.full]].map(([n,label])=><label key={n}><input type="radio" name="length" checked={length===n} onChange={()=>setLength(n)}/>{label} ({n})</label>)}
      </fieldset>}
      <button onClick={() => setAttempt({lang,rows:createAttempt(topic,lang,length)})}>{t.start}</button></div> :
      <form onSubmit={e => {e.preventDefault(); setSubmitted(true); window.scrollTo(0, 0);}}>
        {submitted && <section role="status"><p>{t.correct} {correct} · {t.incorrect} {answered - correct} · {t.skipped} {attempt.length - answered}</p>
          <button type="button" onClick={restart}>{t.restart}</button></section>}
        {attempt.map(({question, options}, i) => <React.Fragment key={question.id}>{topic==='synapse'&&(i===0||i===10)&&<h2>{damageCopy[lang][i===0?'round1':'round2']}</h2>}<fieldset>
          <legend>{i + 1}. {question.prompt??t.prompt}</legend>
          {question.image&&<img width="100" height="100" src={import.meta.env.BASE_URL+question.image} alt={practice.portrait}/>}
          {question.mark&&<div className="quiz-shot" dir="ltr"><img loading="lazy" src={import.meta.env.BASE_URL + 'guides/' + question.topic + '/' + question.file} alt={t.prompt}/>
            <span style={{left:question.mark[0]+'%', top:question.mark[1]+'%'}} aria-hidden="true">+</span></div>}
          {options.map(option => <label key={option.id}><input type="radio" name={question.id} value={option.id} disabled={submitted} checked={answers[question.id] === option.id}
            onChange={() => setAnswers(previous => ({...previous, [question.id]:option.id}))}/>{option.explanation(lang)}</label>)}
          {submitted && <p className="quiz-solution">{t.solution} — {question.explanation(lang)}</p>}
        </fieldset></React.Fragment>)}
        {!submitted && <button>{t.submit}</button>}
      </form>}
  </main>;
}
