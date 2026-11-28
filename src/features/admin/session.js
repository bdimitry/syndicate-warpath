const local = typeof location !== 'undefined' && ['localhost','127.0.0.1'].includes(location.hostname) && !import.meta.env.VITE_SUPABASE_URL;
const url = import.meta.env.VITE_SUPABASE_URL || (local ? 'http://127.0.0.1:4789' : '');
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || (local ? 'local-publishable' : '');
export const adminId = import.meta.env.VITE_SUPABASE_ADMIN_ID || (local ? '7bb7c8f0-e5d6-4e7c-9af5-faae6a35a891' : '');
export const configured = Boolean(url && key);
const storageKey = 'syndicate-admin-session';
let client;

export function hasStoredSession() {
  try { return Boolean(localStorage.getItem(storageKey)); }
  catch { return false; }
}

export function authClient() {
  client ??= import('@supabase/supabase-js').then(({createClient}) =>
    createClient(url, key, {auth: {storageKey, detectSessionInUrl: false}}).auth);
  return client;
}
