import React, {useState} from 'react';
import offers from './offers.json';

// The spreadsheet's shortlist has its own order, independent of item rank.
const topTen = [16,57,9,6,20,61,50,53,51,10].map(id=>offers.find(o=>o.id===id));
const paymentGroup = o => !o.currency ? 3 : o.currency==='gold' ? 2 : 1;

export default function Shop({t,lang}) {
  const [filter,setFilter] = useState(0);
  const [query,setQuery] = useState('');
  const number = new Intl.NumberFormat(lang).format;
  const search = query.trim().toLocaleLowerCase(lang);
  const rows = (filter===4 ? topTen : offers).filter(o=>{
    if (filter>0 && filter<4 && paymentGroup(o)!==filter) return false;
    return t.purchases[o.id-1][0].toLocaleLowerCase(lang).includes(search);
  });
  return <section id="vip-shop">
    <h2 id="shop-title">{t.shop}</h2>
    <p>{t.lead}</p><p className="vip-warning">{t.warning}</p>
    <div className="vip-filters" role="group" aria-labelledby="shop-title">
      {[...t.filters,t.top].map((label,i)=><button key={label} type="button" aria-pressed={filter===i}
        onClick={()=>{setFilter(i); setQuery('')}}>{label}</button>)}
    </div>
    <div className="vip-search">
      <input type="search" value={query} placeholder={t.search} aria-label={t.search}
        onChange={event=>setQuery(event.target.value)}/>
      <output>{number(rows.length)} / {number(filter===4 ? topTen.length : offers.length)}</output>
    </div>
    <table aria-labelledby="shop-title">
      <thead><tr>{t.columns.map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
      <tbody>{rows.map(o=>{
        const {id,icon,rank,qty,discount,price,currency,required,stock}=o;
        const [item,reason] = t.purchases[id-1];
        const payment = t.currency[currency];
        return <tr key={id}>
          <th scope="row">
            {icon && <img src={import.meta.env.BASE_URL+'vip-shop/'+icon+'.png'} width="56" height="56" alt=""/>}
            <span>{number(filter===4 ? topTen.indexOf(o)+1 : id)}. {item}
              {qty>1 && <> <bdi>× {number(qty)}</bdi></>}
              {discount && <> <bdi dir="ltr">−{discount}%</bdi></>}
            </span>
          </th>
          <td><b className={'vip-rank rank-'+rank}>{rank}</b></td>
          <td><strong>{t.priority[o.advice]}</strong>
            <small>{price ? t.price : t.unknown} · {price && number(price)} {payment || t.filters[3]}</small>
            {qty>1 && price && <small>{t.unit} · {number(price/qty)} {payment}</small>}
            {stock && <small>{t.stock} · {number(stock)}</small>}
            {price && <small>{t.seen} 5</small>}
            {required && <small>{t.required} {required}</small>}
          </td>
          <td>{reason}</td>
        </tr>;
      })}</tbody>
    </table>
    <p className="vip-sources">
      <a href="https://www.afuns.cc/d/file/p/2022/05-24/d7093c355fdb338c970fe6d461e6f1d6.jpg">VIP 11 · AFUNS</a>
      <a href="https://flaviogaming.com/level-15-vip-store-warpath/">VIP 15 · Flavio Gaming</a>
      <a href="https://www.youtube.com/watch?v=ba1abah6wqY">Emanuel Medrea</a>
    </p>
  </section>;
}

