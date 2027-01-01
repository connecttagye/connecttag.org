import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {onRequest} from '../functions/[[path]].js';
import {telecomPaths} from './seo-telecom.mjs';

const root = new URL('../', import.meta.url);
const load = path => readFileSync(new URL(path.replace(/^\//,''),root),'utf8');
const origin='https://connecttag.org';
const request = async (path, {method='GET',country}={}) => {
  const req = new Request(origin + path,{method});
  Object.defineProperty(req,'cf',{value:{country}});
  return onRequest({request:req,
    env:{ASSETS:{fetch: async asset=>new Response(load(new URL(asset.url).pathname+'.html'),
      {headers:{'content-type':'text/html','etag':'old','content-length':'2'}})}},
    next:()=>new Response('static',{headers:{'content-type':'text/html'}})
  });
};

test('Public sitemap contains only stable routes, with parseable structured data and icons',async()=>{
  const urls=Array.from(load('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g),m=>m[1].replaceAll('&amp;','&'));
  assert.equal(urls.length,new Set(urls).size);
  const titles=new Set(),descriptions=new Set(),expected=new Set(telecomPaths());
  for(const url of urls) {
    const {pathname,search}=new URL(url);
    assert.ok(url.startsWith(origin+'/'));
    assert.ok(!['/404','/offline','/company/support/order'].includes(pathname));
    const route=pathname+search;
    if(search)assert.ok(expected.delete(route),route);
    const html=search?await (await request(route)).text():load(pathname+(pathname.endsWith('/')?'index.html':'.html'));
    assert.equal(html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/i)?.[1],url,url);
    assert.ok(!/<meta[^>]*name="robots"[^>]*noindex/i.test(html),url);
    const markup=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<!--[\s\S]*?-->/gi,'');
    assert.equal((markup.match(/<h1\b/gi)||[]).length,1,url);
    assert.match(html,/<link[^>]+rel="icon"/i);
    assert.doesNotMatch(html,/<script[^>]+src="[^"]*(?:googletagmanager|adsbygoogle)/i);
    if (/^\/(?:tools|store|company\/projects\/apps)\//.test(pathname)) assert.doesNotMatch(html,/name="ct-editorial-ads"/);
    for (const m of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) JSON.parse(m[1]);
    const title=html.match(/<title>([\s\S]+?)<\/title>/i)?.[1];
    const desc=html.match(/<meta\b[^>]*name="description"[^>]*content="([^"]+)"/i)?.[1];
    assert.ok(title && !titles.has(title),url);
    assert.ok(desc && !descriptions.has(desc),url);
    titles.add(title); descriptions.add(desc);
  }
  assert.equal(expected.size,0);
});

test('Known detail routes render consistently and missing identifiers are handled on the server',async()=>{
  const path='/tools/telecom/modems/details';
  assert.equal((await request(path)).status,301);
  const missing=await request(path+'?slug=missing-test-item');
  assert.equal(missing.status,404);
  assert.match(missing.headers.get('X-Robots-Tag'),/noindex/);
  const [url]=telecomPaths();
  const head=await request(url,{method:'HEAD'});
  assert.equal(head.status,200);
  assert.equal(head.body,null);
  assert.equal(head.headers.get('etag'),null);
  assert.equal(head.headers.get('content-length'),null);
  assert.equal(await (await request('/api/card',{method:'POST'})).text(),'static');
  assert.match((await request('/tools/web/site-checker/?url=')).headers.get('X-Robots-Tag'),/noindex/);
  assert.match(load('company/support/order.html'),/name="robots" content="noindex/);
});

test('Optional services stay off in CMP regions and when the country is unknown',async()=>{
  for(const country of ['DE','FR','IS','NO','GB','CH','XX','ZZ','AA','EU','XK',undefined,'T1','']) {
    const response=await request('/privacy/ads-eligibility',{country});
    assert.notEqual(response.status,204);
    assert.match(response.headers.get('cache-control'),/no-store/);
    assert.equal(await response.text(),'');
  }
  assert.equal((await request('/privacy/ads-eligibility',{country:'YE'})).status,204);
  for (const file of ['site-footer.js', 'components-bundle.js']) {
    const footer = load('assets/js/components/' + file);
    assert.equal(footer.match(/<button type="button" data-ct-privacy>/g)?.length, 1);
  }
});
