const local=typeof location!=='undefined'&&['localhost','127.0.0.1'].includes(location.hostname);
export const apiOrigin=import.meta.env.VITE_API_URL || (local?'http://127.0.0.1:4786':'');
const prefix='syndicate-pending-publication:';
const sending=new Map();

async function deliver(key,body){
  const response=await fetch(apiOrigin+'/api/builds',{
    method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true
  });
  const data=await response.json();
  const duplicate=response.status===409&&data.code==='DUPLICATE_BUILD';
  if(response.ok||duplicate||[400,401,403,413,422].includes(response.status)){
    try{localStorage.removeItem(key);}catch{}
  }
  if(!response.ok&&!duplicate)throw Error(data.field||String(response.status));
  return data;
}

function send(key,body){
  if(!sending.has(key))sending.set(key,deliver(key,body).finally(()=>sending.delete(key)));
  return sending.get(key);
}

export function publish(document){
  const key=prefix+crypto.randomUUID(),body=JSON.stringify(document);
  try{localStorage.setItem(key,body);}catch{}
  return send(key,body);
}

export function startApi(){
  if(!apiOrigin)return;
  fetch(apiOrigin+'/api/ready',{cache:'no-store'}).catch(()=>{});
  async function retry(){
    try{
      for(const key of Object.keys(localStorage).filter(k=>k.startsWith(prefix))){
        const body=localStorage.getItem(key);
        if(body)await send(key,body).catch(()=>{});
      }
    }catch{}
  }
  void retry();
  window.addEventListener('online',retry);
}
