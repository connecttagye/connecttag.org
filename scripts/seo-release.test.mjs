import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {resolve, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {onRequest} from '../functions/[[path]].js';

const root=fileURLToPath(new URL('../',import.meta.url));
const load=file=>readFileSync(resolve(root,file),'utf8');
const origin='https://connecttag.org';
const amanah='/company/projects/apps/amanah/delete-data';
const sitemap=load('sitemap.xml');
const rules=load('_redirects').split(/\r?\n/).filter(s=>s.trim()&&!s.startsWith('#')).map(s=>s.trim().split(/\s+/));
test('legacy paths lead directly to the public destination, including the app support alias',()=>{
  const sources=rules.map(r=>r[0]);
  assert.equal(new Set(sources).size,sources.length);
  for (const line of [
    '/company/contact/ /contact','/about/about-site/ /about','/faq/ /company/support/faq',
    '/company/services/hardware-solutions.html /store/products/',
    '/services/hardware-solutions.html /store/products/',
    '/web-app-development.html /company/services/web-app-development',
    '/creative-design.html /company/services/creative-design',
    '/digital-marketing.html /company/services/digital-marketing',
    '/tools/check-imei/ /tools/telecom/imei-checker/',
    '/tools/check-imei/index.html /tools/telecom/imei-checker/',
    '/company/support/delete-account '+amanah
  ]) {
    const [src,to]=line.split(' ');
    const rule=rules.find(([p])=>p===src||(p.endsWith('*')&&src.startsWith(p.slice(0,-1))));
    assert.deepEqual(rule,[src,to,'301']);
    assert.ok(!sources.includes(to));
    assert.ok(sitemap.includes('<loc>'+origin+to+'</loc>'),to);
  }
  assert.ok(!sources.includes('/p/10'));
  assert.ok(!load('blog/android-deep-links-guide.html').includes(origin+'/p/10'));
});

test('five policies have direct bilingual data controls and explicit, non-automatic email handoff',()=>{
  for(const id of ['amanah','taaleem-pro','touch-flow','baseera','forensic-kmp']) {
    const policy=load('company/projects/apps/'+id+'/privacy-policy.html');
    const path=id==='amanah'?amanah:'/delete-account';
    const page=load(path.slice(1)+'.html');
    for(const suffix of ['','-en']){
      const anchor=id+suffix;
      assert.ok(policy.includes('href="'+origin+path+'#'+anchor+'"'));
      assert.ok(page.includes('id="'+anchor+'"'));
    }
    assert.ok(sitemap.includes('<loc>'+origin+path+'</loc>'));
    assert.doesNotMatch(page,/<form\b|ct-editorial-ads|ct-analytics|googlesyndication|gtag\/js/);
  }
  const links=[...load(amanah.slice(1)+'.html').matchAll(/href="(mailto:[^"]+)"/g)];
  assert.equal(links.length,2);
  for(const [,href] of links) {
    assert.equal(new URL(href).pathname,'support-apps@connecttag.org');
    assert.deepEqual([...new URL(href).searchParams],[['subject','Amanah account deletion']]);
  }
});

test('exact reviewed paths and analytics subset survive regeneration and the bundle matches the source',()=>{
  const src=load('assets/js/components/cookie-consent.js').trimEnd();
  assert.ok(load('assets/js/components/components-bundle.js').includes(src));
  const reviewed=JSON.parse(src.match(/const reviewed = new Map\(Object\.entries\((\{[\s\S]*?\})\)\);/)[1]);
  const tagged={};
  function visit(dir) {
    for(const entry of readdirSync(dir,{withFileTypes:true})){
      if(entry.name.startsWith('.')||['functions','scripts','node_modules'].includes(entry.name)) continue;
      const p=resolve(dir,entry.name);
      if(entry.isDirectory()){visit(p);continue}
      if(!entry.name.endsWith('.html'))continue;
      const html=load(p);
      const path='/'+relative(root,p).replaceAll('\\','/').replace(/(^|\/)index\.html$/,'$1').replace(/\.html$/,'');
      if(!html.includes('name="ct-editorial-ads"')){
        assert.doesNotMatch(html,/name="ct-analytics"/,path);
        continue;
      }
      assert.match(html,/name="ct-editorial-ads" content="ca-pub-5795447491202357"/);
      tagged[path]=html.includes('name="ct-analytics"');
      if(tagged[path]) assert.match(html,/name="ct-analytics" content="G-932W653JW8"/);
    }
  }
  visit(root);
  assert.deepEqual(tagged,reviewed);
  assert.equal(Object.keys(tagged).length,70);
  assert.equal(Object.values(tagged).filter(Boolean).length,9);
});

test('eligibility uses trusted location metadata only and is never cacheable',async()=>{
  for(const cf of [undefined,{country:'XX'},{country:'US',isEUCountry:true},{country:'ZZ'},{country:'CH'},{country:'YE'}]){
    const request=new Request(origin+'/privacy/ads-eligibility',{headers:{'CF-IPCountry':'YE'}});
    Object.defineProperty(request,'cf',{value:cf});
    const res=await onRequest({request});
    assert.equal(res.status,cf?.country==='YE'?204:200);
    assert.match(res.headers.get('cache-control'),/no-store/);
  }
});

test('balance instructions exclude intent links, while the article remains eligible',()=>{
  const html=load('blog/how-to-check-yemen-4g-balance.html');
  const boxes=html.match(/<div class="method-box[^"]*"/g);
  assert.ok(boxes.length >= 1 && boxes.every(x=>x.includes('google-anno-skip')));
  assert.match(html,/name="ct-editorial-ads"/);
  assert.match(html,/href="https:\/\/ptc\.gov\.ye\/4g"[^>]+noreferrer/);
});
