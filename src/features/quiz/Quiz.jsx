import {damageCopy} from '../damage/data';
import {pageUrl} from '../../siteRoutes';
import React, {useState} from 'react';
import {parts} from '../../parts';
import {units} from '../../units';
import {createAttempt} from './bank';
import './quiz.css';

import {loadLocales} from '../../loadLocales';
export const quizCopy = loadLocales(import.meta.glob('./locales/*.json', {eager:true, import:'default'}));

export default function Quiz({lang}) {
  const t = quizCopy[lang];
  const [topic, setTopic] = useState('synapse');
  const [attempt, setAttempt] = useState(null);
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
    <h1>{t.title}</h1><p>{topic==='synapse'?damageCopy[lang].quizIntro:t.intro}</p><a className="text-link" href={pageUrl(lang,'damage')}>{damageCopy[lang].title} ↗</a>
    {!attempt ? <div className="quiz-controls"><label>{t.topic} <select value={topic} onChange={e => setTopic(e.target.value)}>
      <option value="synapse">Synapse Quiz · Warpath (20)</option>
      <option value="general">{t.general} (25)</option>
      <option value="units">{units[lang].title} (10)</option>
      <option value="parts">{parts[lang].title} (10)</option>
    </select></label><button onClick={() => setAttempt(createAttempt(topic,lang))}>{t.start}</button></div> :
      <form onSubmit={e => {e.preventDefault(); setSubmitted(true); window.scrollTo(0, 0);}}>
        {submitted && <section role="status"><p>{t.correct} {correct} · {t.incorrect} {answered - correct} · {t.skipped} {attempt.length - answered}</p>
          <button type="button" onClick={restart}>{t.restart}</button></section>}
        {attempt.map(({question, options}, i) => <React.Fragment key={question.id}>{topic==='synapse'&&(i===0||i===10)&&<h2>{damageCopy[lang][i===0?'round1':'round2']}</h2>}<fieldset>
          <legend>{i + 1}. {question.prompt??t.prompt}</legend>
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
