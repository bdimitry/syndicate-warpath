import {randomBytes,createHmac} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {resolve} from 'node:path';

const dir=resolve('.work/local-auth');
await mkdir(dir,{recursive:true});
const configFile=resolve(dir,'account.local');
let account;
try { account=JSON.parse(await readFile(configFile,'utf8')); }
catch(e){
  if(e.code!=='ENOENT')throw e;
  account={email:'admin@syndicate.local',password:randomBytes(24).toString('base64url')};
  await writeFile(configFile,JSON.stringify(account,null,2)+'\n',{flag:'wx',mode:0o600});
}
const secretFile=resolve(dir,'signing-key.local');
let secret;
try {secret=await readFile(secretFile,'utf8');}
catch(e){
  if(e.code!=='ENOENT')throw e;
  secret=account.secret || randomBytes(48).toString('hex');
  await writeFile(secretFile,secret,{flag:'wx',mode:0o600});
}
if(account.secret){
  delete account.secret;
  await writeFile(configFile,JSON.stringify(account,null,2)+'\n',{mode:0o600});
}
const env={...process.env,LOCAL_AUTH_SECRET:secret};
const compose=spawnSync('docker',['compose','-p','syndicate-web','--profile','auth','up','-d','db','rest','api','auth-gateway'],{env,stdio:'inherit'});
if(compose.status!==0)process.exit(compose.status??1);
const url='http://127.0.0.1:4789/auth/v1';
let ready=false;
for(let i=0;i<60;i++){
  try{if((await fetch(url+'/health')).ok){ready=true;break;}}catch{}
  await delay(1000);
}
if(!ready)throw Error('Local Supabase Auth did not become ready');
const enc=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
const unsigned=enc({alg:'HS256',typ:'JWT'})+'.'+enc({role:'service_role',exp:Math.floor(Date.now()/1000)+120});
const token=unsigned+'.'+createHmac('sha256',secret).update(unsigned).digest('base64url');
const headers={Authorization:'Bearer '+token,'Content-Type':'application/json'};
const id='7bb7c8f0-e5d6-4e7c-9af5-faae6a35a891';
const check=await fetch(url+'/admin/users/'+id,{headers});
if(check.status===404){
  const created=await fetch(url+'/admin/users',{method:'POST',headers,body:JSON.stringify({id,email:account.email,password:account.password,email_confirm:true})});
  if(!created.ok)throw Error('Local account creation failed: '+created.status);
} else if(!check.ok){throw Error('Local account lookup failed: '+check.status);}
const login=await fetch(url+'/token?grant_type=password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:account.email,password:account.password})});
if(!login.ok || (await login.json()).user.id!==id)throw Error('Local administrator could not sign in');
console.log('Локальный вход проверен. Данные учётной записи находятся в '+configFile);
