import { resolveTelecom, renderTelecom } from '../scripts/seo-telecom.mjs';

// Do not switch on optional Google tags in CMP regions until the publisher has
// configured and tested a certified CMP. No country or IP is sent to the client.
// Fail closed for unknown or reserved country codes, even if two letters long.
const recognized = new Set('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' '));
const restricted = new Set(('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB UK CH AX GF GP MQ RE YT MF GI GG IM JE XX').split(' '));
const common = {
  'X-Robots-Tag': 'noindex, follow',
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff'
};
const route = /^\/tools\/telecom\/(?:modems\/details|company\/(?:details|services|packages))(?:\.html|\/)?$/;
const checker = /^\/tools\/web\/site-checker\/(?:(?:index|seo-checker|security-checker)(?:\.html)?)?$/;

function headersFor(response) {
  const headers = new Headers(response.headers);
  for (const key of ['content-length','content-encoding','etag','last-modified','content-range','accept-ranges']) headers.delete(key);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  return headers;
}
async function asset(env, url, path) {
  // Request a fresh, bounded HTML template without client-specific conditions or query strings.
  return env.ASSETS.fetch(new Request(new URL(path, url.origin)));
}
export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  const path = url.pathname;
  const head = request.method === 'HEAD';
  if (!head && request.method !== 'GET') return next();
  if (path === '/privacy/ads-eligibility') {
    const country = request.cf?.country || '';
    const allowed = recognized.has(country) && !restricted.has(country) && !request.cf?.isEUCountry;
    return new Response(null, {status: allowed ? 204 : 200, headers: common});
  }
  if (checker.test(path) && url.searchParams.has('url')) {
    const response = await next();
    const headers = new Headers(response.headers);
    for (const [key,value] of Object.entries(common)) headers.set(key,value);
    return new Response(head ? null : response.body, {status: response.status, headers});
  }
  if (!route.test(path)) return next();
  const clean = new URL(url);
  clean.pathname = path.replace(/\.html$|\/$/, '');
  const entry = resolveTelecom(clean);
  if (!entry) return next();
  if (entry.status === 301 || (entry.status === 200 && path !== clean.pathname)) {
    const target = entry.status === 301 ? entry.location : clean.pathname + clean.search;
    return new Response(null, {status:301, headers:{Location: new URL(target, url.origin).href, 'Cache-Control':'public, max-age=300'}});
  }
  if (entry.status === 404) {
    const missing = await asset(env, url, '/404');
    const headers = headersFor(missing);
    for (const [key,value] of Object.entries(common)) headers.set(key,value);
    const list = path.includes('/modems/') ? '/tools/telecom/modems/' : '/tools/telecom/company/';
    const content = head ? null : (await missing.text()).replace(/<main\b[^>]*>/i,
      '$&<p style="text-align:center"><a href="'+list+'">العودة إلى الدليل</a></p>');
    return new Response(content,{status:404,headers});
  }
  const template = await asset(env, url, clean.pathname);
  if (template.status !== 200 || !template.headers.get('content-type')?.includes('text/html')) {
    return new Response(null,{status:503,headers:{...common,'Retry-After':'60'}});
  }
  const headers = headersFor(template);
  headers.set('X-Robots-Tag', entry.noindex ? 'noindex, follow' : 'max-image-preview:large');
  headers.set('Cache-Control', 'private, no-cache');
  const body = head ? null : renderTelecom(await template.text(), entry);
  return new Response(body,{status:200,headers});
}
