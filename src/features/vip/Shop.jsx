import React, {useState} from 'react';

// Each example describes one visible pack, not every offer of that item.
// Icon, rank, buying advice, required VIP (0 = visible at VIP 5), discount, price, payment.
const offers = [
  ['energy','S',0,0,70,180000,'oil'],
  ['build','S',0,0,60,18,'gold'],
  ['fragment','S',0,0,60,768000,'funds'],
  ['research','S',0,0,50,22500,'oil'],
  ['key','S',0,0,30,1260000,'steel'],
  ['stars','S',0,0,50,240000,'steel'],
  ['titanium','S',0,0,60,720000,'oil'],
  ['ammo','S',0,0,50,450000,'steel'],
  ['coupon','S',0,8,70],
  ['tech','S',0,7,65],
  ['card','S',0,10,60],
  ['chip','S',0,10,75],
  ['simulation','S',0,13,75],
  ['camp','S',0,12,70],
  [null,'A',2],
  ['ground','A',1,8,85],
  ['large','A',1,12,70],
  [null,'A',2],
  ['steel','A',1,0,65,175,'gold'],
  ['migration','S',1,12,85],
  ['speed','A',2,11,70],
];

export default function Shop({t,lang}) {
  const [filter,setFilter] = useState(0);
  const number = new Intl.NumberFormat(lang).format;
  return <section id="vip-shop">
    <h2 id="shop-title">{t.shop}</h2>
    <p>{t.lead}</p><p className="vip-warning">{t.warning}</p>
    <div className="vip-filters" role="group" aria-labelledby="shop-title">
      {t.filters.map((label,i)=><button key={label} type="button" aria-pressed={filter===i}
        onClick={()=>setFilter(i)}>{label}</button>)}
    </div>
    <table aria-labelledby="shop-title">
      <thead><tr>{t.columns.map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
      <tbody>{offers.map(([icon,rank,advice,vip,discount,price,payment],i)=>{
        const currency = !payment ? 3 : payment==='gold' ? 2 : 1;
        if(filter && currency!==filter) return null;
        const [item,reason] = t.purchases[i];
        return <tr key={i}>
          <th scope="row">
            {icon && <img src={import.meta.env.BASE_URL+'vip-shop/'+icon+'.png'} width="56" height="56" alt=""/>}
            <span>{number(i+1)}. {item}</span>
          </th>
          <td><b className={'vip-rank rank-'+rank}>{rank}</b></td>
          <td><strong>{t.priority[advice]}</strong>
            <small>{t.filters[currency]} {price && <bdi>{number(price)} {currency===1 && t.currency[payment]}</bdi>}</small>
            {discount && <small>{vip ? <bdi>VIP {vip}</bdi> : t.open} · <bdi dir="ltr">−{discount}%</bdi></small>}
          </td>
          <td>{reason}</td>
        </tr>;
      })}</tbody>
    </table>
  </section>;
}
