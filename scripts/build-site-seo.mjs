// Regenerate the shared consent component, page signals and public sitemap.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../',import.meta.url));
const read = file => readFileSync(resolve(root,file),'utf8');
function update(file, fn) {
  const before = read(file);
  const after = fn(before);
  if (after !== before) writeFileSync(resolve(root,file),after);
}
const components='assets/js/components/';
const privacy=read(components+'cookie-consent.js').trimEnd();
const privacyButton='<li><button type="button" data-ct-privacy>إعدادات الخصوصية</button></li>';
function footer(s) {
  if (s.includes('<button type="button" data-ct-privacy')) return s;
  return s.replace(/<li><a href="[^"]+\/privacy-policy">سياسة الخصوصية<\/a><\/li>/,'$&'+privacyButton);
}
update(components+'site-footer.js',footer);
update(components+'components-bundle.js',s=>{
  const begin=s.search(/(?:\(function initGoogleConsentModeDefault\(\)|\/\/ The same source is bundled in components-bundle\.js)/);
  const end=s.lastIndexOf('(function()',s.indexOf("const STORAGE_KEY = 'ct_pwa_prompt_dismissed'"));
  if (begin < 0 || end <= begin) throw Error('Missing consent bundle boundaries');
  return footer(s.slice(0,begin))+privacy+'\n'+s.slice(end);
});
const {version}=JSON.parse(read('scripts/version.json'));
const reviewed = JSON.parse(privacy.match(/const reviewed = new Map\(Object\.entries\((\{[\s\S]*?\})\)\);/)?.[1] || 'null');
if (!reviewed || !Object.keys(reviewed).length) throw Error('Missing reviewed editorial paths');
const legacyConsent=/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi;
function pagePolicy(html,path) {
  const route = '/' + path.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '');
  const allowed = Object.hasOwn(reviewed, route);
  const adId=html.match(/adsbygoogle\.js\?client=(ca-pub-\d+)/)?.[1] || html.match(/name="ct-editorial-ads" content="(ca-pub-\d+)"/)?.[1];
  const gaId=html.match(/gtag\/js\?id=(G-[A-Z0-9]+)/)?.[1] || html.match(/name="ct-analytics" content="(G-[A-Z0-9]+)"/)?.[1];
  html=html.replace(legacyConsent,script=>/adsbygoogle\.js|www\.googletagmanager\.com\/gtag\/js|__CT_CONSENT_INITIALIZED__|ct_cookie_accepted|gtag\('config',\s*'G-/.test(script)?'':script)
    .replace(/^[ \t]*<!--\s*Google (?:AdSense|Consent Mode[^>]*?)\s*-->[ \t]*\r?\n/gmi,'')
    .replace(/^[ \t]*<meta name="ct-(?:editorial-ads|analytics)"[^>]*>\r?\n/gm,'')
    .replace(/^[ \t]+(?=\r?$)/gm,'')
    .replace(/(?:[ \t]*\r?\n){2,}([ \t]*<\/head>)/,'\n$1')
    .replace(/((?:components-bundle|site-checker|company-(?:details|services|packages|shared)|modems-(?:index|details|shared)|data)(?:\.min)?\.js\?v=)[0-9.]+/g,'$1'+version);
  if (allowed && adId === 'ca-pub-5795447491202357') {
    const tags=['  <meta name="ct-editorial-ads" content="'+adId+'">'];
    if(reviewed[route] && gaId === 'G-932W653JW8') tags.push('  <meta name="ct-analytics" content="'+gaId+'">');
    html=html.replace(/^[ \t]*<\/head>/mi,tags.join('\n')+'\n$&');
  }
  if(!/<link\b[^>]*\brel=["'](?:shortcut )?icon["']/i.test(html)) {
    html=html.replace(/<\/title>/i,'$&\n<link rel="icon" href="/favicon.webp" type="image/webp">\n<link rel="apple-touch-icon" href="/icon-192.png">');
  }
  if(path==='company/support/order.html') {
    html=html.replace(/<meta name="robots"[^>]*>/i,'<meta name="robots" content="noindex, follow">')
      .replace(/^[ \t]*<link rel="canonical"[^>]*>\r?\n/gmi,'');
  }
  return html;
}
function walk(folder) {
  for(const file of readdirSync(folder,{withFileTypes:true})) {
    if(file.name.startsWith('.')||['scripts','functions','node_modules'].includes(file.name)) continue;
    const f=resolve(folder,file.name);
    if(file.isDirectory()) walk(f);
    else if(file.name.endsWith('.html')) update(f,html=>pagePolicy(html,relative(root,f).replaceAll('\\','/')));
  }
}
if (!process.argv.includes('--pages-only')) {
  const {updateTelecomLinks} = await import('./build-telecom-links.mjs');
  updateTelecomLinks();
}
walk(root);
if(!process.argv.includes('--pages-only')) {
  const {telecomPaths}=await import('./seo-telecom.mjs');
  const paths=[...new Set(telecomPaths())].sort();
  if(!paths.length || paths.some(p=>!p.startsWith('/tools/telecom/')||!p.includes('?'))) throw Error('Unexpected telecom paths');
  update('sitemap.xml',xml=>{
    const filtered=xml.replace(/^[ \t]*<url>[\s\S]*?<\/url>[ \t]*\r?\n?/gm,block=>{
      const loc=block.match(/<loc>([^<]+)<\/loc>/)?.[1];
      if (!loc) throw Error('Missing URL');
      const path=new URL(loc).pathname;
      return /^\/(?:company\/support\/order|tools\/telecom\/(?:modems\/details|company\/(?:details|services|packages)))\/?$/.test(path)?'':block;
    });
    const detail=paths.map(p=>'  <url><loc>https://connecttag.org'+p.replaceAll('&','&amp;')+'</loc></url>');
    return filtered.replace('</urlset>',detail.join('\n')+'\n</urlset>');
  });
}
