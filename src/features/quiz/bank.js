import {damageQuestion,terms} from '../damage/data';
import {partScreenshots, screenshotCopy} from '../../partScreenshots';
import {unitScreenshots, unitScreenshotCopy} from '../../unitScreenshots';

const screenshots = {
  parts: partScreenshots,
  units: Object.entries(unitScreenshots).map(([id, shot]) => ({...shot, id})),
};

export const bank = Object.entries(screenshots).flatMap(([topic, shots]) =>
  shots.flatMap(shot => shot.marks.map((mark, index) => ({
    id: [topic, shot.id, index].join('/'), topic, mark, file: shot.file,
    explanation(lang) {
      const copy = topic === 'parts' ? screenshotCopy[lang].items[shot.id] : unitScreenshotCopy(lang, shot.id);
      return copy.points[index];
    },
  })))
);

function shuffled(values) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createAttempt(topic,lang) {
  if(topic==='synapse')return terms.map((_,i)=>{const item=damageQuestion(lang,i);return {...item,options:shuffled(item.options)};});
  const pool = topic === 'general' ? bank : bank.filter(q => q.topic === topic);
  return shuffled(pool).slice(0, topic === 'general' ? 25 : 10).map(question => {
    const others = bank.filter(q => q.topic === question.topic && q.id !== question.id);
    const alternatives = shuffled(others).slice(0, 2);
    return {question, options: shuffled([question, ...alternatives])};
  });
}
