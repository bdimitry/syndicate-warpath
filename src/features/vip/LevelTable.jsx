import React, {useState} from 'react';
import records from './levels.json';

// VipLevel points are cumulative. BuffInstance values replace the previous
// value for the same Buff key. Drop_timer supplies the two chest variants.
export const levels = records.reduce((rows,entry,index)=>{
  const all = {...rows.at(-1)?.all,...entry.changes};
  rows.push({...entry,all,label:index===26 ? 'SVIP' : 'VIP '+index});
  return rows;
},[]);

export default function LevelTable({t,lang}) {
  const [full,setFull] = useState(false);
  const [navy,setNavy] = useState(false);
  const number = new Intl.NumberFormat(lang).format;
  const mode = full ? t.allBonuses : t.changes;
  return <section id="vip-levels">
    <h2 id="vip-heading">{t.levels}</h2>
    <p>{t.note}</p>
    <div className="level-options">
      <label><input type="checkbox" checked={full} onChange={e=>setFull(e.target.checked)}/>{t.allBonuses}</label>
      <label><input type="checkbox" checked={navy} onChange={e=>setNavy(e.target.checked)}/>{t.navalChest}</label>
    </div>
    <table aria-labelledby="vip-heading">
      <thead><tr><th scope="col">VIP</th><th scope="col">{t.total}</th><th scope="col">{t.gap}</th><th scope="col">{mode}</th></tr></thead>
      <tbody>{levels.map((level,i)=>{
        const next=levels[i+1];
        return <tr key={level.label} id={'vip-level-'+i}>
          <th scope="row"><bdi>{level.label}</bdi></th>
          <td>{number(level.points)}</td>
          <td>{next ? number(next.points-level.points) : '—'}</td>
          <td>
            {Object.entries(full ? level.all : level.changes).map(([key,value])=>
              <div key={key}>{t.bonus[key]} {value!=='' && <bdi dir="ltr">{typeof value==='number' ? number(value) : '+'+value}</bdi>}</div>)}
            <details>
              <summary>{t.dailyChest} · <bdi>{level.label}</bdi></summary>
              {Object.entries(navy ? level.navy : level.chest).map(([key,count])=>
                <div key={key}>{t.bonus[key]} <bdi dir="ltr">× {number(count)}</bdi></div>)}
              {!next && <p>{t.caveat}</p>}
            </details>
          </td>
        </tr>;
      })}</tbody>
    </table>
  </section>;
}
