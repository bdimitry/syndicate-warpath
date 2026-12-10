import React, {useEffect,useRef,useState} from 'react';
import {apiOrigin} from '../../publication';

function Trend({days,lang,t}) {
  const ref = useRef(null);
  const fmt = new Intl.DateTimeFormat(lang,{month:'numeric',day:'numeric',timeZone:'UTC'});
  useEffect(() => {
    const canvas = ref.current;
    function draw() {
      const width = canvas.clientWidth, height = 230;
      if (!width) return;
      const scale = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * scale);
      canvas.height = height * scale;
      const ctx = canvas.getContext('2d');
      ctx.scale(scale,scale);
      ctx.direction = 'ltr';
      ctx.font = '12px sans-serif';
      const max = Math.max(4,4*Math.ceil(Math.max(...days.map(d => d.views))/4));
      const left = ctx.measureText(max.toLocaleString(lang)).width + 10;
      const x = i => left + i*(width-left-18)/Math.max(1,days.length-1);
      const y = n => 199 - n/max*185;
      for (let i=0;i<=4;i++) {
        const value = max*i/4;
        ctx.fillStyle='#514b40'; ctx.textAlign='right';
        ctx.fillText(value.toLocaleString(lang),left-5,y(value)+4);
        ctx.fillStyle='#d6cfc3'; ctx.fillRect(left,y(value),width-left-18,1);
      }
      ctx.textAlign='center'; ctx.fillStyle='#514b40';
      for (const i of [0,Math.floor(days.length/2),days.length-1])
        ctx.fillText(fmt.format(new Date(days[i].date)),x(i),223);
      for (const [key,color] of [['views','#ad3129'],['visitors','#13685e']]) {
        ctx.strokeStyle=color; ctx.fillStyle=color; ctx.lineWidth=2.5;
        ctx.setLineDash(key==='visitors'?[5,3]:[]);
        ctx.beginPath();
        days.forEach((d,i) => {
          if (d[key]==null) return;
          if (i && days[i-1][key]!=null) ctx.lineTo(x(i),y(d[key]));
          else ctx.moveTo(x(i),y(d[key]));
        });
        ctx.stroke();
        days.forEach((d,i) => {
          if (d[key]!=null) {ctx.beginPath();ctx.arc(x(i),y(d[key]),2.4,0,2*Math.PI);ctx.fill();}
        });
      }
    }
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  },[days,lang]);
  return <><p className="visit-legend"><span>{t.views}</span><span>{t.unique}</span></p>
    <canvas ref={ref} aria-hidden="true"/>
    <table><thead><tr><th>UTC</th><th>{t.views}</th><th>{t.unique}</th></tr></thead>
      <tbody>{[...days].reverse().map(d => <tr key={d.date}><th scope="row"><time dateTime={d.date}>{fmt.format(new Date(d.date))}</time></th><td>{d.views.toLocaleString(lang)}</td><td>{d.visitors?.toLocaleString(lang) ?? '—'}</td></tr>)}</tbody></table></>;
}

export default function Visits({lang,t,token}) {
  const [revision,refresh] = useState(0);
  const [days,setDays] = useState(null);
  const [failed,setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    setDays(null);
    fetch(apiOrigin + '/api/admin/visits', {
      headers:{Authorization:'Bearer ' + token}, cache:'no-store', signal:controller.signal
    }).then(response => {
      if (!response.ok) throw Error();
      return response.json();
    }).then(data => {if (!controller.signal.aborted) setDays(data);})
      .catch(() => {if (!controller.signal.aborted) setFailed(true);});
    return () => controller.abort();
  }, [token,revision]);

  return <main id="guide" className="section admin-login visits"><h1>{t.visits}</h1>
    <p>{t.period}</p>
    <button onClick={() => refresh(value => value + 1)}>{t.refresh}</button>
    {failed ? <p role="alert">{t.error}</p> : !days ? <p role="status">{t.pending}</p> :
      <figure><figcaption>{t.total} <strong>{days.reduce((sum,day) => sum + day.views,0).toLocaleString(lang)}</strong></figcaption>
        <p>{t.counting}</p>
        <Trend days={days} lang={lang} t={t}/>
      </figure>}
  </main>;
}
