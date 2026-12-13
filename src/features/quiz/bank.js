import {damageQuestion,terms} from '../damage/data';
import {practicalBank,topics} from './practice';

// Keep the question order, choice order and scoring IDs across language changes.
export function localizeAttempt(attempt,lang) {
  const banks = new Map();
  return attempt.map(({question,options}) => {
    const [topic,index] = question.id.split('/');
    if (topic !== 'synapse' && !banks.has(topic)) banks.set(topic,practicalBank(topic,lang));
    const translated = topic === 'synapse'
      ? damageQuestion(lang,Number(index)-1)
      : banks.get(topic)[index];
    const choices = new Map(translated.options.map(item=>[item.id,item]));
    const ordered=options.map(option=>choices.get(option.id)).filter(Boolean);
    const extra=translated.options.filter(option=>!options.some(original=>original.id===option.id));
    return {question:translated.question,options:[...ordered,...extra]};
  });
}

function shuffled(values) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createAttempt(topic,lang,length=10) {
  if(topic==='synapse')return terms.map((_,i)=>{
    const item=damageQuestion(lang,i);
    return {...item,options:shuffled(item.options)};
  });
  const pool=topic==='general'?topics.flatMap(key=>practicalBank(key,lang)):practicalBank(topic,lang);
  return shuffled(pool).slice(0,topic==='general'?25:length).map(item=>({...item,options:shuffled(item.options)}));
}
