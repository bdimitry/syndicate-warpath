import {damageQuestion,terms} from '../damage/data';
import {practicalBank,topics} from './practice';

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
