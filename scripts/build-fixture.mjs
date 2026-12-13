import assert from 'node:assert/strict';
import {preview} from 'vite';

const loopback = url => ['localhost','127.0.0.1','[::1]'].includes(url.hostname);

export async function startBuildSite(isolated) {
  if (!isolated) {
    const base=new URL(process.env.TEST_SITE_URL || 'http://127.0.0.1:4782/syndicate-warpath/');
    assert(loopback(base),'Build publication tests require a local test site');
    return {base};
  }
  const server=await preview({preview:{host:'127.0.0.1',port:0,open:false}});
  const base=new URL(server.config.base,'http://127.0.0.1:'+server.httpServer.address().port);
  return {base,server};
}

// The isolated mode exercises the UI contract. It never sends a publication to the backend.
export async function interceptBuildApi(page,base,isolated) {
  const published=[],unexpected=[],reads=[];
  const id='00000000-0000-4000-8000-000000000001';
  await page.route('**/*',route=>{
    const request=route.request(), url=new URL(request.url()), path=url.pathname;
    const method=request.method();
    if (!isolated) return loopback(url)?route.continue():route.abort();
    const reply=(json,status=200)=>route.fulfill({status,json});
    if (path.endsWith('/api/builds') && method==='POST') {
      published.push(request.postDataJSON());
      return published.length===1?reply({id},201):reply({id,code:'DUPLICATE_BUILD'},409);
    }
    if (path.endsWith('/api/visits') || path.endsWith('/api/ready')) return reply({});
    if (method==='GET' && /\/(skill_analogs|archived_guide_variants)$/.test(path)) return reply([]);
    if (method==='GET' && path.endsWith('/builds')) {
      const target=url.searchParams.get('id');
      if (target) reads.push(target);
      return reply(target==='eq.'+id && published.length?[{id,data:{...published[0],tier:'F2P',status:'community'}}]:[]);
    }
    if (url.origin===base.origin && ['GET','HEAD'].includes(method)) return route.continue();
    unexpected.push(method+' '+path);
    return route.abort();
  });
  return {published,unexpected,reads,id};
}
