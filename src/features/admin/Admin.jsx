import React, {useEffect, useState} from 'react';
import {pageUrl} from '../../siteRoutes';
import {adminId, configured, authClient, hasStoredSession} from './session';
import './admin.css';
import Visits from './Visits';

import {loadLocales} from '../../loadLocales';
export const adminCopy = loadLocales(import.meta.glob('./locales/*.json', {eager:true, import:'default'}));

export function AccountAction({lang}) {
  const [signedIn, setSignedIn] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!configured || !hasStoredSession()) return;
    let active = true;
    let subscription;
    authClient().then(auth => {
      if (active) subscription = auth.onAuthStateChange((_, session) => setSignedIn(Boolean(session))).data.subscription;
    }).catch(() => setFailed(true));
    return () => {active = false; subscription?.unsubscribe();};
  }, []);
  async function logout() {
    try {
      const {error} = await (await authClient()).signOut({scope:'local'});
      setFailed(Boolean(error));
    } catch {setFailed(true);}
  }
  return <>{signedIn && <button onClick={logout}>{adminCopy[lang].logout}</button>}
    {failed && <span role="alert">{adminCopy[lang].error}</span>}</>;
}

export default function Admin({lang,traffic=false}) {
  const t = adminCopy[lang];
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [token,setToken] = useState('');
  useEffect(() => {
    if (!configured) return;
    let active = true;
    let subscription;
    authClient().then(auth => {
      if (active) subscription = auth.onAuthStateChange((_,session) => {
        setToken(session?.user.id === adminId ? session.access_token : '');
      }).data.subscription;
    }).catch(() => {if (active) setFailed(true);});
    return () => {active = false; subscription?.unsubscribe();};
  }, []);
  async function login(event) {
    event.preventDefault();
    if (busy || !configured) return;
    const form = new FormData(event.currentTarget);
    setFailed(false);
    setBusy(true);
    try {
      const auth = await authClient();
      const {data,error} = await auth.signInWithPassword({
        email: form.get('email').trim(), password: form.get('password')
      });
      if (error) throw error;
      if (data.user.id !== adminId) {
        await auth.signOut({scope:'local'});
        throw Error('FORBIDDEN');
      }
      location.replace(pageUrl(lang,'traffic'));
    } catch {setFailed(true);}
    finally {setBusy(false);}
  }
  if (token && traffic) return <Visits lang={lang} t={t} token={token}/>;
  if (token) return <main id="guide" className="section admin-login"><a href={pageUrl(lang,'traffic')}>{t.visits}</a></main>;
  return <main id="guide" className="section admin-login"><h1>{t.title}</h1>
    <form onSubmit={login}><label>{t.email}<input required name="email" autoComplete="username" type="email"/></label>
      <label>{t.password}<input required name="password" autoComplete="current-password" type="password"/></label>
      <button disabled={!configured || busy}>{busy ? t.pending : t.submit}</button>
      {!configured && <p>{t.unavailable}</p>}{failed && <p role="alert">{t.error}</p>}
    </form></main>;
}
