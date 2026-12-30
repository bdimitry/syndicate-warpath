import React, {useState} from 'react';
import offers from './offers.json';

// Use client goods IDs so the shortlist survives catalog reordering.
const topTen = [4068,4089,4073,4062,4077,4247,4294,4087,4085,4070]
  .map(id=>offers.find(o=>o.gid===id));
const vip = offers.filter(o=>o.currency!=='svip');
const svip = offers.filter(o=>o.currency==='svip');
const levels = [...new Set(vip.map(o=>o.required))].sort((a,b)=>a-b);

function requirement(t,gate) {
  if(typeof gate==='number') return [t.age,gate,t.days,gate===180 && t.apex].filter(Boolean).join(' ');
  if(gate==='tactics') return t.modern+' 8 · '+t.tactics;
  if(gate==='modern') return t.modern+' 8';
  return t[gate];
}

export default function Shop({t,lang}) {
  const [filter,setFilter] = useState(0);
  const [level,setLevel] = useState(0);
  const [query,setQuery] = useState('');
  const number = new Intl.NumberFormat(lang).format;
  const unit = new Intl.NumberFormat(lang,{maximumSignificantDigits:6}).format;
  const search = query.trim().toLocaleLowerCase(lang);
  const catalog = filter===4 ? topTen : filter===3 ? svip : vip;
  const rows = catalog.filter(o=>{
    if(filter===1 && o.currency==='gold') return false;
    if(filter===2 && o.currency!=='gold') return false;
    if(level && level!==o.required) return false;
    return t.purchases[o.id-1][0].toLocaleLowerCase(lang).includes(search);
  });
  return <section id="vip-shop">
    <h2 id="shop-title">{t.shop}</h2>
    <p>{t.lead}</p>
    <div className="vip-filters" role="group" aria-labelledby="shop-title">
      {[...t.filters,t.top].map((label,i)=><button key={label} type="button" aria-pressed={filter===i}
        onClick={()=>{setFilter(i); setQuery(''); setLevel(0)}}>{label}{i===3 && ' · '+number(svip.length)}</button>)}
    </div>
    <div className="vip-search">
      <input type="search" value={query} placeholder={t.search} aria-label={t.search}
        onChange={event=>setQuery(event.target.value)}/>
      {filter<3 && <label>{t.level} <select value={level} onChange={e=>setLevel(Number(e.target.value))}>
        <option value={0}>{t.all}</option>
        {levels.map(n=><option key={n} value={n}>VIP {n}</option>)}
      </select></label>}
      <output>{number(rows.length)} / {number(catalog.length)}</output>
    </div>
    <table aria-labelledby="shop-title">
      <thead><tr>{t.columns.map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
      <tbody>{rows.map(o=>{
        const {id,icon,rank,qty,discount,price,currency,required,limit,condition}=o;
        const [item,reason] = t.purchases[id-1];
        const payment = t.currency[currency];
        return <tr key={o.gid} data-goods={o.gid}>
          <th scope="row">
            <img src={import.meta.env.BASE_URL+'vip-shop/'+icon+'.png'} width="56" height="56" alt=""/>
            <span>{number(catalog.indexOf(o)+1)}. {item}
              {qty>1 && <> <bdi>× {number(qty)}</bdi></>}
              {discount>0 && <> <bdi dir="ltr">−{discount}%</bdi></>}
            </span>
          </th>
          <td>{rank ? <b className={'vip-rank rank-'+rank}>{rank}</b> : '—'}</td>
          <td><strong>{t.priority[o.advice]}</strong>
            <small>{currency==='svip' ? 'SVIP' : t.required+' '+required}</small>
            <small>{t.price} · {number(price)} {payment}</small>
            {qty>1 && <small>{t.unit} · {unit(price/qty)} {payment}</small>}
            <small>{currency==='svip' ? t.month : t.week} · {number(limit)}</small>
            {condition && <small>{t.condition} · {requirement(t,condition)}</small>}
          </td>
          <td>{reason}</td>
        </tr>;
      })}</tbody>
    </table>
  </section>;
}
