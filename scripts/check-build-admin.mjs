import {chooseImage} from './choose-build-image.mjs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {randomBytes,randomUUID} from 'node:crypto';
import {readFile,readdir,realpath} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium} from 'playwright';
import {createServer} from 'vite';

// Use fresh containers for both builds and Auth. Never read saved local credentials or .env.
const fixture=JSON.parse(await readFile('backend/src/test/resources/light-tank.json','utf8'));
const jars=(await readdir('backend/target')).filter(name=>/^builds-api-.*\.jar$/.test(name));
assert.equal(jars.length,1,'Expected one API jar in backend/target after mvn -f backend/pom.xml package');
const jar=await realpath('backend/target/'+jars[0]);
const gatewayConfig=await realpath('backend/local/auth-gateway.conf');
const account={email:'tester@example.com',password:randomBytes(24).toString('hex')};
const suffix=randomUUID().slice(0,8), containers=[];
const network='syn-qa-'+suffix;
const site='http://127.0.0.1:4795';
const docker=(...args)=>execFileSync('docker',args,{encoding:'utf8',timeout:120000,
  env:{...process.env,GOTRUE_JWT_SECRET:randomBytes(32).toString('hex')}}).trim();
function start(name,...args){
  const id=docker('run','-d','--rm','--name',name+'-'+suffix,'--network',network,'--network-alias',name,...args);
  containers.push(id);return id;
}
function http(id,port){return 'http://'+docker('port',id,String(port)+'/tcp');}
async function ready(service,fn,timeout=60000){
  let error;
  const deadline=Date.now()+timeout;
  do{
    try{if(await fn())return;}catch(e){error=e;}
    await delay(500);
  }while(Date.now()<deadline);
  throw Error(service+' did not become ready within '+timeout+' ms',{cause:error});
}
function waitForHttp(service,url,status,timeout){
  return ready(service,async()=>{
    const response=await fetch(url,{signal:AbortSignal.timeout(5000)});
    await response.body?.cancel();
    return response.status===status;
  },timeout);
}
let browser,server;
docker('network','create',network);
try{
  async function database(name,init){
    const db=start(name,'-e','POSTGRES_PASSWORD=local-test','postgres:16-alpine');
    await ready(name,()=>docker('exec',db,'pg_isready','-h','127.0.0.1','-U','postgres').includes('accepting connections'));
    docker('exec',db,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-c',await readFile('backend/local/'+init,'utf8'));
  }
  await Promise.all([database('db','roles.sql'),database('auth-db','auth-db.sql')]);
  start('auth','-e','GOTRUE_API_HOST=0.0.0.0','-e','PORT=9999','-e','GOTRUE_SITE_URL='+site+'/',
    '-e','API_EXTERNAL_URL=http://gateway:8000/auth/v1','-e','GOTRUE_DB_DRIVER=postgres',
    '-e','DATABASE_URL=postgres://postgres:local-test@auth-db:5432/postgres?sslmode=disable',
    '-e','GOTRUE_JWT_SECRET','-e','GOTRUE_MAILER_AUTOCONFIRM=true','-e','GOTRUE_EXTERNAL_EMAIL_ENABLED=true',
    'supabase/gotrue:v2.177.0');
  const reader=start('rest','-p','127.0.0.1::3000','-e','PGRST_DB_URI=postgres://web_reader:local-read-only@db:5432/postgres',
    '-e','PGRST_DB_ANON_ROLE=anon','postgrest/postgrest:v13.0.7');
  const gateway=start('gateway','-p','127.0.0.1::8000','--mount',
    'type=bind,source='+gatewayConfig+',target=/etc/nginx/conf.d/default.conf,readonly','nginx:stable-alpine');
  const authUrl=http(gateway,8000);
  await waitForHttp('GoTrue',authUrl+'/auth/v1/health',200);
  const signup=await fetch(authUrl+'/auth/v1/signup',{method:'POST',
    headers:{'Content-Type':'application/json'},body:JSON.stringify(account)});
  assert.equal(signup.status,200,'Local Auth signup failed');
  const adminId=(await signup.json()).user?.id;
  assert.ok(adminId,'Missing temporary Auth user');
  const api=start('api','-p','127.0.0.1::8080','-e','DATABASE_JDBC_URL=jdbc:postgresql://db/postgres',
    '-e','DATABASE_USER=postgres','-e','DATABASE_PASSWORD=local-test','-e','SITE_URL='+site+'/',
    '-e','SUPABASE_URL=http://gateway:8000','-e','SUPABASE_PUBLISHABLE_KEY=local-publishable',
    '-e','SUPABASE_ADMIN_ID='+adminId,'--mount','type=bind,source='+jar+',target=/app/app.jar,readonly','syndicate-web-api');
  process.env.VITE_SUPABASE_URL=authUrl;
  process.env.VITE_SUPABASE_ADMIN_ID=adminId;
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY='local-publishable';
  process.env.VITE_API_URL=http(api,8080);
  await waitForHttp('Java API',process.env.VITE_API_URL+'/api/ready',204,150000);
  process.env.VITE_PUBLIC_REST_URL=http(reader,3000);
  await waitForHttp('PostgREST',process.env.VITE_PUBLIC_REST_URL+'/builds',200);
  server=await createServer({envFile:false,server:{host:'127.0.0.1',port:4795,strictPort:true,hmr:false,watch:null},logLevel:'error'});
  await server.listen();browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE});
  const page=await browser.newPage({viewport:{width:390,height:900}});
  const local=new Set([site,authUrl,process.env.VITE_API_URL,process.env.VITE_PUBLIC_REST_URL]);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.name));
  page.on('response',r=>{if(r.status()>=400&&!(r.status()===409&&r.url()===process.env.VITE_API_URL+'/api/builds'))errors.push(r.status());});
  await page.route('**/*',route=>local.has(new URL(route.request().url()).origin)?route.continue():route.abort());
  console.log('Local Auth, isolated API and PostgREST ready.');
  await page.goto(site+'/ru/builds/');
  async function submitBuild(nickname,official=false){
    if(official)await page.goto(site+'/ru/recommendations/');
    await page.getByRole('link',{name:official?'Конструктор рекомендуемых сборок':'Создать сборку',exact:true}).click();
    const form=page.locator('.build-form');
    await form.getByRole('combobox',{name:'Тип подразделения',exact:true}).selectOption(fixture.unit);
    for(const [key,label] of [['commander','Командующий'],['adjutant','Адъютант']]){
      const role=form.getByRole('group',{name:label,exact:true});
      await chooseImage(role,'Офицер',fixture[key].officer);
      await chooseImage(role,'Снаряжение',official && key==='commander'?'sheriff-shotgun':fixture[key].item);
      for(let i=0;i<2;i++)await chooseImage(role,'Дополнительные навыки '+(i+1),fixture[key].skills[i]);
    }
    await form.getByLabel('Ник (необязательно)').fill(nickname);
    const endpoint=process.env.VITE_API_URL+(official?'/api/admin/builds':'/api/builds');
    const response=page.waitForResponse(r=>r.url()===endpoint&&r.request().method()==='POST');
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
  console.log('Published community build and opened duplicate link.');
  await page.goto(site+'/ru/admin/');
  await page.locator('[name=email]').fill(account.email);await page.locator('[name=password]').fill(account.password);
  await page.getByRole('button',{name:'Войти',exact:true}).click();
  await page.locator('.admin-menu').waitFor();
  await page.reload();await page.locator('.admin-menu').waitFor();
  assert.equal(await page.locator('.admin-menu nav a').count(),3);
  await page.locator('.admin-menu a[href$="/skill-analogs/"]').click();
  const fields=page.locator('.analog-fields');
  const empty=page.getByText('Пока нет связанных навыков',{exact:true});
  const pair=page.locator('.analog-pairs li');
  const link=fields.getByRole('button',{name:'Связать навыки',exact:true});
  const [first,second]=[...fixture.commander.skills].sort();
  async function changePair(button,method,a,b){
    const endpoint=process.env.VITE_API_URL+'/api/admin/skill-analogs/'+a+'/'+b;
    const response=page.waitForResponse(r=>r.url()===endpoint&&r.request().method()===method);
    await button.click();
    assert.equal((await response).status(),204);
  }
  await empty.waitFor();
  // Choose in reverse order to verify normalization when the pair is read back.
  await chooseImage(fields,'Первый навык',second);
  assert.ok(await link.isDisabled());
  await chooseImage(fields,'Аналоги',first);
  const choices=fields.locator('dialog[open] [data-choice][aria-pressed=false]');
  const extras=await choices.evaluateAll(nodes=>nodes.slice(0,5).map(n=>n.dataset.choice));
  for(const id of extras)await fields.locator('[data-choice="'+id+'"]:visible').click();
  assert.equal(await fields.locator('dialog[open] [aria-pressed=true]').count(),6);
  for(const id of extras)await fields.locator('[data-choice="'+id+'"]:visible').click();
  await page.keyboard.press('Escape');
  const labels=[await fields.locator('.picker-slot strong').first().innerText(),(await fields.locator('.analog-selected span').innerText()).trim()];
  await changePair(link,'PUT',second,first);
  await pair.waitFor();
  await page.reload();
  await pair.waitFor();
  assert.deepEqual((await pair.locator('span').allTextContents()).map(s=>s.trim()),labels.reverse());
  await chooseImage(fields,'Первый навык',first);
  await fields.locator('.picker-slot').filter({hasText:'Аналоги'}).click();
  const dialog=fields.locator('dialog[open]');
  await dialog.locator('[data-choice]').first().waitFor();
  for(const id of [first,second])assert.equal(await dialog.locator('[data-choice="'+id+'"]').count(),0);
  await page.keyboard.press('Escape');
  await changePair(pair.getByRole('button',{name:'Удалить пару'}),'DELETE',first,second);
  await empty.waitFor();
  await page.reload();
  await empty.waitFor();
  assert.equal(await pair.count(),0);
  console.log('Verified skill pair creation, persistence, duplicate filtering and deletion.');
  await page.goto(site+'/ru/builds/?id='+playerId);
  await page.locator('.pair-management summary').click();
  await page.getByRole('button',{name:'Одобрить',exact:true}).click();await page.getByRole('button',{name:'Снять одобрение'}).waitFor();
  await page.getByRole('button',{name:'Изменить задачи'}).click();
  const tasks=page.locator('.published-build form');
  await tasks.getByLabel('Основная задача').selectOption('siege');await tasks.getByLabel('Гарнизон').check();
  await tasks.getByRole('button',{name:'Сохранить'}).click();
  for(const tag of ['Осада','Гарнизон'])await page.locator('.pair-meta').filter({hasText:tag}).waitFor();
  await page.goto(site+'/ru/builds/');
  await page.locator('.published-build').waitFor();assert.equal(await page.locator('.published-build').count(),1);
  await page.locator('.filters-toggle').click();
  await page.getByLabel('Только одобренные').check();
  await page.getByRole('combobox',{name:'Задача',exact:true}).selectOption('garrison');
  await chooseImage(page.locator('.build-filters'),'Офицер','lady-shadow');
  await page.getByRole('combobox',{name:'Категория',exact:true}).selectOption('P2W');await page.getByText('Сборок не найдено').waitFor();
  await page.getByRole('combobox',{name:'Категория',exact:true}).selectOption('F2P');await page.locator('.published-build').waitFor();
  await page.locator('.pair-management summary').click();
  await page.getByRole('button',{name:'Снять одобрение'}).click();await page.getByText('Сборок не найдено').waitFor();
  console.log('Verified login, persisted session, tasks, filters, approval and withdrawal.');
  const officialId=await submitBuild('Автор',true);
  const officialCard=page.locator('#build-'+officialId);
  await page.goto(site+'/ru/builds/?id='+officialId);await page.waitForURL('**/tanks/#build-'+officialId);
  await officialCard.locator('.pair-management summary').click();
  await officialCard.getByRole('button',{name:'Отметить устаревшей'}).click();
  await officialCard.getByRole('button',{name:'Вернуть в рекомендации'}).waitFor();
  await page.goto(site+'/ru/builds/?id='+officialId);
  await officialCard.locator('.pair-management summary').click();
  await officialCard.getByText('Устаревшая рекомендуемая сборка',{exact:false}).first().waitFor();
  await officialCard.getByRole('button',{name:'Вернуть в рекомендации'}).click();await page.waitForURL('**/tanks/#build-'+officialId);
  await officialCard.locator('.pair-management summary').click();
  await officialCard.getByRole('button',{name:'Отметить устаревшей'}).waitFor();
  console.log('Verified official build, archive, restoration and direct link.');
  const group=page.locator('#pair-light-f2p-haymaker-lady-shadow');
  const variant=group.locator('.build-variant-select select');
  assert.equal(await variant.inputValue(),officialId);
  await page.goto(site+'/ru/recommendations/');
  await page.locator('#guide-builds > details > summary').first().click();
  await variant.selectOption(officialId);
  await officialCard.getByText('Автор',{exact:true}).waitFor();
  await variant.selectOption({index:0});
  await officialCard.waitFor({state:'detached'});
  await variant.selectOption(officialId);
  await officialCard.waitFor();
  console.log('Verified selection of a grouped official build in the recommendations library.');
  await page.goto(site+'/ru/traffic/');
  await page.locator('.visits tbody tr').first().waitFor({state:'attached'});
  assert.equal(await page.locator('.visits tbody tr').count(),30);
  await page.goto(site+'/ru/builds/?id='+officialId);await page.waitForURL('**/tanks/#build-'+officialId);
  await officialCard.locator('.pair-management summary').click();
  await officialCard.getByRole('button',{name:'Отметить устаревшей'}).waitFor();
  await page.locator('footer button').click();await page.locator('footer button').waitFor({state:'detached'});
  await officialCard.getByRole('button',{name:'Отметить устаревшей'}).waitFor({state:'detached'});
  const rows=await (await fetch(process.env.VITE_PUBLIC_REST_URL+'/builds')).json();
  assert.equal(rows.length,2);assert.equal(rows.find(r=>r.id===playerId).data.nickname,'Игрок');
  assert.equal(rows.find(r=>r.id===officialId).data.status,'official');
  assert.equal(await page.getByRole('button',{name:'Удалить сборку'}).count(),0);
  await page.goto(site+'/ru/admin/');
  await page.locator('[name=email]').fill(account.email);await page.locator('[name=password]').fill(account.password);
  await page.getByRole('button',{name:'Войти',exact:true}).click();
  await page.locator('.admin-menu').waitFor();
  await page.goto(site+'/ru/tanks/#build-'+officialId);
  await officialCard.locator('.pair-management summary').click();
  const remove=officialCard.getByRole('button',{name:'Удалить сборку'});
  page.once('dialog',dialog=>dialog.dismiss());
  await remove.click();
  assert.equal(await variant.inputValue(),officialId);
  page.once('dialog',dialog=>dialog.accept());
  const deleted=page.waitForResponse(r=>r.url()===process.env.VITE_API_URL+'/api/admin/builds/'+officialId&&r.request().method()==='DELETE');
  await remove.click();
  assert.equal((await deleted).status(),204);
  await officialCard.waitFor({state:'detached'});
  await group.locator('.build-pair-title').waitFor();
  assert.equal(await group.locator('option[value="'+officialId+'"]').count(),0);
  assert.deepEqual(await (await fetch(process.env.VITE_PUBLIC_REST_URL+'/builds')).json(),rows.filter(r=>r.id===playerId));
  console.log('Verified cancellation and deletion of only the selected publication, preserving the guide and community build.');
  assert.deepEqual(errors,[]);
  console.log('Passed publication, duplicate, local Auth, filters, tasks, four status transitions, private visits and logout.');
}finally{
  await Promise.allSettled([browser?.close(),server?.close()]);
  for(const id of containers.reverse()){
    try{docker('stop','--time','3',id);}catch{process.exitCode=1;}
  }
  docker('network','rm',network);
}
