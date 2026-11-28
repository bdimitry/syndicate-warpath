import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

// An isolated database and API keep the browser test independent of saved local builds.
const fixture=JSON.parse(await readFile('backend/src/test/resources/light-tank.json','utf8'));
const account=JSON.parse(await readFile('.work/local-auth/account.local','utf8'));
const suffix=randomUUID().slice(0,8), containers=[];
const site='http://127.0.0.1:4795';
const docker=(...args)=>execFileSync('docker',args,{encoding:'utf8',timeout:120000}).trim();
function start(name,...args){
  const id=docker('run','-d','--rm','--name',name,'--network','syndicate-web_default',...args);
  containers.push(id);return id;
}
function http(id,port){return 'http://'+docker('port',id,String(port)+'/tcp');}
async function ready(fn){
  let error;
  for(let i=0;i<90;i++){try{if(await fn())return;}catch(e){error=e;}await delay(500);}
  throw Error('Service did not become ready',{cause:error});
}
let browser,server;
try{
  const db='syn-qa-'+suffix;
  start(db,'-e','POSTGRES_PASSWORD=local-test','postgres:16-alpine');
  await ready(()=>docker('exec',db,'pg_isready','-U','postgres').includes('accepting connections'));
  docker('exec',db,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-c',await readFile('backend/local/roles.sql','utf8'));
  const api=start('syn-api-'+suffix,'-p','127.0.0.1::8080','-e','DATABASE_JDBC_URL=jdbc:postgresql://'+db+'/postgres',
    '-e','DATABASE_USER=postgres','-e','DATABASE_PASSWORD=local-test','-e','SITE_URL='+site+'/',
    '-e','SUPABASE_URL=http://auth-gateway:8000','-e','SUPABASE_PUBLISHABLE_KEY=local-publishable',
    '-e','SUPABASE_ADMIN_ID=7bb7c8f0-e5d6-4e7c-9af5-faae6a35a891','syndicate-web-api');
  process.env.VITE_API_URL=http(api,8080);
  await ready(async()=>{const r=await fetch(process.env.VITE_API_URL+'/api/builds',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});return r.status===422;});
  const reader=start('syn-rest-'+suffix,'-p','127.0.0.1::3000','-e','PGRST_DB_URI=postgres://web_reader:local-read-only@'+db+':5432/postgres',
    '-e','PGRST_DB_ANON_ROLE=anon','postgrest/postgrest:v13.0.7');
  process.env.VITE_PUBLIC_REST_URL=http(reader,3000);
  await ready(async()=> (await fetch(process.env.VITE_PUBLIC_REST_URL+'/builds')).ok);
  server=await createServer({server:{host:'127.0.0.1',port:4795,strictPort:true},logLevel:'error'});
  await server.listen();browser=await chromium.launch();
  const page=await browser.newPage({viewport:{width:390,height:900}});
  await page.goto(site+'/ru/builds/');
  async function submitBuild(nickname,official=false){
    await page.getByRole('button',{name:'Создать сборку',exact:true}).click();
    const form=page.locator('.build-form');
    await form.getByRole('combobox',{name:'Тип подразделения',exact:true}).selectOption(fixture.unit);
    for(const [key,label] of [['commander','Командующий'],['adjutant','Адъютант']]){
      const role=form.getByRole('group',{name:label,exact:true});
      await role.getByRole('combobox',{name:'Офицер',exact:true}).selectOption(fixture[key].officer);
      await role.getByLabel('Снаряжение').selectOption(official && key==='commander'?'sheriff-shotgun':fixture[key].item);
      for(let i=0;i<2;i++)await role.getByLabel('Дополнительные навыки '+(i+1)).selectOption(fixture[key].skills[i]);
    }
    await form.getByLabel('Ник (необязательно)').fill(nickname);
    if(official)await form.getByLabel('Опубликовать как официальную').check();
    const response=page.waitForResponse(r=>r.url().startsWith(process.env.VITE_API_URL+'/api/')&&r.request().method()==='POST');
    await form.getByRole('button',{name:'Опубликовать',exact:true}).click();
    const res=await response;assert.equal(res.status(),201);
    await form.getByText('Сборка опубликована',{exact:true}).waitFor();
    return (await res.json()).id;
  }
  const playerId=await submitBuild('Игрок');
  await page.locator('.build-form').getByRole('button',{name:'Опубликовать',exact:true}).click();
  await page.getByText('Такая сборка уже есть',{exact:true}).waitFor();
  await page.locator('.build-form').getByRole('link',{name:'Открыть сборку'}).click();
  assert(new URL(page.url()).searchParams.get('id')===playerId);
  await page.locator('.published-build').waitFor();assert.equal(await page.getByRole('button',{name:'Одобрить',exact:true}).count(),0);
  await page.goto(site+'/ru/admin/');
  await page.locator('[name=email]').fill(account.email);await page.locator('[name=password]').fill(account.password);
  await page.getByRole('button',{name:'Войти',exact:true}).click();await page.waitForURL(site+'/ru/');
  await page.reload();await page.locator('footer button').waitFor();
  await page.goto(site+'/ru/builds/?id='+playerId);
  await page.getByRole('button',{name:'Одобрить',exact:true}).click();await page.getByRole('button',{name:'Снять одобрение'}).waitFor();
  await page.getByRole('button',{name:'Изменить задачи'}).click();
  const tasks=page.locator('.published-build form');
  await tasks.getByLabel('Основная задача').selectOption('siege');await tasks.getByLabel('Гарнизон').check();
  await tasks.getByRole('button',{name:'Сохранить'}).click();await page.getByText('Осада · Гарнизон',{exact:true}).waitFor();
  await page.goto(site+'/ru/recommendations/');
  await page.locator('.published-build').waitFor();assert.equal(await page.locator('.published-build').count(),1);
  await page.getByRole('combobox',{name:'Задача',exact:true}).selectOption('garrison');
  await page.getByRole('combobox',{name:'Офицер',exact:true}).selectOption('lady-shadow');
  await page.getByRole('combobox',{name:'Категория',exact:true}).selectOption('P2W');await page.getByText('Сборок не найдено').waitFor();
  await page.getByRole('combobox',{name:'Категория',exact:true}).selectOption('F2P');await page.locator('.published-build').waitFor();
  await page.getByRole('button',{name:'Снять одобрение'}).click();await page.getByText('Сборок не найдено').waitFor();
  const officialId=await submitBuild('Автор',true);
  await page.goto(site+'/ru/builds/?id='+officialId);await page.waitForURL('**/recommendations/?id='+officialId);
  await page.getByRole('button',{name:'Отметить устаревшей'}).click();await page.waitForURL('**/builds/?id='+officialId);
  await page.getByText('Устаревшая рекомендуемая сборка',{exact:false}).first().waitFor();
  await page.getByRole('button',{name:'Вернуть в рекомендации'}).click();await page.waitForURL('**/recommendations/?id='+officialId);
  await page.locator('footer button').click();await page.locator('footer button').waitFor({state:'detached'});
  assert.equal(await page.getByRole('button',{name:'Отметить устаревшей'}).count(),0);
  const rows=await (await fetch(process.env.VITE_PUBLIC_REST_URL+'/builds')).json();
  assert.equal(rows.length,2);assert.equal(rows.find(r=>r.id===playerId).data.nickname,'Игрок');
  assert.equal(rows.find(r=>r.id===officialId).data.status,'official');
  console.log('Passed real browser publication, duplicate, shared sign-in, independent filters, tasks, four status transitions and logout.');
}finally{
  await browser?.close();await server?.close();
  for(const id of containers.reverse())docker('stop',id);
}
