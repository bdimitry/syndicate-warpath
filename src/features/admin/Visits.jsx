import React, {useEffect,useState} from 'react';
import {apiOrigin} from '../../publication';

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

  const date = day => new Intl.DateTimeFormat(lang,{month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(day));
  const max = Math.max(1,...(days || []).map(day => day.views));
  return <main id="guide" className="section admin-login visits"><h1>{t.visits}</h1>
    <p>{t.period}</p>
    <button onClick={() => refresh(value => value + 1)}>{t.refresh}</button>
    {failed ? <p role="alert">{t.error}</p> : !days ? <p role="status">{t.pending}</p> :
      <figure><figcaption>{t.total} <strong>{days.reduce((sum,day) => sum + day.views,0).toLocaleString(lang)}</strong></figcaption>
        <ol>{days.map(day => <li key={day.date}>
          <time dateTime={day.date}>{date(day.date)}</time>
          <span className="visit-track" aria-hidden="true"><i style={{width:100 * day.views / max + '%'}}/></span>
          <b>{day.views.toLocaleString(lang)}</b>
        </li>)}</ol>
      </figure>}
  </main>;
}
