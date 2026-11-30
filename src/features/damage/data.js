import {loadLocales} from '../../loadLocales';
import source from './source.ru.json';

export const damageCopy=loadLocales(import.meta.glob('./locales/*.json',{eager:true,import:'default'}));
export const terms=source.map(row=>row.term);
export function definition(lang,i){
  return lang==='ru'?source[i].options[0]:damageCopy[lang].definitions[i];
}

// Distinct concepts for each item's distractors; avoid overlapping definitions of damage reduction.
const distractors=[[2,4,9],[3,12,10],[0,4,9],[1,2,10],[3,10,9],[12,7,11],[7,11,12],[6,11,3],[7,4,9],[10,2,19],[11,9,17],[10,4,12],[14,8,11],[4,17,9],[13,4,12],[16,17,18],[2,8,4],[9,11,12],[4,8,10],[9,11,14]];
export function damageQuestion(lang,i){
  const row=source[i],id='synapse/'+(i+1);
  const labels=lang==='ru'?row.options:[definition(lang,i),...distractors[i].map(j=>definition(lang,j))];
  const options=labels.map((text,j)=>({id:j===0?id:id+'-'+j,explanation:()=>text}));
  return {question:{...options[0],prompt:lang==='ru'?row.question:damageCopy[lang].question+' '+row.term},options};
}

export function termName(lang,i){return lang==='ru'?source[i].name+' · '+terms[i]:terms[i];}

